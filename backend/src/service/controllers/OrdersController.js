import { getVisitorProfile, getRelatedOrders } from "../../common/services/visitorProfile.service.js";
import mongoose from 'mongoose';
import { loadComboPieceRefs, pieceProblem } from "../../common/utils/combo.js";
import { BillingModel } from '../../common/models/billing.model.js';
import { BillTypeModel } from '../../common/models/billType.model.js';
import { validateOrderPayload } from '../../common/helper/orderHelper.js';
import { OrderModel } from '../../common/models/order.model.js';
import { ProductModel, KawaiiProductModel, StoreProductModel } from '../../common/models/product.model.js';
import { ItemModel } from '../../common/models/item.model.js';
import { CouponModel } from '../../common/models/coupon.model.js';
import { PaymentModel } from '../../common/models/payment.model.js';
import { StoreSettingsModel } from '../../common/models/storeSettings.model.js';
import { StorefrontModel } from '../../common/models/storefront.model.js';
import { buildAllowedOrderUpdates,
  buildOrderDocument,
  syncPaymentDocument,
  archiveFakeOrder,
} from '../../common/helper/orderControllerHelper.js';
import { FakeOrderModel } from '../../common/models/fakeOrder.model.js';
import { SpamListModel } from '../../common/models/spamList.model.js';
import { addToSpamList } from '../../common/services/spamList.service.js';
import { sendFakeOrderCapiEventToAllSites } from '../../common/services/facebookCapi.service.js';
import { getClientInvoiceHtml } from '../../common/templates/invoices/index.js';
import { generateInvoicePngBuffer } from '../../common/services/invoiceImage.service.js';
import { LogModel } from '../../common/models/log.model.js';
import { broadcastLiveNotification } from "../../common/websocket.js";
import { config } from '../../common/config/index.js';

const { Types } = mongoose;

import { sendOrderEmailsAsynchronously } from '../../common/utils/orderDelivery.js';
import { notifyOrderStatusChange } from "../../common/utils/orderStatusNotification.js";

import { sendServerPurchaseEvent, sendServerOrderPlacedEvent, sendServerConfirmedPurchaseEvent } from '../../common/services/facebookCapi.service.js';
import { CheckoutLeadModel } from '../../common/models/checkoutLead.model.js';
import { getSmtpTransport, getWebmailAddress } from '../../common/services/smtpConfig.service.js';
import { buildOrderInvoiceEmailHtml } from '../../common/templates/orderInvoiceEmailTemplate.js';
import { resolveStorefrontForEmail } from '../../common/templates/surokkhaBrand.js';
import { sendTikTokServerPurchaseEvent } from '../../common/services/tiktokEventsApi.service.js';
import { upsertCustomerFromOrder, reconcileCustomerForOrder, isLiveOrder } from '../../common/services/customer.service.js';
import { syncCourierBill } from '../services/pathaoBill.service.js';
import { syncOrderStock, releaseStockForDeletedOrder, annotateOrderStockAlerts } from '../../common/services/stock.service.js';

const CONFIRMED_PURCHASE_STATUSES = ['processing', 'shipped', 'completed'];

// Sends Meta Purchase once per lead-first order when confirmed (processing, shipped, or completed)
const dispatchConfirmedOrderEvents = async (orderIds = []) => {
  for (const id of orderIds) {
    const purchase = await OrderModel.findOneAndUpdate(
      { _id: id, status: { $in: CONFIRMED_PURCHASE_STATUSES }, setNewOrderAsLead: true, metaPurchaseSentAt: null },
      { $set: { metaPurchaseSentAt: new Date() } },
      { new: true },
    ).lean().catch(() => null);
    if (purchase) sendServerConfirmedPurchaseEvent(purchase);
  }
};

// Copies the abandoned checkout's browser details onto a Meta-reported custom order so Meta can match the customer
const applyCheckoutLeadTracking = async (orderData, leadId) => {
  if (!orderData.setNewOrderAsLead || !leadId) return;
  const lead = await CheckoutLeadModel.findById(String(leadId)).lean().catch(() => null);
  if (!lead) return;
  orderData.leadAt = lead.createdAt || null;
  orderData.tracking = {
    ipAddress: lead.ipAddress || null,
    userAgent: lead.userAgent || '',
    fbp: lead.fbp || '',
    fbc: lead.fbc || '',
    pageUrl: lead.sourceUrl || '',
  };
};

// Create a new order from checkout payload and sync related payment/member data.

// Human-readable title, payee and notes for the bill created when an order is returned
const buildReturnBillDetails = (order) => {
  const orderRef = order.orderNumber || order.did || order._id;
  const customer = order.shippingInfo || order.billingInfo || {};
  const customerName = customer.fullName || order.billingInfo?.fullName || 'Customer';
  const items = (order.items || [])
    .map((i) => `${i.name}${i.size ? ` (${i.size})` : ''} x${i.quantity || 1}`)
    .join(', ');
  return {
    title: `Return fee - Order #${orderRef} - ${customerName}`,
    name: customerName,
    billingPhone: customer.phone || order.billingInfo?.phone || '',
    notes: `Order #${orderRef} returned by ${customerName}${customer.phone ? ` (${customer.phone})` : ''}. Items: ${items || 'products'}. Order total: ৳${order.totals?.total ?? 0}`,
  };
};

export const createOrder = async (req, res, next) => {
  try {
    const payload = req.body ?? {};

    const clientEmail = payload.billingInfo?.email || payload.email || payload.customerInfo?.email || null;
    const clientPhone = payload.billingInfo?.phone || payload.phone || payload.customerInfo?.phone || null;

    if (clientEmail || clientPhone) {
      const spamQuery = { $or: [] };
      if (clientEmail) spamQuery.$or.push({ email: clientEmail.toLowerCase() });
      if (clientPhone) spamQuery.$or.push({ phone: clientPhone });

      const isSpammer = await SpamListModel.findOne(spamQuery).lean();
      if (isSpammer) {
        return res.status(403).json({ success: false, message: 'Order can not be created, Please contact our support' });
      }
    }

    const validationErrors = validateOrderPayload(payload);

    // Backend validation: Ensure multiple coupons are not added at once (optional field)
    const rawCoupon = payload.couponCode;
    if (rawCoupon && typeof rawCoupon === 'string' && rawCoupon.trim() !== '' && rawCoupon.trim().toLowerCase() !== 'null' && rawCoupon.trim().toLowerCase() !== 'undefined') {
      const code = rawCoupon.trim().toUpperCase();
      if (code.includes(',') || code.includes(' ') || code.includes(';')) {
        validationErrors.push('Only one coupon can be applied to an order');
      } else {
        const coupon = await CouponModel.findOne({ code });
        if (!coupon) {
          validationErrors.push('Coupon code is invalid or has expired');
        } else if (!coupon.active) {
          validationErrors.push('Coupon is currently inactive');
        } else {
          const now = new Date();
          if (coupon.validFrom && now < new Date(coupon.validFrom)) {
            validationErrors.push('Coupon promotion has not started yet');
          }
          if (coupon.validTo && now > new Date(coupon.validTo)) {
            validationErrors.push('Coupon code has expired');
          }
          const subtotal = Number(payload.subtotal || 0);
          if (subtotal < Number(coupon.minOrderAmount || 0)) {
            validationErrors.push(`Coupon requires a minimum purchase of ৳${coupon.minOrderAmount}`);
          }
        }
      }
    }

    // Backend validation: Verify product/item exists and is in stock
    const items = Array.isArray(payload.items) ? payload.items : [];
    if (items.length > 0) {
      for (const item of items) {
        const productRef = item.productId || item.itemId || item.productDid || item.id || item._id;
        const productName = item.name || item.productName || 'Product';
        
        let productDoc = null;
        const catalogModels = [ProductModel, KawaiiProductModel, StoreProductModel, ItemModel];
        const findFirstCatalogDoc = async (query) => {
          for (const Model of catalogModels) {
            const doc = await Model.findOne(query).select('name stockStatus isActive type combo').lean();
            if (doc) return doc;
          }
          return null;
        };
        if (productRef) {
          if (mongoose.Types.ObjectId.isValid(productRef)) {
            productDoc = await findFirstCatalogDoc({ _id: productRef });
          }
          if (!productDoc) {
            productDoc = await findFirstCatalogDoc({ did: productRef });
          }
          if (!productDoc) {
            productDoc = await findFirstCatalogDoc({ slug: productRef });
          }
        }
        if (!productDoc && productName) {
          productDoc = await findFirstCatalogDoc({ name: productName });
        }

        if (productDoc) {
          if (productDoc.isActive === false) {
            validationErrors.push(`"${productDoc.name || productName}" is currently unavailable.`);
          } else if (productDoc.type === 'combo') {
            // A group product is sellable only while every catalog piece inside it is
            const refs = await loadComboPieceRefs([productDoc]);
            for (const piece of productDoc.combo?.pieces || []) {
              const problem = pieceProblem(piece, piece.refId ? refs.get(`${piece.source}:${piece.refId}`) : null);
              if (problem) validationErrors.push(`"${productDoc.name}": ${piece.name} is ${problem}.`);
            }
          } else if (String(productDoc.stockStatus || '').toLowerCase().trim() === 'outofstock') {
            validationErrors.push(`"${productDoc.name || productName}" is currently out of stock.`);
          }
        }
      }
    }

    if (validationErrors.length > 0) {
      return res.status(400).json({
        status: 'error',
        message: validationErrors.join(', '),
        errors: validationErrors,
      });
    }

    const orderData = await buildOrderDocument(payload, req);
    await applyCheckoutLeadTracking(orderData, payload.checkoutLeadId);
    const createdOrder = await OrderModel.create(orderData);

    await syncOrderStock(createdOrder, { init: true, actor: req.user?.name || req.user?.did || 'staff' });
    await syncPaymentDocument(createdOrder, payload);
    await upsertCustomerFromOrder({
      order: createdOrder,
      payload,
      updatedBy: req.user?.name || req.user?.did || "staff",
    });

    // Safely trigger non-blocking email notifications for Customer and Admin
    sendOrderEmailsAsynchronously(createdOrder, { actorName: req.user?.name || "" });

    // Meta-reported custom orders send Lead now and Purchase once confirmed (staff request details are not the customer's)
    if (createdOrder.setNewOrderAsLead) sendServerOrderPlacedEvent(createdOrder.toObject(), null);

    if (createdOrder.reportToMeta && CONFIRMED_PURCHASE_STATUSES.includes(createdOrder.status)) {
      await dispatchConfirmedOrderEvents([createdOrder._id]);
    }

    const isInstoreOrder =
      payload.orderType === "instore" ||
      createdOrder.orderType === "instore" ||
      String(createdOrder.orderNumber || "").startsWith("IS") ||
      String(createdOrder.billingInfo?.email || "").includes("instore@");

    const isCustomOrder =
      payload.orderType === "custom" ||
      createdOrder.orderType === "custom" ||
      String(createdOrder.orderNumber || "").startsWith("CO");

    if (!isInstoreOrder && !isCustomOrder) {
      // Intentionally removed CAPI dispatch here. Admin manual orders should NOT skew Meta/TikTok ads.
      // Storefront orders are handled in storefront/controllers/OrdersController.js
    }

    // Automatically record newOrder activity log
    try {
      const customerName =
        createdOrder.billingInfo?.fullName ||
        createdOrder.shippingInfo?.fullName ||
        "Customer";
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      let descriptionStr = createdOrder.isLead
        ? `New Lead Order Submitted: ${customerName} (#${createdOrder.orderNumber})`
        : `${customerName} placed a new order #${createdOrder.orderNumber}`;
      
      if (isCustomOrder) {
        descriptionStr = `${actorName} added a new custom order #${createdOrder.orderNumber}`;
      } else if (isInstoreOrder) {
        descriptionStr = `${actorName} added a new in-store order #${createdOrder.orderNumber}`;
      }

      const log = await LogModel.create({
        type: "newOrder",
        typeDid: "111",
        description: descriptionStr,
        readStatus: false,
        active: true,
        // Store the creator's name so the activity log shows who added it
        createdBy: req.user?.name || actorDid,
        updatedBy: req.user?.name || actorDid,
      });

      broadcastLiveNotification(log).catch((err) => {
        console.error("Non-blocking WS live notification error on order:", err);
      });
    } catch (logErr) {
      console.error("Non-blocking order log creation error:", logErr);
    }

    return res.status(201).json({
      status: 'success',
      message: 'Order received successfully',
      data: createdOrder,
    });
  } catch (error) {
    next(error);
  }
};

// Stored status spellings that mean each canonical order status, for records written outside the schema enum
const ORDER_STATUS_ALIASES = {
  pending: ["pending", "unfulfilled", "new", "placed"],
  processing: ["processing", "confirmed"],
  hold: ["hold", "on_hold", "on hold"],
  shipped: ["shipped"],
  completed: ["completed", "delivered"],
  cancelled: ["cancelled", "canceled"],
  fake: ["fake"],
  return: ["return", "returned"],
};

// Matches orders whose stored status is any spelling of the requested statuses, ignoring case; pending also covers a missing status
const statusFilterFor = (statuses) => {
  const spellings = [...new Set(statuses.flatMap((s) => ORDER_STATUS_ALIASES[s] || [s]))];
  const patterns = spellings.map((s) => new RegExp(`^\\s*${s.replace(/[^a-z_ ]/gi, "")}\\s*$`, "i"));
  const conditions = [{ status: { $in: patterns } }];
  if (statuses.includes("pending")) conditions.push({ status: { $in: [null, ""] } });
  return conditions.length === 1 ? conditions[0] : { $or: conditions };
};

// List orders with pagination and optional filtering by status, paymentStatus, or customer email.
export const listOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page || '1', 10));
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10)));
    const andConditions = [];

    if (req.query.active !== undefined) {
      andConditions.push({ active: req.query.active === 'false' || req.query.active === false ? false : true });
    } else {
      andConditions.push({ active: true });
    }

    if (req.query.status) {
      const rawStatuses = Array.isArray(req.query.status)
        ? req.query.status.join(',')
        : String(req.query.status);
      const parsedStatuses = rawStatuses
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter((s) => s && s !== 'all');

      if (parsedStatuses.length) {
        andConditions.push(statusFilterFor(parsedStatuses));
        if (parsedStatuses.includes('fake') && req.query.active === undefined) {
          const activeCondIdx = andConditions.findIndex((c) => c.active === true);
          if (activeCondIdx !== -1) andConditions.splice(activeCondIdx, 1);
        }
      }
    }

    const wantsLeads = req.query.orderType === 'lead' || req.query.isLead === 'true';
    if (wantsLeads) {
      andConditions.push({ isLead: true });
    } else {
      andConditions.push({ isLead: { $ne: true } });
    }

    if (req.query.orderType === 'custom') {
      andConditions.push({
        $or: [
          { orderType: 'custom' },
          { orderNumber: { $regex: '^CO', $options: 'i' } }
        ]
      });
    } else if (req.query.orderType === 'instore') {
      andConditions.push({
        $or: [
          { orderType: 'instore' },
          { orderNumber: { $regex: '^IS', $options: 'i' } }
        ]
      });
    } else if (req.query.orderType === 'online') {
      andConditions.push({
        $and: [
          { orderType: { $nin: ['instore', 'custom'] } },
          { orderNumber: { $not: { $regex: '^(IS|CO)', $options: 'i' } } }
        ]
      });
    }

    if (req.query.paymentStatus) {
      // Match the status shown in the list: the payment record wins, else order.paymentStatus,
      // else completed orders count as paid and the rest as pending
      const pStatus = req.query.paymentStatus.toLowerCase();
      const [matchingPaymentOrderIds, allPaymentOrderIds] = await Promise.all([
        PaymentModel.distinct('orderId', { status: pStatus }),
        PaymentModel.distinct('orderId'),
      ]);
      const noOrderPaymentStatus = [{ paymentStatus: null }, { paymentStatus: { $exists: false } }];
      let orderFieldCondition;
      if (pStatus === 'pending') {
        orderFieldCondition = { $or: [{ paymentStatus: 'pending' }, { $or: noOrderPaymentStatus, status: { $ne: 'completed' } }] };
      } else if (pStatus === 'paid') {
        orderFieldCondition = { $or: [{ paymentStatus: 'paid' }, { $or: noOrderPaymentStatus, status: 'completed' }] };
      } else {
        orderFieldCondition = { paymentStatus: pStatus };
      }
      andConditions.push({
        $or: [
          { _id: { $in: matchingPaymentOrderIds } },
          { $and: [{ _id: { $nin: allPaymentOrderIds } }, orderFieldCondition] },
        ],
      });
    }

    // Date range filter (YYYY-MM-DD, Bangladesh time, both days inclusive)
    const isDay = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
    if (isDay(req.query.dateFrom) || isDay(req.query.dateTo)) {
      const range = {};
      if (isDay(req.query.dateFrom)) range.$gte = new Date(`${req.query.dateFrom}T00:00:00.000+06:00`);
      if (isDay(req.query.dateTo)) range.$lte = new Date(`${req.query.dateTo}T23:59:59.999+06:00`);
      andConditions.push({ createdAt: range });
    }

    if (req.query.search) {
      const term = String(req.query.search).trim();
      if (term) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const textRegex = new RegExp(escaped, 'i');
        const searchOr = [
          { orderNumber: textRegex },
          { did: textRegex },
          { 'billingInfo.fullName': textRegex },
          { 'shippingInfo.fullName': textRegex },
          { 'billingInfo.email': textRegex },
          { 'shippingInfo.email': textRegex },
          { 'billingInfo.phone': textRegex },
          { 'shippingInfo.phone': textRegex },
        ];

        const digitsOnly = term.replace(/\D/g, '');
        if (digitsOnly.length >= 3) {
          const rawDigitsRegex = new RegExp(digitsOnly, 'i');
          searchOr.push({ 'billingInfo.phone': rawDigitsRegex });
          searchOr.push({ 'shippingInfo.phone': rawDigitsRegex });

          const coreDigits = digitsOnly.startsWith('880')
            ? digitsOnly.slice(3)
            : digitsOnly.startsWith('0')
            ? digitsOnly.slice(1)
            : digitsOnly;

          if (coreDigits.length >= 3 && coreDigits !== digitsOnly) {
            const coreRegex = new RegExp(coreDigits, 'i');
            searchOr.push({ 'billingInfo.phone': coreRegex });
            searchOr.push({ 'shippingInfo.phone': coreRegex });
          }
        }

        if (Types.ObjectId.isValid(term)) {
          searchOr.push({ _id: new Types.ObjectId(term) });
        }

        andConditions.push({ $or: searchOr });
      }
    }

    const filter = andConditions.length > 0 ? { $and: andConditions } : {};

    const total = await OrderModel.countDocuments(filter);
    // Order ID sort compares the numeric tail properly (…10 after …9); default is newest first
    const sortDir = req.query.sortDir === 'asc' ? 1 : -1;
    const byOrderNumber = req.query.sortBy === 'orderNumber';
    let ordersQuery = OrderModel.find(filter).sort(byOrderNumber ? { orderNumber: sortDir, _id: sortDir } : { createdAt: -1 });
    if (byOrderNumber) ordersQuery = ordersQuery.collation({ locale: 'en', numericOrdering: true });
    const orders = await ordersQuery
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('customer', 'firstName lastName phone email did')
      .lean();

    const orderIds = orders.map((o) => o._id);
    const payments = await PaymentModel.find({ orderId: { $in: orderIds } })
      .select('orderId status paidAmount pendingAmount totalAmount paymentPhone paymentMethod')
      .lean();
    const paymentMap = new Map(payments.map((p) => [p.orderId.toString(), p]));

    // Returning customer = the same phone (last 10 digits) already has other delivered orders
    const phoneKey = (o) => String(o.billingInfo?.phone || o.shippingInfo?.phone || '').replace(/\D/g, '').slice(-10);
    const pageKeys = [...new Set(orders.map(phoneKey).filter((k) => k.length === 10))];
    const deliveredByPhone = new Map();
    if (pageKeys.length > 0) {
      const delivered = await OrderModel.find({
        active: true,
        status: 'completed',
        $or: pageKeys.flatMap((k) => [{ 'billingInfo.phone': { $regex: `${k}$` } }, { 'shippingInfo.phone': { $regex: `${k}$` } }]),
      })
        .select('billingInfo.phone shippingInfo.phone')
        .lean();
      for (const d of delivered) {
        const key = phoneKey(d);
        if (!deliveredByPhone.has(key)) deliveredByPhone.set(key, new Set());
        deliveredByPhone.get(key).add(d._id.toString());
      }
    }

    const data = orders.map((order) => {
      const payment = paymentMap.get(order._id.toString());
      const deliveredIds = deliveredByPhone.get(phoneKey(order));
      const previousDelivered = deliveredIds ? [...deliveredIds].filter((id) => id !== order._id.toString()).length : 0;
      const pStatus = payment?.status || order.paymentStatus;
      const fallbackPaid = order.status === 'completed';
      const effectivePaymentStatus = pStatus || (fallbackPaid ? 'paid' : 'pending');
      const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? (order.totals?.total ?? 0) : 0);
      return {
        ...order,
        id: order._id.toString(),
        paymentStatus: effectivePaymentStatus,
        paidAmount: effectivePaid,
        paymentPhone: payment?.paymentPhone ?? order.paymentPhone ?? '',
        paymentDetails: payment || null,
        previousDeliveredOrders: previousDelivered,
        isReturningCustomer: previousDelivered > 0,
      };
    });

    const annotatedData = await annotateOrderStockAlerts(data);

    return res.json({
      status: 'success',
      data: annotatedData,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Fetch a single order by Mongo ObjectId for detail views or admin editing.
export const getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid order ID' });
    }

        const order = await OrderModel.findById(orderId).populate('customer', 'firstName lastName phone email did').lean();
    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const fallbackPaid = order.status === 'completed';
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (fallbackPaid ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? (order.totals?.total ?? 0) : 0);

    const orderWithCustomer = {
      ...order,
      id: order._id.toString(),
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
      paymentPhone: payment?.paymentPhone ?? order.paymentPhone ?? '',
      paymentDetails: payment || null,
    };

    const [annotatedOrder] = await annotateOrderStockAlerts([orderWithCustomer]);

    return res.json({ status: 'success', data: annotatedOrder });
  } catch (error) {
    next(error);
  }
};

// Update an existing order while keeping member references and payment sync consistent.
// Completed orders the courier reported delivered cannot be edited from the dashboard
export const isCourierDeliveredLocked = (order) => {
  if (String(order?.status || '').toLowerCase() !== 'completed') return false;
  const c = order?.courier || {};
  return Boolean(c.consignmentId) && Boolean(c.deliveredAt || String(c.category || '').toLowerCase() === 'delivered');
};

// True when an edit changed any customer field on the order's billing info
const customerInfoChanged = (before = {}, after = {}) =>
  ['fullName', 'phone', 'email', 'address', 'thana', 'district', 'zip'].some((k) => String(before?.[k] || '') !== String(after?.[k] || ''));

// Updates an existing order, syncs Meta tracking, stock, and courier archive state
export const updateOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    
    let query = {};
    if (Types.ObjectId.isValid(orderId)) {
      query = { _id: orderId };
    } else {
      query = { $or: [{ did: orderId }, { orderNumber: orderId }] };
    }

    const payload = req.body ?? {};
    const existingOrder = await OrderModel.findOne(query).lean();
    if (!existingOrder) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    // Delivered by the courier (Pathao sync) and completed: view only, notes may still change
    if (isCourierDeliveredLocked(existingOrder)) {
      const keys = Object.keys(payload).filter((k) => !['orderNotes', 'updatedBy'].includes(k));
      if (keys.length) {
        return res.status(409).json({ status: 'error', message: 'This order was delivered by the courier and is locked. It can only be viewed.' });
      }
    }

    const allowedUpdates = await buildAllowedOrderUpdates(payload, existingOrder);

    // Fallback updatedBy to authenticated user ID if not explicitly resolved from payload
    if (!allowedUpdates.updatedBy && req.user?.userId) {
      allowedUpdates.updatedBy = req.user.userId;
    }

    if (allowedUpdates.status === 'fake') {
      allowedUpdates.active = false;
    } else if (payload.active === false) {
      allowedUpdates.active = false;
    } else if (['pending', 'processing', 'hold', 'shipped', 'completed'].includes(allowedUpdates.status)) {
      allowedUpdates.active = true;
    }

    if (allowedUpdates.status === 'return') {
      allowedUpdates.paymentStatus = 'returned';
      allowedUpdates.paidAmount = 0;
    }

    if (existingOrder.isLead === true) {
      const isDeactivating = allowedUpdates.active === false || allowedUpdates.status === 'fake';
      const statusChanged = allowedUpdates.status && allowedUpdates.status !== existingOrder.status;
      const detailsEdited = Boolean(allowedUpdates.billingInfo || allowedUpdates.shippingInfo || allowedUpdates.items || allowedUpdates.totals);
      if (!isDeactivating && (statusChanged || detailsEdited || payload.isLead === false)) {
        allowedUpdates.isLead = false;
      }
    }

    if (typeof payload.reportToMeta === 'boolean') {
      allowedUpdates.reportToMeta = payload.reportToMeta;
      if (payload.reportToMeta) {
        allowedUpdates.setNewOrderAsLead = true;
      }
    }
    if (typeof payload.metaSite === 'string' && payload.metaSite.trim()) {
      const normalizedMetaSite = payload.metaSite.trim().toLowerCase();
      allowedUpdates.metaSite = normalizedMetaSite;
      allowedUpdates['tracking.siteKey'] = normalizedMetaSite;
    } else if (payload.metaSite === null) {
      allowedUpdates.metaSite = null;
    }

    const order = await OrderModel.findOneAndUpdate(query, allowedUpdates, {
      new: true,
      runValidators: true,
    }).lean();

    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    notifyOrderStatusChange(order, existingOrder.status);
    const shouldDispatchMeta =
      CONFIRMED_PURCHASE_STATUSES.includes(order.status) &&
      (order.status !== existingOrder.status || (order.reportToMeta && !order.metaPurchaseSentAt));
    if (shouldDispatchMeta) {
      await dispatchConfirmedOrderEvents([order._id]);
    }

    await syncOrderStock(order, {
      rebuild: Boolean(allowedUpdates.items),
      actor: req.user?.name || req.user?.did || 'staff',
    });

    // If order was marked as fake, archive it to fake_orders collection
    if (order.status === 'fake') {
      try {
        await archiveFakeOrder(order, req.user?.userId || null, payload.reason || "Marked as fake order");
        // Insert into spamList collection (normalize phone to last-11 digits for BD standard)
        const ip = order.ipAddress || null;
        const rawPhone = order.billingInfo?.phone || order.shippingInfo?.phone || "";
        const phone = rawPhone.replace(/\D/g, '').slice(-11) || rawPhone;
        const email = order.billingInfo?.email || order.shippingInfo?.email || "";
        if (ip || phone || email) {
          await addToSpamList({ ip, phone, email });
        }
        if (existingOrder.status !== 'fake') {
          sendFakeOrderCapiEventToAllSites({
            orderNumber: order.orderNumber || '',
            phone,
            email,
            fullName: order.billingInfo?.fullName || order.shippingInfo?.fullName || '',
            city: order.billingInfo?.city || order.shippingInfo?.city || order.billingInfo?.district || '',
            state: order.billingInfo?.division || order.shippingInfo?.division || order.billingInfo?.district || '',
            ipAddress: order.tracking?.ipAddress || ip || '',
            userAgent: order.tracking?.userAgent || '',
            fbp: order.tracking?.fbp || '',
            fbc: order.tracking?.fbc || '',
            value: Number(order.totals?.total || 0),
            source: 'order_fake',
          }).catch(() => null);
        }
      } catch (fakeErr) {
        console.error("Error archiving fake order:", fakeErr);
      }
    } else if (existingOrder.status === 'fake' && order.status !== 'fake') {
      try {
        await FakeOrderModel.deleteMany({ orderId: order._id });
        const rawPhone = order.billingInfo?.phone || order.shippingInfo?.phone || '';
        const phone = rawPhone.replace(/\D/g, '').slice(-11) || rawPhone;
        const email = order.billingInfo?.email || order.shippingInfo?.email || '';
        const spamDeleteQuery = [];
        if (phone) spamDeleteQuery.push({ phone: new RegExp(phone.slice(-10)) });
        if (email) spamDeleteQuery.push({ email: email.toLowerCase() });
        if (spamDeleteQuery.length > 0) {
          await SpamListModel.deleteMany({ $or: spamDeleteQuery });
        }
      } catch (cleanErr) {
        console.error('Error un-archiving fake order:', cleanErr);
      }
    }

    if (allowedUpdates.status === 'return') {
      try {
        // Payment zeroing for returns is handled by syncPaymentDocument below
        if (payload.returnFee > 0) {
          let billType = await BillTypeModel.findOne({ name: 'Return' });
          if (!billType) {
            billType = await BillTypeModel.create({ name: 'Return' });
          }
          await BillingModel.create({
            orderId: order._id,
            billTypeId: billType._id,
            ...buildReturnBillDetails(order),
            totalAmount: payload.returnFee,
            amount: payload.returnFee,
            pendingAmount: payload.returnFee,
            status: 'active',
          });
        }
      } catch (returnErr) {
        console.error("Error processing return status:", returnErr);
      }
    }

    // Cancel / return / fake / restore changes whether the order still counts for its customer
    if (isLiveOrder(existingOrder) !== isLiveOrder(order)) {
      await reconcileCustomerForOrder({ order, updatedBy: req.user?.name || req.user?.did || 'staff' });
    } else if (isLiveOrder(order) && customerInfoChanged(existingOrder.billingInfo, order.billingInfo)) {
      await upsertCustomerFromOrder({ order, updatedBy: req.user?.name || req.user?.did || 'staff' });
    }

    await syncPaymentDocument(order, payload);
    // Status changes by staff (cancel, return, ...) keep the auto Pathao charge bill in step
    if (order.courier?.consignmentId) {
      await syncCourierBill(order).catch((err) => console.error('Failed to sync Pathao charge bill:', err));
    }

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const isCancelledOrder = ['fake', 'cancelled', 'canceled'].includes(order.status);
    const fallbackPaid = order.status === 'completed';
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (isCancelledOrder ? 'cancelled' : fallbackPaid ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? (order.totals?.total ?? 0) : 0);

    const orderWithCustomer = {
      ...order,
      id: order._id.toString(),
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
      paymentPhone: payment?.paymentPhone ?? order.paymentPhone ?? '',
      paymentDetails: payment || null,
    };

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "updated",
        typeDid: "121",
        description: `${actorName} updated order #${order.orderNumber || order.did || orderId}.`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for order update:", logErr);
    }

    return res.status(200).json({ status: 'success', data: orderWithCustomer });
  } catch (error) {
    next(error);
  }
};

// Soft delete an order by setting active = false and clean up its linked member and payment records.
export const deleteOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    // Try finding by _id (if valid ObjectId) or by custom id/did
    let query = {};
    if (Types.ObjectId.isValid(orderId)) {
      query = { _id: orderId };
    } else {
      query = { $or: [{ did: orderId }, { orderNumber: orderId }] };
    }

    const deletedOrder = await OrderModel.findOneAndUpdate(query, { $set: { active: false } }, { new: true }).lean();
    if (!deletedOrder) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    await reconcileCustomerForOrder({ order: deletedOrder, updatedBy: req.user?.name || req.user?.did || 'staff' });
    await releaseStockForDeletedOrder(deletedOrder, req.user?.name || req.user?.did || 'staff');

    // Safe cleanup of payment record
    try {
      await PaymentModel.findOneAndDelete({ orderId: deletedOrder._id });
    } catch (payErr) {
      console.error("Error deleting linked payment record:", payErr);
    }

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "deleted",
        typeDid: "666",
        description: `${actorName} deleted order #${deletedOrder.orderNumber || deletedOrder.did || orderId}.`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for order delete:", logErr);
    }

    return res.json({ status: 'success', message: 'Order deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// Soft delete multiple orders by setting active = false in bulk.
export const bulkDeleteOrders = async (req, res, next) => {
  try {
    const { ids } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ status: 'error', message: 'No order IDs provided' });
    }

    // Convert IDs to Mongoose ObjectIds where applicable
    const objectIds = ids.map(id => Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null).filter(Boolean);

    // Build query targeting ObjectIds, custom short IDs (did), or order numbers
    const deleteQuery = {
      $or: [
        { _id: { $in: objectIds } },
        { did: { $in: ids } },
        { orderNumber: { $in: ids } }
      ]
    };

    // Find orders to identify linked members and payments before deletion
    const orders = await OrderModel.find(deleteQuery).lean();
    if (orders.length === 0) {
      return res.status(404).json({ status: 'error', message: 'No orders found to delete' });
    }

    // Perform soft delete of order documents (active = false)
    await OrderModel.updateMany(deleteQuery, { $set: { active: false } });

    const orderDbIds = orders.map(o => o._id);

    const actor = req.user?.name || req.user?.did || 'staff';
    for (const ord of orders) {
      try {
        await reconcileCustomerForOrder({ order: { ...ord, active: false }, updatedBy: actor });
        await releaseStockForDeletedOrder({ ...ord, active: false }, actor);
      } catch (cleanupErr) {
        console.error(`Cleanup failed for bulk-deleted order ${ord.orderNumber}:`, cleanupErr);
      }
    }

    // Delete all linked payment documents in bulk
    try {
      await PaymentModel.deleteMany({ orderId: { $in: orderDbIds } });
    } catch (payErr) {
      console.error("Error deleting payments on bulk order delete:", payErr);
    }

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "deleted",
        typeDid: "666",
        description: `${actorName} bulk deleted ${orders.length} order(s).`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for bulk order delete:", logErr);
    }

    return res.json({ status: 'success', message: `${orders.length} order(s) deleted`, data: { deleted: orders.length } });
  } catch (error) {
    next(error);
  }
};

// Bulk update orders status and paymentStatus.
// This allows updating multiple orders at once, syncing payments and member totals.
export const bulkUpdateOrders = async (req, res, next) => {
  try {
    const { ids, status, paymentStatus } = req.body;
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ status: 'error', message: 'No order IDs provided' });
    }

    // Convert IDs to Mongoose ObjectIds where applicable
    const objectIds = ids.map(id => Types.ObjectId.isValid(id) ? new Types.ObjectId(id) : null).filter(Boolean);

    // Query targeting ObjectIds, custom short IDs (did), or order numbers
    const query = {
      $or: [
        { _id: { $in: objectIds } },
        { did: { $in: ids } },
        { orderNumber: { $in: ids } }
      ]
    };

    // Prepare update parameters
    const updateFields = {};
    if (status) {
      updateFields.status = status.toLowerCase();
      // updateMany skips schema validation, so check the status against the model enum here
      const allowedStatuses = OrderModel.schema.path('status').enumValues;
      if (!allowedStatuses.includes(updateFields.status)) {
        return res.status(400).json({ status: 'error', message: `Invalid order status: ${status}` });
      }
      if (updateFields.status === 'fake') {
        updateFields.active = false;
      } else if (['pending', 'processing', 'hold', 'shipped', 'completed'].includes(updateFields.status)) {
        updateFields.active = true;
      }
      updateFields.isLead = false;
    }
    if (paymentStatus) {
      updateFields.paymentStatus = paymentStatus.toLowerCase();
    }

    // Find affected orders first to read references before updating
    const orders = await OrderModel.find(query).lean();
    if (orders.length === 0) {
      return res.status(404).json({ status: 'error', message: 'No orders found' });
    }

    // Update order documents status in bulk
    if (Object.keys(updateFields).length > 0) {
      await OrderModel.updateMany(query, { $set: updateFields });
      if (updateFields.status) {
        for (const ord of orders) {
          notifyOrderStatusChange({ ...ord, ...updateFields }, ord.status);
          await syncOrderStock(ord, { actor: req.user?.name || req.user?.did || 'staff' });
        }
      }
      if (CONFIRMED_PURCHASE_STATUSES.includes(updateFields.status)) {
        await dispatchConfirmedOrderEvents(orders.filter((ord) => ord.status !== updateFields.status).map((ord) => ord._id));
      }
    }

    // If marked as fake or cancelled in bulk, archive fake orders and remove from members' active orders
    const isBulkRemovedStatus = ['fake', 'cancelled', 'canceled'].includes(updateFields.status);
    if (updateFields.status === 'fake') {
      // Sequential so orders from the same customer in one batch share a single spam entry
      for (const ord of orders) {
        const ip = ord.ipAddress || null;
        archiveFakeOrder(ord, req.user?.userId || null, req.body?.reason || "Bulk marked as fake order").catch(e => console.error(e));
        
        const rawOrdPhone = ord.billingInfo?.phone || ord.shippingInfo?.phone || "";
        const phone = rawOrdPhone.replace(/\D/g, '').slice(-11) || rawOrdPhone;
        const email = ord.billingInfo?.email || ord.shippingInfo?.email || "";
        if (ip || phone || email) {
          try {
            await addToSpamList({ ip, phone, email });
          } catch (e) {
            console.error("Error adding to spam list:", e);
          }
        }
        if (ord.status !== 'fake') {
          sendFakeOrderCapiEventToAllSites({
            orderNumber: ord.orderNumber || '',
            phone,
            email,
            fullName: ord.billingInfo?.fullName || ord.shippingInfo?.fullName || '',
            city: ord.billingInfo?.city || ord.shippingInfo?.city || ord.billingInfo?.district || '',
            state: ord.billingInfo?.division || ord.shippingInfo?.division || ord.billingInfo?.district || '',
            ipAddress: ord.tracking?.ipAddress || ip || '',
            userAgent: ord.tracking?.userAgent || '',
            fbp: ord.tracking?.fbp || '',
            fbc: ord.tracking?.fbc || '',
            value: Number(ord.totals?.total || 0),
            source: 'order_bulk_fake',
          }).catch(() => null);
        }
      }
    } else {
      for (const ord of orders) {
        if (ord.status === 'fake') {
          FakeOrderModel.deleteMany({ orderId: ord._id }).catch(e => console.error('Error removing fake order:', e));
          const rawOrdPhone = ord.billingInfo?.phone || ord.shippingInfo?.phone || '';
          const phone = rawOrdPhone.replace(/\D/g, '').slice(-11) || rawOrdPhone;
          const email = ord.billingInfo?.email || ord.shippingInfo?.email || '';
          const spamDeleteQuery = [];
          if (phone) spamDeleteQuery.push({ phone: new RegExp(phone.slice(-10)) });
          if (email) spamDeleteQuery.push({ email: email.toLowerCase() });
          if (spamDeleteQuery.length > 0) {
            SpamListModel.deleteMany({ $or: spamDeleteQuery }).catch(e => console.error('Error removing from spam list:', e));
          }
        }
      }
    }

    // Loop through each order to update payments
    let returnBillType = null;
    if (updateFields.status === 'return' && req.body.returnFee > 0) {
      returnBillType = await BillTypeModel.findOne({ name: 'Return' });
      if (!returnBillType) {
        returnBillType = await BillTypeModel.create({ name: 'Return' });
      }
    }

    for (const order of orders) {
      const updatedOrder = await OrderModel.findById(order._id).lean();
      if (!updatedOrder) continue;
      if (isLiveOrder(order) !== isLiveOrder(updatedOrder)) {
        await reconcileCustomerForOrder({ order: updatedOrder, updatedBy: req.user?.name || req.user?.did || 'staff' });
      }
      // syncPaymentDocument keeps the order's payment fields and its payment record in step
      // (zeroes cancelled/fake/returned orders, only creates a record once the order has shipped)
      const isClosingStatus = ['fake', 'cancelled', 'canceled', 'return'].includes(updateFields.status);
      await syncPaymentDocument(updatedOrder, !isClosingStatus && paymentStatus ? { paymentStatus: paymentStatus.toLowerCase() } : {});
      if (updateFields.status === 'return' && returnBillType) {
        try {
          await BillingModel.create({
            orderId: updatedOrder._id,
            billTypeId: returnBillType._id,
            ...buildReturnBillDetails(updatedOrder),
            totalAmount: Number(req.body.returnFee),
            amount: Number(req.body.returnFee),
            pendingAmount: Number(req.body.returnFee),
            status: 'active',
          });
        } catch (billingErr) {
          console.error("Error creating return billing:", billingErr);
        }
      }
      if (updatedOrder.courier?.consignmentId) {
        await syncCourierBill(updatedOrder).catch((err) => console.error('Failed to sync Pathao charge bill:', err));
      }
    }

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      const parts = [];
      if (status) parts.push(`status → ${status}`);
      if (paymentStatus) parts.push(`paymentStatus → ${paymentStatus}`);
      await LogModel.create({
        type: "updated",
        typeDid: "121",
        description: `${actorName} bulk updated ${orders.length} order(s): ${parts.join(", ") || "no changes"}.`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for bulk order update:", logErr);
    }

    return res.json({ status: 'success', message: 'Orders updated successfully' });
  } catch (error) {
    next(error);
  }
};

// Render printable HTML / PDF invoice view for a specific order.
export const getOrderInvoiceView = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    // Sequential order numbers are not accepted on this unauthenticated dashboard link
    const query = Types.ObjectId.isValid(orderId) ? { _id: orderId } : { did: orderId };

    const order = await OrderModel.findOne(query).lean();
    if (!order) {
      return res.status(404).send("<h1 style='font-family:sans-serif;text-align:center;padding:50px;'>Order Invoice Not Found</h1>");
    }

    const subtotal = Number(order.totals?.subtotal || order.subtotal || 0);
    const shippingFee = Number(order.totals?.shippingFee || order.shippingFee || order.shippingTotalAmount || 0);
    const discountAmount = Number(order.discountTotalAmount || order.totals?.discount || 0);
    const calculatedTotal = subtotal + shippingFee - discountAmount;
    const totalAmount = Number(order.totals?.total !== undefined ? order.totals.total : (order.totalAmount !== undefined ? order.totalAmount : calculatedTotal));
    const couponCode = order.couponCode ? String(order.couponCode).trim().toUpperCase() : null;

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (order.status === 'completed' ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? totalAmount : 0);

    const formattedOrderData = {
      orderId: order.orderNumber || order.did || order._id?.toString()?.slice(-6),
      status: order.status || 'processing',
      orderType: order.orderType || 'online',
      createdAt: order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      customerName: order.billingInfo?.fullName || "Valued Customer",
      customerEmail: order.billingInfo?.email || "",
      customerPhone: order.billingInfo?.phone || "",
      billingAddress: order.billingInfo || {},
      shippingAddress: order.shippingInfo || order.billingInfo || {},
      items: Array.isArray(order.items) ? order.items.map(item => {
        const qty = Number(item.quantity || 1);
        const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
        const itemSubtotal = Number(item.subtotal ?? (unitPrice * qty) ?? 0);
        const variantParts = [item.size, item.concentration, item.variant, item.variantName].filter(Boolean);
        const variantName = [...new Set(variantParts)].join(' • ');

        return {
          productName: item.name || item.productName || "Product",
          variantName,
          size: item.size || "",
          concentration: item.concentration || "",
          quantity: qty,
          price: unitPrice,
          unitPrice,
          subtotal: itemSubtotal
        };
      }) : [],
      subtotal,
      shippingFee,
      discountAmount,
      couponCode,
      totalAmount,
      paymentMethod: order.paymentMethod || "Cash on Delivery",
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
    };

    const clientKey = order.client || config.clientKey || 'surokkha';

    let templateConfig = null;
    try {
      const storeSettings = await StoreSettingsModel.findOne({ key: "default" }).lean();
      if (storeSettings?.templates?.isActive) {
        templateConfig = storeSettings.templates;
      }
    } catch (_) {}

    const invoiceHtml = getClientInvoiceHtml({
      order: formattedOrderData,
      isPrintView: true,
      client: clientKey,
      logoUrl: config.logoUrl || undefined,
      templateConfig,
    });
    res.setHeader("Content-Type", "text/html");
    res.setHeader("Content-Disposition", `inline; filename="Invoice-${formattedOrderData.orderId}.pdf"`);
    return res.send(invoiceHtml);
  } catch (error) {
    next(error);
  }
};

// Generates and downloads a PNG invoice image named directly after the order ID (e.g. SH-1001.png)
export const getOrderInvoiceImage = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const query = Types.ObjectId.isValid(orderId) ? { _id: orderId } : { $or: [{ did: orderId }, { orderNumber: orderId }] };
    const order = await OrderModel.findOne(query).lean();
    if (!order) {
      return res.status(404).json({ status: 'error', message: 'Order not found' });
    }

    const subtotal = Number(order.totals?.subtotal || order.subtotal || 0);
    const shippingFee = Number(order.totals?.shippingFee || order.totals?.deliveryCharge || order.shippingFee || order.shippingTotalAmount || 0);
    const discountAmount = Number(order.discountTotalAmount || order.totals?.discount || 0);
    const totalAmount = Number(order.totals?.total ?? order.totalAmount ?? (subtotal + shippingFee - discountAmount));

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (order.status === 'completed' ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? totalAmount : 0);

    const rawOrderNumber = String(order.orderNumber || order.did || order._id.toString().slice(-6)).replace(/[^a-zA-Z0-9._-]/g, '');
    const storefront = order.siteSlug ? await StorefrontModel.findOne({ slug: order.siteSlug }).lean().catch(() => null) : null;
    const pngBuffer = await generateInvoicePngBuffer({
      orderId: rawOrderNumber,
      siteSlug: order.siteSlug || storefront?.slug || '',
      siteName: storefront?.name || order.siteName || 'Surokkha Store',
      siteContact: storefront?.contact || null,
      clientDomain: storefront?.domain || order.clientDomain || '',
      createdAt: order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '',
      customerName: order.billingInfo?.fullName || order.shippingInfo?.fullName || 'Valued Customer',
      customerPhone: order.billingInfo?.phone || order.shippingInfo?.phone || '',
      billingAddress: order.billingInfo || {},
      shippingAddress: order.shippingInfo || order.billingInfo || {},
      items: Array.isArray(order.items) ? order.items : [],
      subtotal,
      shippingFee,
      discountAmount,
      totalAmount,
      paymentMethod: order.paymentMethod || 'Cash on Delivery',
      orderType: order.orderType || 'online',
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="${rawOrderNumber}.png"`);
    return res.send(pngBuffer);
  } catch (error) {
    next(error);
  }
};

// Dispatches order invoice email to the customer or specified recipient email
export const sendOrderInvoiceEmail = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const recipientEmail = String(req.body?.email || req.body?.recipientEmail || "").trim();

    let query = {};
    if (Types.ObjectId.isValid(orderId)) {
      query = { _id: orderId };
    } else {
      query = { $or: [{ did: orderId }, { orderNumber: orderId }] };
    }

    const order = await OrderModel.findOne(query).lean();
    if (!order) {
      return res.status(404).json({
        status: "error",
        message: "Order not found",
      });
    }

    const targetEmail = recipientEmail || order.billingInfo?.email || "";
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      return res.status(400).json({
        status: "error",
        message: "A valid recipient email address is required.",
      });
    }

    const subtotal = Number(order.totals?.subtotal || order.subtotal || 0);
    const shippingFee = Number(order.totals?.shippingFee || order.shippingFee || order.shippingTotalAmount || 0);
    const discountAmount = Number(order.discountTotalAmount || order.totals?.discount || 0);
    const calculatedTotal = subtotal + shippingFee - discountAmount;
    const totalAmount = Number(order.totals?.total !== undefined ? order.totals.total : (order.totalAmount !== undefined ? order.totalAmount : calculatedTotal));
    const couponCode = order.couponCode ? String(order.couponCode).trim().toUpperCase() : null;
    const formattedOrderId = order.orderNumber || order.did || order._id?.toString()?.slice(-6);

    const payment = await PaymentModel.findOne({ orderId: order._id }).lean();
    const effectivePaymentStatus = payment?.status || order.paymentStatus || (order.status === 'completed' ? 'paid' : 'pending');
    const effectivePaid = payment?.paidAmount ?? order.paidAmount ?? (effectivePaymentStatus === 'paid' ? totalAmount : 0);

    const formattedOrderData = {
      orderId: formattedOrderId,
      status: order.status || "processing",
      orderType: order.orderType || "online",
      createdAt: order.createdAt ? new Date(order.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) : new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      customerName: order.billingInfo?.fullName || "Valued Customer",
      customerEmail: targetEmail,
      customerPhone: order.billingInfo?.phone || "",
      billingAddress: order.billingInfo || {},
      shippingAddress: order.shippingInfo || order.billingInfo || {},
      items: Array.isArray(order.items) ? order.items.map(item => {
        const qty = Number(item.quantity || 1);
        const unitPrice = Number(item.unitPrice ?? item.price ?? 0);
        const itemSubtotal = Number(item.subtotal ?? (unitPrice * qty) ?? 0);
        const variantParts = [item.size, item.concentration, item.variant, item.variantName].filter(Boolean);
        const variantName = [...new Set(variantParts)].join(' • ');

        return {
          productName: item.name || item.productName || "Product",
          variantName,
          size: item.size || "",
          concentration: item.concentration || "",
          quantity: qty,
          price: unitPrice,
          unitPrice,
          subtotal: itemSubtotal
        };
      }) : [],
      subtotal,
      shippingFee,
      discountAmount,
      couponCode,
      totalAmount,
      paymentMethod: order.paymentMethod || "Cash on Delivery",
      paymentStatus: effectivePaymentStatus,
      paidAmount: effectivePaid,
    };

    const [{ transport, config: smtpConfig }, webmailAddress] = await Promise.all([
      getSmtpTransport(),
      getWebmailAddress(),
    ]);
    if (!smtpConfig.isConfigured || !transport) {
      return res.status(400).json({
        status: "error",
        message: "SMTP server is not configured. Please configure SMTP in Settings > SMTP Configuration first.",
      });
    }

    const site = await resolveStorefrontForEmail({
      siteKey: order.siteKey,
      clientDomain: order.clientDomain,
      orderId: formattedOrderId,
    });
    const brandDisplayName = site.name || smtpConfig.fromName || config.brandName || "Surokkha";
    const fromEmail = smtpConfig.fromEmail || smtpConfig.user || `no-reply@${config.domain || 'plexivia.online'}`;
    const fromAddress = { name: brandDisplayName, address: fromEmail };
    const replyEmail = site.email || webmailAddress;

    const htmlContent = buildOrderInvoiceEmailHtml({
      order: { ...formattedOrderData, siteKey: order.siteKey || site.key, clientDomain: order.clientDomain || site.domain },
      logoUrl: site.logo,
      site,
    });

    await transport.sendMail({
      from: fromAddress,
      to: targetEmail,
      replyTo: replyEmail ? { name: brandDisplayName, address: replyEmail } : fromAddress,
      subject: `${brandDisplayName}: Order Invoice & Details - #${formattedOrderId}`,
      html: htmlContent,
    });

    return res.json({
      status: "success",
      message: `Invoice email sent successfully to ${targetEmail}`,
      recipientEmail: targetEmail,
      orderId: formattedOrderId,
    });
  } catch (error) {
    next(error);
  }
};




// Fetch the spam list (Dashboard/Admin only)
export const getSpamList = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const query = {};

    // Optional search on phone or email
    const q = String(req.query.q || "").trim();
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ phone: rx }, { email: rx }];
    }

    const total = await SpamListModel.countDocuments(query);
    const list = await SpamListModel.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return res.json({
      status: 'success',
      data: list,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// Manually add a phone and/or email to the spam list (Dashboard/Admin only)
export const addSpamListEntry = async (req, res, next) => {
  try {
    const rawPhone = String(req.body?.phone || '').trim();
    const phone = rawPhone ? rawPhone.replace(/\D/g, '').slice(-11) : '';
    const email = String(req.body?.email || '').trim().toLowerCase();

    if (!phone && !email) {
      return res.status(400).json({ status: 'error', message: 'Phone or email is required' });
    }
    if (rawPhone && phone.length !== 11) {
      return res.status(400).json({ status: 'error', message: 'Enter a valid 11-digit phone number' });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ status: 'error', message: 'Enter a valid email address' });
    }

    const existsQuery = [];
    if (phone) existsQuery.push({ phone });
    if (email) existsQuery.push({ email });
    const existing = await SpamListModel.findOne({ $or: existsQuery }).lean();
    if (existing) {
      return res.status(409).json({ status: 'error', message: 'This phone or email is already in the spam list' });
    }

    const entry = await SpamListModel.create({ phone, email });

    sendFakeOrderCapiEventToAllSites({
      phone,
      email,
      fullName: String(req.body?.fullName || req.body?.name || '').trim(),
      ipAddress: String(req.body?.ip || req.body?.ipAddress || '').trim(),
      source: 'spam_list',
    }).catch(() => null);

    try {
      const actorName = req.user?.name || req.user?.email || 'Admin';
      const actorDid = req.user?.did || req.user?.userId || 'system';
      await LogModel.create({
        type: 'created',
        typeDid: entry.id,
        description: `${actorName} added ${[phone, email].filter(Boolean).join(' / ')} to the spam list.`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.warn('Failed to create log for spam list add:', logErr);
    }

    return res.status(201).json({ status: 'success', message: 'Added to spam list', data: entry });
  } catch (error) {
    next(error);
  }
};

// Delete an entry from the spam list (Dashboard/Admin only)
export const deleteSpamListEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await SpamListModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ status: 'error', message: 'Spam list entry not found' });
    }
    return res.json({ status: 'success', message: 'Entry removed from spam list' });
  } catch (error) {
    next(error);
  }
};

// Tracking view for one order: device/IP fingerprint, the visitor's full journey and orders sharing its IP or phone
export const getOrderTracking = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid order ID' });
    }
    const order = await OrderModel.findById(orderId)
      .select('orderNumber status orderType siteKey clientDomain createdAt totals billingInfo shippingInfo ipAddress fb_login_id tracking couponCode paymentMethod')
      .lean();
    if (!order) return res.status(404).json({ status: 'error', message: 'Order not found' });

    const [visitor, related] = await Promise.all([
      order.tracking?.visitorId ? getVisitorProfile(order.tracking.visitorId) : null,
      getRelatedOrders(order),
    ]);

    return res.json({ status: 'success', data: { order: { ...order, id: String(order._id) }, visitor, related } });
  } catch (error) {
    next(error);
  }
};
