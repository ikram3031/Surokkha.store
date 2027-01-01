import { OrderModel } from '../../common/models/order.model.js';
import { CustomerModel } from '../../common/models/customer.model.js';
import { PaymentModel } from '../../common/models/payment.model.js';

const OFFSET_MS = 6 * 60 * 60 * 1000; // BD Timezone (+06:00)
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CUSTOM_DAYS = 366;
const DAYS_BY_RANGE = { today: 1, '7days': 7, '30days': 30, '3months': 90 };

// Parses YYYY-MM-DD as BD-local midnight, expressed in "shifted" ms (UTC ms + offset); null when invalid
const parseLocalDate = (value) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ''));
  return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
};

// Resolves ?range=today|month|7days|30days|3months|all|custom (+ from/to for custom) into BD-day aligned bounds.
// start is inclusive, end exclusive; prevStart/prevEnd cover the equally long period just before (empty for "all").
export const resolveRange = (query = {}) => {
  const todayLocal = Math.floor((Date.now() + OFFSET_MS) / DAY_MS) * DAY_MS;
  let range = query.range || '30days';
  let startLocal;
  let endLocal = todayLocal + DAY_MS;

  if (range === 'custom') {
    const from = parseLocalDate(query.from);
    const to = parseLocalDate(query.to);
    if (from === null || to === null) {
      range = '30days';
    } else {
      startLocal = Math.min(from, to);
      endLocal = Math.max(from, to) + DAY_MS;
      if (endLocal - startLocal > MAX_CUSTOM_DAYS * DAY_MS) startLocal = endLocal - MAX_CUSTOM_DAYS * DAY_MS;
    }
  }
  if (range === 'all') {
    return { range, start: new Date(0), end: new Date(endLocal - OFFSET_MS), days: 0, startLocal: null, prevStart: new Date(0), prevEnd: new Date(0) };
  }
  if (range === 'month') {
    const d = new Date(todayLocal);
    startLocal = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1);
  } else if (range !== 'custom') {
    range = DAYS_BY_RANGE[range] ? range : '30days';
    startLocal = todayLocal - (DAYS_BY_RANGE[range] - 1) * DAY_MS;
  }

  const days = Math.round((endLocal - startLocal) / DAY_MS);
  return {
    range,
    start: new Date(startLocal - OFFSET_MS),
    end: new Date(endLocal - OFFSET_MS),
    days,
    startLocal,
    prevStart: new Date(startLocal - days * DAY_MS - OFFSET_MS),
    prevEnd: new Date(startLocal - OFFSET_MS),
  };
};

// Returns daily order counts and net product amounts across placed, delivered, and paid series
export const dailyOrders = async (req, res, next) => {
  try {
    let startLocal;
    let totalDays;
    let todayLocal;
    let queryEndLocal;

    if (req.query.range && req.query.range !== 'all') {
      const r = resolveRange(req.query);
      todayLocal = r.startLocal + (r.days - 1) * DAY_MS;
      if (r.range === 'month' && r.days < 7) {
        startLocal = r.startLocal - 4 * DAY_MS;
        totalDays = r.days + 7;
        queryEndLocal = todayLocal + DAY_MS;
      } else {
        startLocal = r.startLocal;
        totalDays = r.days;
        queryEndLocal = r.startLocal + r.days * DAY_MS;
      }
    } else {
      totalDays = Math.min(MAX_CUSTOM_DAYS, Math.max(1, parseInt(req.query.days || '30', 10)));
      todayLocal = Math.floor((Date.now() + OFFSET_MS) / DAY_MS) * DAY_MS;
      startLocal = todayLocal - (totalDays - 1) * DAY_MS;
      queryEndLocal = todayLocal + DAY_MS;
    }

    const from = new Date(startLocal - OFFSET_MS);
    const to = new Date(queryEndLocal - OFFSET_MS);

    const netProductAmount = {
      $cond: [
        { $ne: [{ $ifNull: ['$totals.subtotal', null] }, null] },
        { $max: [0, { $subtract: ['$totals.subtotal', { $ifNull: ['$discountTotalAmount', 0] }] }] },
        { $max: [0, { $subtract: [{ $ifNull: ['$totals.total', 0] }, { $ifNull: ['$totals.shippingFee', { $ifNull: ['$shippingTotalAmount', 0] }] }] }] },
      ],
    };

    const [createdAgg, deliveredAgg, paidAgg] = await Promise.all([
      OrderModel.aggregate([
        { $match: { active: { $ne: false }, createdAt: { $gte: from, $lt: to } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: '+06:00' } },
            count: { $sum: 1 },
            placed: { $sum: { $cond: [{ $in: ['$status', ['cancelled', 'fake']] }, 0, 1] } },
            orderAmount: { $sum: { $cond: [{ $in: ['$status', ['cancelled', 'fake']] }, 0, netProductAmount] } },
          },
        },
      ]),
      OrderModel.aggregate([
        { $match: { active: { $ne: false }, status: 'completed' } },
        { $addFields: { deliveryDate: { $ifNull: ['$courier.deliveredAt', { $ifNull: ['$courier.lastEventAt', '$updatedAt'] }] } } },
        { $match: { deliveryDate: { $gte: from, $lt: to } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$deliveryDate', timezone: '+06:00' } },
            delivered: { $sum: 1 },
            completedAmount: { $sum: netProductAmount },
          },
        },
      ]),
      PaymentModel.aggregate([
        { $match: { active: { $ne: false }, paidAmount: { $gt: 0 }, status: { $nin: ['returned', 'cancelled', 'failed'] }, paymentDate: { $gte: from, $lt: to } } },
        { $lookup: { from: 'orders', localField: 'orderId', foreignField: '_id', as: 'order', pipeline: [{ $project: { 'totals.shippingFee': 1, 'shippingTotalAmount': 1, 'totals.total': 1 } }] } },
        { $addFields: { orderDoc: { $first: '$order' } } },
        {
          $addFields: {
            deliveryShare: {
              $let: {
                vars: {
                  fee: { $ifNull: ['$orderDoc.totals.shippingFee', { $ifNull: ['$orderDoc.shippingTotalAmount', 0] }] },
                  orderTotal: { $ifNull: ['$orderDoc.totals.total', 0] },
                },
                in: {
                  $cond: [
                    { $and: [{ $gt: ['$$fee', 0] }, { $gt: ['$$orderTotal', 0] }] },
                    { $min: ['$$fee', { $multiply: ['$$fee', { $divide: [{ $ifNull: ['$paidAmount', 0] }, '$$orderTotal'] }] }] },
                    0,
                  ],
                },
              },
            },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$paymentDate', timezone: '+06:00' } },
            paidAmount: { $sum: { $max: [0, { $subtract: [{ $ifNull: ['$paidAmount', 0] }, '$deliveryShare'] }] } },
          },
        },
      ]),
    ]);

    const createdByDate = Object.fromEntries(createdAgg.map((r) => [r._id, r]));
    const deliveredByDateMap = Object.fromEntries(deliveredAgg.map((r) => [r._id, r]));
    const paidByDateMap = Object.fromEntries(paidAgg.map((r) => [r._id, r]));

    const result = [];
    for (let i = 0; i < totalDays; i++) {
      const dayLocal = startLocal + i * DAY_MS;
      const key = new Date(dayLocal).toISOString().slice(0, 10);
      if (dayLocal > todayLocal) {
        result.push({
          date: key,
          isFuture: true,
          count: null,
          placed: null,
          delivered: null,
          orderAmount: null,
          paidAmount: null,
          completedAmount: null,
        });
      } else {
        const created = createdByDate[key] || {};
        const deliv = deliveredByDateMap[key] || {};
        const paid = paidByDateMap[key] || {};
        result.push({
          date: key,
          isFuture: false,
          count: created.count || 0,
          placed: created.placed || 0,
          delivered: deliv.delivered || 0,
          orderAmount: Math.round(created.orderAmount || 0),
          paidAmount: Math.round(paid.paidAmount || 0),
          completedAmount: Math.round(deliv.completedAmount || 0),
        });
      }
    }

    return res.json({ status: 'success', data: result });
  } catch (err) {
    next(err);
  }
};

// Orders delivered in a range, dated by the courier's delivery time (falls back to the last courier event, then last update)
const deliveredByDate = (start, end) => OrderModel.aggregate([
  { $match: { active: { $ne: false }, status: 'completed' } },
  { $addFields: { deliveryDate: { $ifNull: ['$courier.deliveredAt', { $ifNull: ['$courier.lastEventAt', '$updatedAt'] }] } } },
  { $match: { deliveryDate: { $gte: start, $lt: end } } },
  { $group: { _id: null, count: { $sum: 1 } } },
]);

// Money actually received in a range, dated by payment date (courier orders: the Pathao payout day).
const paidByDate = (start, end) => PaymentModel.aggregate([
  { $match: { active: { $ne: false }, paidAmount: { $gt: 0 }, status: { $nin: ['returned', 'cancelled', 'failed'] }, paymentDate: { $gte: start, $lt: end } } },
  { $lookup: { from: 'orders', localField: 'orderId', foreignField: '_id', as: 'order', pipeline: [{ $project: { 'totals.shippingFee': 1, 'shippingTotalAmount': 1, 'totals.total': 1 } }] } },
  { $addFields: { orderDoc: { $first: '$order' } } },
  {
    $addFields: {
      deliveryShare: {
        $let: {
          vars: {
            fee: { $ifNull: ['$orderDoc.totals.shippingFee', { $ifNull: ['$orderDoc.shippingTotalAmount', 0] }] },
            orderTotal: { $ifNull: ['$orderDoc.totals.total', 0] },
          },
          in: {
            $cond: [
              { $and: [{ $gt: ['$$fee', 0] }, { $gt: ['$$orderTotal', 0] }] },
              { $min: ['$$fee', { $multiply: ['$$fee', { $divide: [{ $ifNull: ['$paidAmount', 0] }, '$$orderTotal'] }] }] },
              0,
            ],
          },
        },
      },
    },
  },
  { $group: { _id: null, sales: { $sum: { $max: [0, { $subtract: [{ $ifNull: ['$paidAmount', 0] }, '$deliveryShare'] }] } }, count: { $sum: 1 } } },
]);

export const getKpiStats = async (req, res, next) => {
  try {
    const { start: currentStart, end: currentEnd, prevStart, prevEnd } = resolveRange(req.query);

    // 1. Current Stats (Orders)
    const currentOrdersAgg = await paidByDate(currentStart, currentEnd);

    const currentSales = currentOrdersAgg[0]?.sales || 0;
    const currentPaidCount = currentOrdersAgg[0]?.count || 0;
    const currentAOV = currentPaidCount > 0 ? currentSales / currentPaidCount : 0;
    const currentOrdersCount = (await deliveredByDate(currentStart, currentEnd))[0]?.count || 0;

    // Current Stats (Customers)
    const currentMembersCount = await CustomerModel.countDocuments({
      createdAt: { $gte: currentStart, $lt: currentEnd },
    });

    // 2. Previous Stats (Orders)
    const previousOrdersAgg = await paidByDate(prevStart, prevEnd);

    const previousSales = previousOrdersAgg[0]?.sales || 0;
    const previousPaidCount = previousOrdersAgg[0]?.count || 0;
    const previousAOV = previousPaidCount > 0 ? previousSales / previousPaidCount : 0;
    const previousOrdersCount = (await deliveredByDate(prevStart, prevEnd))[0]?.count || 0;

    // Previous Stats (Customers)
    const previousMembersCount = await CustomerModel.countDocuments({
      createdAt: { $gte: prevStart, $lt: prevEnd },
    });

    // 3. Trends
    const salesTrend = previousSales > 0 ? ((currentSales - previousSales) / previousSales) * 100 : 0;
    const ordersTrend = previousOrdersCount > 0 ? ((currentOrdersCount - previousOrdersCount) / previousOrdersCount) * 100 : 0;
    const aovTrend = previousAOV > 0 ? ((currentAOV - previousAOV) / previousAOV) * 100 : 0;
    const membersTrend = previousMembersCount > 0 ? ((currentMembersCount - previousMembersCount) / previousMembersCount) * 100 : 0;

    return res.json({
      status: 'success',
      data: {
        sales: currentSales,
        completedOrders: currentOrdersCount,
        aov: currentAOV,
        members: currentMembersCount,
        trends: {
          sales: salesTrend.toFixed(1),
          orders: ordersTrend.toFixed(1),
          aov: aovTrend.toFixed(1),
          members: membersTrend.toFixed(1),
        },
      },
    });
  } catch (err) {
    next(err);
  }
};

// Aggregates order counts and net product amounts grouped by order status
export const getOrderStatusDistribution = async (req, res, next) => {
  try {
    const { start: currentStart, end: currentEnd } = resolveRange(req.query);
    const orderType = String(req.query.orderType || '').trim().toLowerCase();
    const andConditions = [
      { createdAt: { $gte: currentStart, $lt: currentEnd } },
      { $or: [{ active: { $ne: false } }, { status: 'fake' }] },
    ];

    if (orderType === 'lead') {
      andConditions.push({ isLead: true });
    } else if (orderType) {
      andConditions.push({ isLead: { $ne: true } });
      if (orderType === 'custom') {
        andConditions.push({ $or: [{ orderType: 'custom' }, { orderNumber: { $regex: '^CO', $options: 'i' } }] });
      } else if (orderType === 'instore') {
        andConditions.push({ $or: [{ orderType: 'instore' }, { orderNumber: { $regex: '^IS', $options: 'i' } }] });
      } else if (orderType === 'online' || orderType === 'regular') {
        andConditions.push({
          orderType: { $nin: ['instore', 'custom'] },
          orderNumber: { $not: { $regex: '^(IS|CO)', $options: 'i' } },
        });
      }
    }

    // Fake orders are stored inactive (active: false), so include them by status; other inactive orders are deleted
    const agg = await OrderModel.aggregate([
      { $match: { $and: andConditions } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          amount: {
            $sum: {
              $cond: [
                { $ne: [{ $ifNull: ['$totals.subtotal', null] }, null] },
                { $max: [0, { $subtract: ['$totals.subtotal', { $ifNull: ['$discountTotalAmount', 0] }] }] },
                { $max: [0, { $subtract: [{ $ifNull: ['$totals.total', 0] }, { $ifNull: ['$totals.shippingFee', { $ifNull: ['$shippingTotalAmount', 0] }] }] }] },
              ],
            },
          },
        },
      },
    ]);

    // One bucket per order status in the model (pending, processing, hold, shipped, ...)
    const statuses = OrderModel.schema.path('status').enumValues;
    const counts = Object.fromEntries(statuses.map((st) => [st, 0]));
    const amounts = Object.fromEntries(statuses.map((st) => [st, 0]));

    agg.forEach((item) => {
      const normalized = String(item._id || '').trim().toLowerCase();
      if (normalized && typeof counts[normalized] !== 'undefined') {
        counts[normalized] += item.count;
        amounts[normalized] += item.amount || 0;
      }
    });

    return res.json({
      status: 'success',
      data: {
        statusCounts: counts,
        statusAmounts: amounts,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Best-selling products over a range: units sold and sales amount (cancelled, fake and returned orders excluded)
export const getTopProducts = async (req, res, next) => {
  try {
    const { start, end } = resolveRange(req.query);
    const limit = Math.min(20, Math.max(1, parseInt(req.query.limit || '8', 10)));

    const products = await OrderModel.aggregate([
      { $match: { active: { $ne: false }, createdAt: { $gte: start, $lt: end }, status: { $nin: ['cancelled', 'fake', 'return'] } } },
      {
        $addFields: {
          netFactor: {
            $cond: [
              {
                $and: [
                  { $gt: [{ $ifNull: ['$totals.subtotal', 0] }, 0] },
                  { $gt: [{ $ifNull: ['$discountTotalAmount', 0] }, 0] },
                ],
              },
              {
                $max: [
                  0,
                  {
                    $divide: [
                      { $subtract: ['$totals.subtotal', '$discountTotalAmount'] },
                      '$totals.subtotal',
                    ],
                  },
                ],
              },
              1,
            ],
          },
        },
      },
      { $unwind: '$items' },
      {
        $group: {
          _id: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ['$items.productId', ''] } }, 0] }, '$items.productId', '$items.name'] },
          name: { $first: '$items.name' },
          image: { $first: '$items.image' },
          unitsSold: { $sum: '$items.quantity' },
          salesAmount: { $sum: { $multiply: [{ $ifNull: ['$items.quantity', 0] }, { $ifNull: ['$items.unitPrice', 0] }, '$netFactor'] } },
          orderCount: { $sum: 1 },
        },
      },
      { $sort: { unitsSold: -1, salesAmount: -1 } },
      { $limit: limit },
    ]);

    return res.json({ status: 'success', data: { range: req.query.range || '30days', products } });
  } catch (err) {
    next(err);
  }
};

// All-time sold counts per product/item from completed orders only.
// Computed live, so an order moved out of completed (cancelled, return, fake) drops out on its own.
export const getSoldCounts = async (req, res, next) => {
  try {
    const rows = await OrderModel.aggregate([
      { $match: { active: { $ne: false }, status: 'completed' } },
      { $unwind: '$items' },
      // Product lines carry productId, item lines carry itemId
      { $addFields: { refId: { $cond: [{ $gt: [{ $strLenCP: { $ifNull: ['$items.productId', ''] } }, 0] }, '$items.productId', { $ifNull: ['$items.itemId', ''] }] } } },
      { $match: { refId: { $ne: '' } } },
      {
        $group: {
          _id: { order: '$_id', product: '$refId' },
          units: { $sum: '$items.quantity' },
        },
      },
      { $group: { _id: '$_id.product', orderCount: { $sum: 1 }, unitsSold: { $sum: '$units' } } },
    ]);
    const counts = Object.fromEntries(rows.map((r) => [String(r._id), { orderCount: r.orderCount, unitsSold: r.unitsSold }]));
    return res.json({ status: 'success', data: { counts } });
  } catch (err) {
    next(err);
  }
};

export default { dailyOrders, getKpiStats, getOrderStatusDistribution, getTopProducts, getSoldCounts };
