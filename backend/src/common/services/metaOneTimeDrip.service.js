import crypto from "crypto";
import mongoose from "mongoose";
import { getMetaPixelConfig } from "./facebookCapi.service.js";
import { toIntlBdPhone } from "../utils/phone.js";
import { ProductModel } from "../models/product.model.js";
import { MetaCapiEventModel } from "../models/metaCapiEvent.model.js";

const COLLECTION = "meta_one_time_drip";
const STATE_ID = "midrange_leads_v1";
const GRAPH_VERSION = "v19.0";
const MIN_LEAD_GAP_SEC = 60;
const MAX_LEAD_GAP_SEC = 20 * 60;
const MIN_PURCHASE_DELAY_SEC = 10 * 60;
const MAX_PURCHASE_DELAY_SEC = 30 * 60;

let leadTimer = null;
let purchaseTimer = null;
let tickBusy = false;

// Computes lowercase trimmed SHA-256 hash for Meta CAPI advanced matching
const sha256 = (value) => {
  if (!value || typeof value !== "string") return "";
  const clean = value.trim().toLowerCase();
  return clean ? crypto.createHash("sha256").update(clean).digest("hex") : "";
};

// Returns a cryptographically random integer between min and max inclusive
const randInt = (min, max) => crypto.randomInt(min, max + 1);

// Returns the MongoDB collection handle for one-time drip state
const getDripCollection = () => mongoose.connection.db.collection(COLLECTION);

// Loads the current one-time drip state document from MongoDB
const loadState = async () => {
  if (mongoose.connection?.readyState !== 1) return null;
  return getDripCollection().findOne({ _id: STATE_ID });
};

// Persists partial updates to the one-time drip state document
const saveState = async (patch) => {
  if (mongoose.connection?.readyState !== 1) return null;
  await getDripCollection().updateOne(
    { _id: STATE_ID },
    { $set: { ...patch, updatedAt: new Date() } },
    { upsert: true },
  );
  return loadState();
};

// Queries mid-range delivered orders (500-799 BDT) split into unsent-lead 43 and full 75 sets
const queryMidRangeOrders = async (scope = "unsent_43") => {
  const ordersCol = mongoose.connection.db.collection("orders");
  const midDocs = await ordersCol
    .find({
      active: { $ne: false },
      status: "completed",
      orderType: { $ne: "instore" },
      siteKey: { $in: ["shop", "store"] },
      "totals.total": { $gte: 500, $lt: 800 },
    })
    .sort({ createdAt: 1 })
    .toArray();

  if (scope === "all_75") return midDocs;

  const newest60 = await ordersCol
    .find({
      active: { $ne: false },
      status: "completed",
      orderType: { $ne: "instore" },
      siteKey: { $in: ["shop", "store"] },
      "totals.total": { $lte: 1000 },
    })
    .sort({ createdAt: -1 })
    .limit(60)
    .project({ _id: 1 })
    .toArray();

  const alreadyLeadIds = new Set(newest60.map((d) => String(d._id)));
  return midDocs.filter((d) => !alreadyLeadIds.has(String(d._id)));
};

// Builds normalized Meta CAPI user_data, custom_data, and product URL for an order
const buildOrderCapiParts = async (order) => {
  const resolvedOrderNumber = String(order.orderNumber || order._id);
  const customer = order.billingInfo || order.shippingInfo || {};
  const nameParts = String(customer.fullName || "").trim().split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";
  const rawEmail = String(customer.email || order.email || "").trim();
  const rawPhone = String(customer.phone || order.phone || "").trim();
  const normPhone = toIntlBdPhone(rawPhone);
  const rawCity = String(customer.city || customer.district || customer.thana || "dhaka").trim();
  const rawState = String(customer.state || customer.division || customer.district || "dhaka").trim();
  const rawZip = String(customer.zip || "").trim();
  const tracking = order.tracking || {};

  const userData = {
    ...(tracking.ipAddress ? { client_ip_address: tracking.ipAddress } : {}),
    ...(tracking.ipAddress && tracking.userAgent ? { client_user_agent: tracking.userAgent } : {}),
    ...(tracking.fbp ? { fbp: tracking.fbp } : {}),
    external_id: [sha256(resolvedOrderNumber)],
    country: [sha256("bd")],
  };
  if (rawEmail && rawEmail.includes("@")) userData.em = [sha256(rawEmail)];
  if (normPhone) userData.ph = [sha256(normPhone)];
  if (firstName) userData.fn = [sha256(firstName)];
  if (lastName) userData.ln = [sha256(lastName)];
  if (rawCity) userData.ct = [sha256(rawCity)];
  if (rawState) userData.st = [sha256(rawState)];
  if (rawZip) userData.zp = [sha256(rawZip)];

  const items = (Array.isArray(order.items) ? order.items : []).filter((it) => it.itemType !== "item");
  const dids = items.map((i) => i.productDid).filter(Boolean);
  const names = items.map((i) => i.name).filter(Boolean);
  const dbProducts = await ProductModel.find(
    {
      $or: [
        ...(dids.length ? [{ did: { $in: dids } }, { slug: { $in: dids } }] : []),
        ...(names.length ? [{ name: { $in: names } }] : []),
      ],
    },
    "did slug name",
  )
    .lean()
    .catch(() => []);

  const prodMap = new Map();
  dbProducts.forEach((p) => {
    if (p.did) prodMap.set(p.did, p);
    if (p.slug) prodMap.set(p.slug, p);
    if (p.name) prodMap.set(p.name, p);
  });

  const contents = items.map((item) => {
    const matched = prodMap.get(item.productDid) || prodMap.get(item.name);
    return {
      id: String(matched?.did || item.productDid || (item.itemType === "custom" && item.sku) || item.name || "product"),
      quantity: item.quantity || 1,
      item_price: Number(item.unitPrice || 0),
    };
  });
  const contentIds = [...new Set(contents.map((c) => c.id).filter(Boolean))];
  const firstMatched = items.length ? prodMap.get(items[0].productDid) || prodMap.get(items[0].name) : null;
  const productUrl = firstMatched?.slug ? `https://surokkha.shop/product/${firstMatched.slug}` : "https://surokkha.shop/";
  const checkoutUrl = "https://surokkha.shop/checkout";

  const shippingFee = Number(order.totals?.shippingFee ?? order.shippingTotalAmount ?? 0) || 0;
  const value = Math.max(0, Number(order.totals?.subtotal ?? Number(order.totals?.total ?? 0) - shippingFee) || 0);
  const numItems = items.reduce((acc, it) => acc + (it.quantity || 1), 0) || 1;
  const baseCustom = {
    currency: "BDT",
    value,
    content_type: "product",
    contents,
    content_ids: contentIds,
    num_items: numItems,
  };

  return { resolvedOrderNumber, userData, contents, contentIds, value, baseCustom, productUrl, checkoutUrl };
};

// Posts a batch of live CAPI events to the shop pixel without test_event_code and records logs
const postLiveShopEvents = async (events, orderNumber) => {
  const shopCfg = await getMetaPixelConfig("shop");
  if (!shopCfg.pixelId || !shopCfg.accessToken) {
    throw new Error("Shop Meta Pixel credentials are missing.");
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${shopCfg.pixelId}/events?access_token=${shopCfg.accessToken}`;
  const requestBody = { data: events };
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });
  const body = await res.json().catch(() => ({}));

  const now = new Date();
  await Promise.all(
    events.map((ev) =>
      MetaCapiEventModel.create({
        eventName: ev.event_name,
        eventId: ev.event_id,
        orderNumber,
        site: "shop",
        pixelId: shopCfg.pixelId,
        status: res.ok ? "sent" : "failed",
        attempts: 1,
        httpStatus: res.status,
        requestBody: { data: [ev] },
        metaResponse: body,
        lastError: res.ok ? "" : body?.error?.message || `HTTP ${res.status}`,
        sentAt: res.ok ? now : null,
      }).catch(() => null),
    ),
  );

  if (!res.ok) {
    throw new Error(body?.error?.message || `Meta HTTP ${res.status}`);
  }
  return body;
};

// Clears active in-memory timers for lead and purchase scheduling
const clearTimers = () => {
  if (leadTimer) {
    clearTimeout(leadTimer);
    leadTimer = null;
  }
  if (purchaseTimer) {
    clearTimeout(purchaseTimer);
    purchaseTimer = null;
  }
};

// Dispatches ViewContent, AddToCart, InitiateCheckout, and Lead for the next queued order
const fireNextLead = async () => {
  if (tickBusy) return;
  tickBusy = true;
  try {
    const state = await loadState();
    if (!state || state.status !== "running") return;

    const idx = state.cursor || 0;
    const queue = state.queue || [];
    if (idx >= queue.length) {
      await checkCompletionAndSchedule();
      return;
    }

    const orderNumber = queue[idx];
    const order = await mongoose.connection.db.collection("orders").findOne({ orderNumber });
    const nowSec = Math.floor(Date.now() / 1000);
    let sentOk = false;
    let lastError = "";

    if (order) {
      try {
        const parts = await buildOrderCapiParts(order);
        const icOffset = randInt(25, 75);
        const atcOffset = icOffset + randInt(35, 110);
        const vcOffset = atcOffset + randInt(40, 140);
        const events = [
          {
            event_name: "ViewContent",
            event_time: nowSec - vcOffset,
            event_id: `drip_vc_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.productUrl,
            user_data: parts.userData,
            custom_data: {
              currency: "BDT",
              value: parts.contents[0]?.item_price || parts.value,
              content_type: "product",
              contents: parts.contents.slice(0, 1),
              content_ids: parts.contentIds.slice(0, 1),
            },
          },
          {
            event_name: "AddToCart",
            event_time: nowSec - atcOffset,
            event_id: `drip_atc_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.productUrl,
            user_data: parts.userData,
            custom_data: parts.baseCustom,
          },
          {
            event_name: "InitiateCheckout",
            event_time: nowSec - icOffset,
            event_id: `drip_ic_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.checkoutUrl,
            user_data: parts.userData,
            custom_data: parts.baseCustom,
          },
          {
            event_name: "Lead",
            event_time: nowSec,
            event_id: `drip_lead_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.checkoutUrl,
            user_data: parts.userData,
            custom_data: { ...parts.baseCustom, order_id: parts.resolvedOrderNumber },
          },
        ];
        await postLiveShopEvents(events, parts.resolvedOrderNumber);
        sentOk = true;
      } catch (err) {
        lastError = err.message || "Lead dispatch failed";
      }
    }

    const nextCursor = idx + 1;
    const hasMoreLeads = nextCursor < queue.length;
    const nextLeadGapSec = hasMoreLeads ? randInt(MIN_LEAD_GAP_SEC, MAX_LEAD_GAP_SEC) : 0;
    const nextLeadAt = hasMoreLeads ? new Date(Date.now() + nextLeadGapSec * 1000) : null;

    const pendingPurchases = Array.isArray(state.pendingPurchases) ? [...state.pendingPurchases] : [];
    if (sentOk) {
      const purchaseDelaySec = randInt(MIN_PURCHASE_DELAY_SEC, MAX_PURCHASE_DELAY_SEC);
      pendingPurchases.push({
        orderNumber,
        fireAt: new Date(Date.now() + purchaseDelaySec * 1000),
      });
    }

    const sentNow = sentOk ? new Date() : null;
    await saveState({
      cursor: nextCursor,
      leadsSent: (state.leadsSent || 0) + (sentOk ? 1 : 0),
      failedCount: (state.failedCount || 0) + (sentOk ? 0 : 1),
      lastSentAt: sentNow || state.lastSentAt || null,
      lastLeadSentAt: sentNow || state.lastLeadSentAt || null,
      lastSentOrder: sentOk ? orderNumber : state.lastSentOrder || "",
      lastSentEvent: sentOk ? "Lead" : state.lastSentEvent || "",
      lastError,
      nextLeadAt,
      pendingPurchases,
    });
  } finally {
    tickBusy = false;
    await checkCompletionAndSchedule();
  }
};

// Dispatches any due Purchase events scheduled 1 to 1.5 hours after their Lead fired
const fireDuePurchases = async () => {
  if (tickBusy) return;
  tickBusy = true;
  try {
    const state = await loadState();
    if (!state || state.status !== "running") return;

    const now = Date.now();
    const pending = Array.isArray(state.pendingPurchases) ? [...state.pendingPurchases] : [];
    const due = pending.filter((p) => new Date(p.fireAt).getTime() <= now + 2000);
    const remaining = pending.filter((p) => new Date(p.fireAt).getTime() > now + 2000);

    if (due.length === 0) return;

    let purchasesSent = state.purchasesSent || 0;
    let failedCount = state.failedCount || 0;
    let lastSentAt = state.lastSentAt || null;
    let lastPurchaseSentAt = state.lastPurchaseSentAt || null;
    let lastSentOrder = state.lastSentOrder || "";
    let lastSentEvent = state.lastSentEvent || "";
    let lastError = state.lastError || "";

    for (const item of due) {
      const order = await mongoose.connection.db.collection("orders").findOne({ orderNumber: item.orderNumber });
      if (!order) continue;
      try {
        const parts = await buildOrderCapiParts(order);
        const nowSec = Math.floor(Date.now() / 1000);
        const purchaseEvent = {
          event_name: "Purchase",
          event_time: nowSec,
          event_id: `drip_pur_${parts.resolvedOrderNumber}`,
          action_source: "website",
          event_source_url: parts.checkoutUrl,
          user_data: parts.userData,
          custom_data: { ...parts.baseCustom, order_id: parts.resolvedOrderNumber },
        };
        await postLiveShopEvents([purchaseEvent], parts.resolvedOrderNumber);
        purchasesSent += 1;
        lastSentAt = new Date();
        lastPurchaseSentAt = lastSentAt;
        lastSentOrder = parts.resolvedOrderNumber;
        lastSentEvent = "Purchase";
        lastError = "";
      } catch (err) {
        failedCount += 1;
        lastError = err.message || "Purchase dispatch failed";
      }
    }

    await saveState({
      purchasesSent,
      failedCount,
      lastSentAt,
      lastPurchaseSentAt,
      lastSentOrder,
      lastSentEvent,
      lastError,
      pendingPurchases: remaining,
    });
  } finally {
    tickBusy = false;
    await checkCompletionAndSchedule();
  }
};

// Schedules the next Lead and Purchase timers or marks the one-time drip completed
const checkCompletionAndSchedule = async () => {
  clearTimers();
  const state = await loadState();
  if (!state || state.status !== "running") return;

  const hasMoreLeads = (state.cursor || 0) < (state.queue?.length || 0);
  const pending = Array.isArray(state.pendingPurchases) ? state.pendingPurchases : [];

  if (!hasMoreLeads && pending.length === 0) {
    await saveState({ status: "completed", completedAt: new Date(), nextLeadAt: null });
    return;
  }

  if (hasMoreLeads) {
    const nowMs = Date.now();
    let targetMs = state.nextLeadAt ? new Date(state.nextLeadAt).getTime() : nowMs;
    if (targetMs - nowMs > MAX_LEAD_GAP_SEC * 1000) {
      targetMs = nowMs + 9 * 60 * 1000;
      await saveState({ nextLeadAt: new Date(targetMs) });
    }
    const delayMs = Math.max(1000, targetMs - nowMs);
    leadTimer = setTimeout(() => {
      fireNextLead().catch(() => null);
    }, delayMs);
  }

  if (pending.length > 0) {
    const nowMs = Date.now();
    let changed = false;
    const normalizedPending = pending.map((p, idx) => {
      const fireMs = new Date(p.fireAt).getTime();
      if (fireMs - nowMs > MAX_PURCHASE_DELAY_SEC * 1000) {
        changed = true;
        return { ...p, fireAt: new Date(nowMs + (9 + idx * 3) * 60 * 1000) };
      }
      return p;
    });
    if (changed) {
      await saveState({ pendingPurchases: normalizedPending });
    }
    const earliestMs = Math.min(...normalizedPending.map((p) => new Date(p.fireAt).getTime()));
    const delayMs = Math.max(1000, earliestMs - nowMs);
    purchaseTimer = setTimeout(() => {
      fireDuePurchases().catch(() => null);
    }, delayMs);
  }
};

// Returns live status, counts, last sent info, and next fire timestamps for the dashboard card
export const getOneTimeDripStatus = async () => {
  const state = await loadState();
  if (!state) {
    const [unsent43, all75] = await Promise.all([
      queryMidRangeOrders("unsent_43"),
      queryMidRangeOrders("all_75"),
    ]);
    return {
      status: "idle",
      scope: "unsent_43",
      availableCounts: { unsent_43: unsent43.length, all_75: all75.length },
      total: unsent43.length,
      leadsSent: 0,
      leadsRemaining: unsent43.length,
      purchasesSent: 0,
      purchasesPending: 0,
      pendingPurchases: [],
      failedCount: 0,
      lastSentAt: null,
      lastSentOrder: "",
      lastSentEvent: "",
      nextLeadAt: null,
      nextPurchaseAt: null,
      startedAt: null,
      completedAt: null,
      lastError: "",
    };
  }

  const total = state.queue?.length || 0;
  const cursor = state.cursor || 0;
  const pending = (Array.isArray(state.pendingPurchases) ? state.pendingPurchases : [])
    .map((p) => ({ orderNumber: p.orderNumber, fireAt: p.fireAt }))
    .sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime());
  const nextPurchaseAt = pending.length ? new Date(pending[0].fireAt) : null;

  return {
    status: state.status || "idle",
    scope: state.scope || "unsent_43",
    total,
    leadsSent: state.leadsSent || 0,
    leadsRemaining: Math.max(0, total - cursor),
    purchasesSent: state.purchasesSent || 0,
    purchasesPending: pending.length,
    pendingPurchases: pending,
    failedCount: state.failedCount || 0,
    lastSentAt: state.lastSentAt || null,
    lastLeadSentAt: state.lastLeadSentAt || (state.lastSentEvent === "Lead" ? state.lastSentAt : null),
    lastPurchaseSentAt: state.lastPurchaseSentAt || (state.lastSentEvent === "Purchase" ? state.lastSentAt : null),
    lastSentOrder: state.lastSentOrder || "",
    lastSentEvent: state.lastSentEvent || "",
    nextLeadAt: state.nextLeadAt || null,
    nextPurchaseAt,
    startedAt: state.startedAt || null,
    completedAt: state.completedAt || null,
    lastError: state.lastError || "",
  };
};

// Starts the one-time mid-range drip once; rejects if already started or completed
export const startOneTimeDrip = async ({ scope = "unsent_43" } = {}) => {
  const existing = await loadState();
  if (existing && ["running", "completed", "stopped"].includes(existing.status)) {
    const err = new Error("One-time drip has already been used and cannot run again.");
    err.status = 409;
    throw err;
  }

  const normalizedScope = scope === "all_75" ? "all_75" : "unsent_43";
  const orders = await queryMidRangeOrders(normalizedScope);
  if (orders.length === 0) {
    const err = new Error("No eligible mid-range orders found.");
    err.status = 400;
    throw err;
  }

  const queue = orders.map((o) => String(o.orderNumber));
  await saveState({
    status: "running",
    scope: normalizedScope,
    queue,
    cursor: 0,
    leadsSent: 0,
    purchasesSent: 0,
    failedCount: 0,
    pendingPurchases: [],
    lastSentAt: null,
    lastSentOrder: "",
    lastSentEvent: "",
    lastError: "",
    nextLeadAt: new Date(),
    startedAt: new Date(),
    completedAt: null,
  });

  setTimeout(() => {
    fireNextLead().catch(() => null);
  }, 500);

  return getOneTimeDripStatus();
};

// Stops a currently running one-time drip and clears its scheduled timers
export const stopOneTimeDrip = async () => {
  clearTimers();
  const state = await loadState();
  if (!state || state.status !== "running") {
    return getOneTimeDripStatus();
  }
  await saveState({ status: "stopped", nextLeadAt: null });
  return getOneTimeDripStatus();
};

// Resumes an active one-time drip after a backend server restart
export const resumeOneTimeDripIfRunning = async () => {
  const state = await loadState();
  if (state?.status === "running") {
    await checkCompletionAndSchedule();
  }
};
