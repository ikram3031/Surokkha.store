import { OrderModel } from "../models/order.model.js";
import { FakeOrderModel } from "../models/fakeOrder.model.js";
import { SpamListModel } from "../models/spamList.model.js";
import { sendFakeOrderCapiEventToAllSites } from "./facebookCapi.service.js";

const DEFAULT_MIN_GAP_SECONDS = 3;
const DEFAULT_MAX_GAP_SECONDS = 8;
const MAX_RECENT_LOGS = 25;

let dripTimer = null;

const state = {
  status: "idle",
  queue: [],
  cursor: 0,
  total: 0,
  sent: 0,
  failed: 0,
  fakeOrdersCount: 0,
  spamListCount: 0,
  minGapSeconds: DEFAULT_MIN_GAP_SECONDS,
  maxGapSeconds: DEFAULT_MAX_GAP_SECONDS,
  startedAt: null,
  completedAt: null,
  lastSentAt: null,
  lastEntry: null,
  recentLogs: [],
};

// Normalizes a phone string into canonical BD 8801XXXXXXXXX digits for deduplication
const normalizePhoneKey = (raw = "") => {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("880") && digits.length === 13) return digits;
  if (digits.startsWith("01") && digits.length === 11) return `88${digits}`;
  if (digits.startsWith("1") && digits.length === 10) return `880${digits}`;
  return digits;
};

// Picks a random integer delay in milliseconds between min and max seconds
const pickGapMs = (minSec, maxSec) => {
  const lo = Math.max(1, Number(minSec) || DEFAULT_MIN_GAP_SECONDS);
  const hi = Math.max(lo, Number(maxSec) || DEFAULT_MAX_GAP_SECONDS);
  const sec = lo + Math.random() * (hi - lo);
  return Math.round(sec * 1000);
};

// Builds a deduplicated list of fake orders and spam list entries ready for Meta CAPI
const collectFakeAndSpamEntries = async () => {
  const [fakeOrders, archivedFakes, spamEntries] = await Promise.all([
    OrderModel.find({
      $or: [{ status: /^fake$/i }, { orderStatus: /^fake$/i }],
    })
      .select("orderNumber billingInfo shippingInfo customer totals tracking ipAddress userAgent createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    FakeOrderModel.find({})
      .select("orderNumber customer billingInfo shippingInfo totals createdAt")
      .sort({ createdAt: -1 })
      .lean(),
    SpamListModel.find({})
      .select("name phone email ip createdAt")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const byKey = new Map();
  let fakeOrdersCount = 0;
  let spamListCount = 0;

  const upsertEntry = (entry) => {
    const phoneKey = normalizePhoneKey(entry.phone);
    const emailKey = String(entry.email || "").trim().toLowerCase();
    const ipKey = String(entry.ipAddress || "").trim();
    const dedupeKey = phoneKey ? `p:${phoneKey}` : emailKey ? `e:${emailKey}` : ipKey ? `ip:${ipKey}` : "";
    if (!dedupeKey) return false;

    const existing = byKey.get(dedupeKey);
    if (!existing) {
      byKey.set(dedupeKey, { ...entry, dedupeKey });
      return true;
    }

    if (!existing.fullName && entry.fullName) existing.fullName = entry.fullName;
    if (!existing.email && entry.email) existing.email = entry.email;
    if (!existing.phone && entry.phone) existing.phone = entry.phone;
    if (!existing.city && entry.city) existing.city = entry.city;
    if (!existing.state && entry.state) existing.state = entry.state;
    if (!existing.ipAddress && entry.ipAddress) existing.ipAddress = entry.ipAddress;
    if (!existing.userAgent && entry.userAgent) existing.userAgent = entry.userAgent;
    if (!existing.fbp && entry.fbp) existing.fbp = entry.fbp;
    if (!existing.fbc && entry.fbc) existing.fbc = entry.fbc;
    if (!existing.orderNumber && entry.orderNumber) existing.orderNumber = entry.orderNumber;
    if (!existing.value && entry.value) existing.value = entry.value;
    return false;
  };

  for (const order of fakeOrders) {
    const info = order.shippingInfo?.phone ? order.shippingInfo : order.billingInfo || order.customer || {};
    const added = upsertEntry({
      orderNumber: order.orderNumber || "",
      phone: info.phone || order.billingInfo?.phone || order.customer?.phone || "",
      email: info.email || order.billingInfo?.email || order.customer?.email || "",
      fullName: info.fullName || info.name || order.billingInfo?.fullName || order.customer?.name || "",
      city: info.thana || info.city || order.billingInfo?.thana || "",
      state: info.district || info.state || order.billingInfo?.district || "",
      ipAddress: order.tracking?.ipAddress || order.ipAddress || "",
      userAgent: order.tracking?.userAgent || order.userAgent || "",
      fbp: order.tracking?.fbp || "",
      fbc: order.tracking?.fbc || "",
      value: Number(order.totals?.total || 0),
      source: "fake_order_drip",
    });
    if (added) fakeOrdersCount += 1;
  }

  for (const fake of archivedFakes) {
    const info = fake.customer || fake.shippingInfo || fake.billingInfo || {};
    const added = upsertEntry({
      orderNumber: fake.orderNumber || "",
      phone: info.phone || fake.billingInfo?.phone || "",
      email: info.email || fake.billingInfo?.email || "",
      fullName: info.fullName || info.name || fake.billingInfo?.fullName || "",
      city: info.thana || info.city || "",
      state: info.district || info.state || "",
      ipAddress: "",
      userAgent: "",
      fbp: "",
      fbc: "",
      value: Number(fake.totals?.total || 0),
      source: "fake_order_drip",
    });
    if (added) fakeOrdersCount += 1;
  }

  for (const spam of spamEntries) {
    const added = upsertEntry({
      orderNumber: "",
      phone: spam.phone || "",
      email: spam.email || "",
      fullName: spam.name || "",
      city: "",
      state: "",
      ipAddress: spam.ip || "",
      userAgent: "",
      fbp: "",
      fbc: "",
      value: 0,
      source: "spam_list_drip",
    });
    if (added) spamListCount += 1;
  }

  return {
    entries: Array.from(byKey.values()),
    fakeOrdersCount,
    spamListCount,
  };
};

// Appends a compact log item to the in-memory recent logs ring buffer
const pushRecentLog = (logItem) => {
  state.recentLogs = [logItem, ...state.recentLogs].slice(0, MAX_RECENT_LOGS);
};

// Processes the next queued fake/spam entry and schedules the following tick
const processNextTick = async () => {
  if (state.status !== "running") return;
  if (state.cursor >= state.queue.length) {
    state.status = "completed";
    state.completedAt = new Date().toISOString();
    dripTimer = null;
    return;
  }

  const entry = state.queue[state.cursor];
  state.cursor += 1;

  try {
    await sendFakeOrderCapiEventToAllSites({
      orderNumber: entry.orderNumber,
      phone: entry.phone,
      email: entry.email,
      fullName: entry.fullName,
      city: entry.city,
      state: entry.state,
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
      fbp: entry.fbp,
      fbc: entry.fbc,
      value: entry.value,
      source: entry.source,
    });
    state.sent += 1;
    state.lastSentAt = new Date().toISOString();
    state.lastEntry = entry.phone || entry.email || entry.ipAddress || entry.orderNumber;
    pushRecentLog({
      ok: true,
      at: state.lastSentAt,
      phone: entry.phone || "",
      orderNumber: entry.orderNumber || "",
      source: entry.source,
    });
  } catch (err) {
    state.failed += 1;
    pushRecentLog({
      ok: false,
      at: new Date().toISOString(),
      phone: entry.phone || "",
      orderNumber: entry.orderNumber || "",
      source: entry.source,
      error: err?.message || "Failed to send Fake Order CAPI event",
    });
  }

  if (state.status !== "running") return;

  if (state.cursor >= state.queue.length) {
    state.status = "completed";
    state.completedAt = new Date().toISOString();
    dripTimer = null;
    return;
  }

  const delayMs = pickGapMs(state.minGapSeconds, state.maxGapSeconds);
  dripTimer = setTimeout(() => {
    processNextTick();
  }, delayMs);
};

// Returns current fake/spam exclusion drip status and live preview counts when idle
export const getFakeOrderDripStatus = async () => {
  if (state.status === "idle") {
    const preview = await collectFakeAndSpamEntries();
    return {
      status: state.status,
      total: preview.entries.length,
      sent: 0,
      failed: 0,
      remaining: preview.entries.length,
      fakeOrdersCount: preview.fakeOrdersCount,
      spamListCount: preview.spamListCount,
      minGapSeconds: state.minGapSeconds,
      maxGapSeconds: state.maxGapSeconds,
      startedAt: null,
      completedAt: null,
      lastSentAt: null,
      lastEntry: null,
      recentLogs: state.recentLogs,
    };
  }

  return {
    status: state.status,
    total: state.total,
    sent: state.sent,
    failed: state.failed,
    remaining: Math.max(0, state.total - state.cursor),
    fakeOrdersCount: state.fakeOrdersCount,
    spamListCount: state.spamListCount,
    minGapSeconds: state.minGapSeconds,
    maxGapSeconds: state.maxGapSeconds,
    startedAt: state.startedAt,
    completedAt: state.completedAt,
    lastSentAt: state.lastSentAt,
    lastEntry: state.lastEntry,
    recentLogs: state.recentLogs,
  };
};

// Starts dripping all deduplicated fake orders and spam list entries to all active Meta pixels
export const startFakeOrderDrip = async ({ minGapSeconds, maxGapSeconds } = {}) => {
  if (state.status === "running") {
    return getFakeOrderDripStatus();
  }

  if (dripTimer) {
    clearTimeout(dripTimer);
    dripTimer = null;
  }

  const minSec = Math.max(1, Number(minGapSeconds) || DEFAULT_MIN_GAP_SECONDS);
  const maxSec = Math.max(minSec, Number(maxGapSeconds) || DEFAULT_MAX_GAP_SECONDS);

  const collected = await collectFakeAndSpamEntries();

  state.queue = collected.entries;
  state.cursor = 0;
  state.total = collected.entries.length;
  state.sent = 0;
  state.failed = 0;
  state.fakeOrdersCount = collected.fakeOrdersCount;
  state.spamListCount = collected.spamListCount;
  state.minGapSeconds = minSec;
  state.maxGapSeconds = maxSec;
  state.startedAt = new Date().toISOString();
  state.completedAt = null;
  state.lastSentAt = null;
  state.lastEntry = null;
  state.recentLogs = [];

  if (state.total === 0) {
    state.status = "completed";
    state.completedAt = state.startedAt;
    return getFakeOrderDripStatus();
  }

  state.status = "running";
  processNextTick();
  return getFakeOrderDripStatus();
};

// Stops an active fake/spam exclusion drip immediately
export const stopFakeOrderDrip = async () => {
  if (dripTimer) {
    clearTimeout(dripTimer);
    dripTimer = null;
  }
  if (state.status === "running") {
    state.status = "stopped";
  }
  return getFakeOrderDripStatus();
};
