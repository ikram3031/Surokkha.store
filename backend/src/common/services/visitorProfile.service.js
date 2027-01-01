import { ProductEventModel } from "../models/productEvent.model.js";
import { PageViewModel } from "../models/pageView.model.js";
import { OrderModel } from "../models/order.model.js";

const ORDER_FIELDS = "orderNumber status totals.total createdAt billingInfo.firstName billingInfo.lastName billingInfo.phone ipAddress tracking siteKey";

const DHAKA_DAY = { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Dhaka" };

// Shapes an order row for the visitor timeline
const slimOrder = (o) => ({
  id: String(o._id),
  orderNumber: o.orderNumber,
  status: o.status,
  total: o.totals?.total || 0,
  createdAt: o.createdAt,
  name: [o.billingInfo?.firstName, o.billingInfo?.lastName].filter(Boolean).join(" "),
  phone: o.billingInfo?.phone || "",
  ipAddress: o.ipAddress || o.tracking?.ipAddress || "",
  device: o.tracking?.device || "",
  os: o.tracking?.os || "",
  browser: o.tracking?.browser || "",
  visitorId: o.tracking?.visitorId || "",
  siteKey: o.siteKey,
});

// Everything known about one browser visitor id: stats, pageviews, product actions and orders
export const getVisitorProfile = async (visitorId, { eventLimit = 300 } = {}) => {
  const id = String(visitorId || "").trim();
  if (!id) return null;

  const [productSummary, pageSummary, productDays, pageDays, productSources, pageSources, events, pageViews, orders] = await Promise.all([
    ProductEventModel.aggregate([
      { $match: { visitorId: id } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          firstSeen: { $min: "$createdAt" },
          lastSeen: { $max: "$createdAt" },
          ips: { $addToSet: "$ipAddress" },
          devices: { $addToSet: "$device" },
          sites: { $addToSet: "$site" },
          views: { $sum: { $cond: [{ $eq: ["$eventType", "view"] }, 1, 0] } },
          carts: { $sum: { $cond: [{ $eq: ["$eventType", "add_to_cart"] }, 1, 0] } },
          checkouts: { $sum: { $cond: [{ $eq: ["$eventType", "checkout"] }, 1, 0] } },
        },
      },
    ]),
    PageViewModel.aggregate([
      { $match: { visitorId: id } },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          firstSeen: { $min: "$createdAt" },
          lastSeen: { $max: "$createdAt" },
          ips: { $addToSet: "$ipAddress" },
          devices: { $addToSet: "$device" },
          sites: { $addToSet: "$site" },
        },
      },
    ]),
    ProductEventModel.aggregate([{ $match: { visitorId: id } }, { $group: { _id: { $dateToString: DHAKA_DAY } } }]),
    PageViewModel.aggregate([{ $match: { visitorId: id } }, { $group: { _id: { $dateToString: DHAKA_DAY } } }]),
    ProductEventModel.aggregate([
      { $match: { visitorId: id } },
      { $group: { _id: "$source", n: { $sum: 1 }, first: { $min: "$createdAt" } } },
    ]),
    PageViewModel.aggregate([
      { $match: { visitorId: id } },
      { $group: { _id: "$source", n: { $sum: 1 }, first: { $min: "$createdAt" } } },
    ]),
    ProductEventModel.find({ visitorId: id })
      .select("site productKey productName eventType quantity value source referrer pageUrl device os browser ipAddress createdAt")
      .sort({ createdAt: -1 })
      .limit(eventLimit)
      .lean(),
    PageViewModel.find({ visitorId: id })
      .select("site path pageType title source referrer device os browser ipAddress createdAt")
      .sort({ createdAt: -1 })
      .limit(eventLimit)
      .lean(),
    OrderModel.find({ "tracking.visitorId": id }).select(ORDER_FIELDS).sort({ createdAt: -1 }).limit(50).lean(),
  ]);

  const ps = productSummary[0] || {};
  const pvs = pageSummary[0] || {};
  const firstDates = [ps.firstSeen, pvs.firstSeen].filter(Boolean).map((d) => new Date(d).getTime());
  const lastDates = [ps.lastSeen, pvs.lastSeen].filter(Boolean).map((d) => new Date(d).getTime());
  const firstSeen = firstDates.length ? new Date(Math.min(...firstDates)) : orders.at(-1)?.createdAt || null;
  const lastSeen = lastDates.length ? new Date(Math.max(...lastDates)) : orders[0]?.createdAt || null;
  const activeDaySet = new Set([...productDays.map((d) => d._id), ...pageDays.map((d) => d._id)].filter(Boolean));
  const sourceMap = new Map();
  for (const x of [...productSources, ...pageSources]) {
    const key = x._id || "direct";
    const existing = sourceMap.get(key) || { source: key, count: 0, first: null };
    existing.count += x.n;
    if (x.first && (!existing.first || new Date(x.first) < new Date(existing.first))) {
      existing.first = x.first;
    }
    sourceMap.set(key, existing);
  }
  const mergedSources = [...sourceMap.values()].sort((a, b) => new Date(a.first) - new Date(b.first));
  const mappedPages = pageViews.map((pv) => ({
    _id: `pv_${pv._id}`,
    site: pv.site || "shop",
    productKey: "",
    productName: pv.title || pv.path || "Page view",
    eventType: "page_view",
    pageUrl: pv.path || "/",
    source: pv.source || "direct",
    referrer: pv.referrer || "",
    device: pv.device || "",
    os: pv.os || "",
    browser: pv.browser || "",
    ipAddress: pv.ipAddress || "",
    createdAt: pv.createdAt,
  }));
  const mergedEvents = [...events, ...mappedPages]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, eventLimit);

  return {
    visitorId: id,
    firstSeen,
    lastSeen,
    totalEvents: (ps.total || 0) + (pvs.total || 0),
    pageViews: pvs.total || 0,
    activeDays: activeDaySet.size,
    views: ps.views || 0,
    carts: ps.carts || 0,
    checkouts: ps.checkouts || 0,
    ips: [...new Set([...(ps.ips || []), ...(pvs.ips || [])].filter(Boolean))],
    devices: [...new Set([...(ps.devices || []), ...(pvs.devices || [])].filter(Boolean))],
    sites: [...new Set([...(ps.sites || []), ...(pvs.sites || [])].filter(Boolean))],
    firstSource: mergedSources[0]?.source || "",
    sources: mergedSources.map(({ source, count }) => ({ source, count })),
    orders: orders.map(slimOrder),
    events: mergedEvents,
  };
};

// Other orders that share this order's IP or phone (possible same person on another device)
export const getRelatedOrders = async (order) => {
  const ip = order.ipAddress || order.tracking?.ipAddress;
  const phone = order.billingInfo?.phone;
  const or = [ip && { ipAddress: ip }, phone && { "billingInfo.phone": phone }].filter(Boolean);
  if (!or.length) return [];
  const rows = await OrderModel.find({ _id: { $ne: order._id }, $or: or }).select(ORDER_FIELDS).sort({ createdAt: -1 }).limit(30).lean();
  return rows.map((o) => ({
    ...slimOrder(o),
    matchedBy: [ip && slimOrder(o).ipAddress === ip && "ip", phone && o.billingInfo?.phone === phone && "phone"].filter(Boolean),
  }));
};

// First-seen date, active Dhaka days and order count across ProductEvents and PageViews for live visitor flags
export const getVisitorFlags = async (visitorIds = []) => {
  const ids = [...new Set(visitorIds.filter(Boolean))];
  if (!ids.length) return {};
  const [productSeen, pageSeen, orders] = await Promise.all([
    ProductEventModel.aggregate([
      { $match: { visitorId: { $in: ids } } },
      { $group: { _id: "$visitorId", firstSeen: { $min: "$createdAt" }, days: { $addToSet: { $dateToString: DHAKA_DAY } } } },
    ]),
    PageViewModel.aggregate([
      { $match: { visitorId: { $in: ids } } },
      { $group: { _id: "$visitorId", firstSeen: { $min: "$createdAt" }, days: { $addToSet: { $dateToString: DHAKA_DAY } } } },
    ]),
    OrderModel.aggregate([
      { $match: { "tracking.visitorId": { $in: ids } } },
      { $group: { _id: "$tracking.visitorId", n: { $sum: 1 } } },
    ]),
  ]);
  const merged = new Map();
  for (const r of [...productSeen, ...pageSeen]) {
    const existing = merged.get(r._id) || { firstSeen: null, days: new Set() };
    if (r.firstSeen && (!existing.firstSeen || new Date(r.firstSeen) < new Date(existing.firstSeen))) {
      existing.firstSeen = r.firstSeen;
    }
    for (const d of r.days || []) existing.days.add(d);
    merged.set(r._id, existing);
  }
  const flags = {};
  for (const [vid, info] of merged.entries()) {
    flags[vid] = { firstSeen: info.firstSeen, activeDays: info.days.size, orders: 0 };
  }
  for (const r of orders) {
    flags[r._id] = { ...(flags[r._id] || { firstSeen: null, activeDays: 0 }), orders: r.n };
  }
  return flags;
};
