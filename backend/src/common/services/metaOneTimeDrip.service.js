import crypto from "crypto";
import mongoose from "mongoose";
import { getMetaPixelConfig } from "./facebookCapi.service.js";
import { toIntlBdPhone } from "../utils/phone.js";
import { ProductModel } from "../models/product.model.js";
import { MetaCapiEventModel } from "../models/metaCapiEvent.model.js";

const COLLECTION = "meta_one_time_drip";
const GRAPH_VERSION = "v19.0";
const MAX_ALLOWED_GAP_MIN = 1440;
const STORE_CATALOG_FEED_URL =
  "https://api.plexivia.online/api/v1/products/feed/meta-catalog-store.csv?collection=plexi_products&domain=plexivia.online";
const STORE_MIN_PRODUCT_PRICE = 500;

const TARGETS = {
  shop: {
    key: "shop",
    stateId: "midrange_leads_v1",
    site: "shop",
    baseUrl: "https://surokkha.shop",
    eventPrefix: "drip",
    defaultScope: "unsent_43",
  },
  store: {
    key: "store",
    stateId: "plexivia_mixed_v1",
    site: "store",
    domain: "plexivia.online",
    baseUrl: "https://plexivia.online",
    eventPrefix: "pxdrip",
    defaultScope: "mixed_gte500",
  },
};

const DEFAULT_SETTINGS = {
  minLeadGapMin: 30,
  maxLeadGapMin: 120,
  minPurchaseDelayMin: 40,
  maxPurchaseDelayMin: 150,
};

const runtimeMap = new Map();

// Normalizes a target string into either shop or store configuration
const resolveTarget = (raw) => (String(raw || "").toLowerCase() === "store" ? TARGETS.store : TARGETS.shop);

// Returns the mutable per-target timer and lock handle
const getRuntime = (targetKey) => {
  if (!runtimeMap.has(targetKey)) {
    runtimeMap.set(targetKey, { leadTimer: null, purchaseTimer: null, tickBusy: false });
  }
  return runtimeMap.get(targetKey);
};

// Resolves effective drip timing settings in minutes with defaults
const resolveSettings = (state) => {
  const src = state?.settings || {};
  const minLeadGapMin = Number.isFinite(Number(src.minLeadGapMin)) && Number(src.minLeadGapMin) >= 1
    ? Math.round(Number(src.minLeadGapMin))
    : DEFAULT_SETTINGS.minLeadGapMin;
  const maxLeadGapMin = Number.isFinite(Number(src.maxLeadGapMin)) && Number(src.maxLeadGapMin) >= minLeadGapMin
    ? Math.round(Number(src.maxLeadGapMin))
    : Math.max(minLeadGapMin, DEFAULT_SETTINGS.maxLeadGapMin);
  const minPurchaseDelayMin = Number.isFinite(Number(src.minPurchaseDelayMin)) && Number(src.minPurchaseDelayMin) >= 1
    ? Math.round(Number(src.minPurchaseDelayMin))
    : DEFAULT_SETTINGS.minPurchaseDelayMin;
  const maxPurchaseDelayMin = Number.isFinite(Number(src.maxPurchaseDelayMin)) && Number(src.maxPurchaseDelayMin) >= minPurchaseDelayMin
    ? Math.round(Number(src.maxPurchaseDelayMin))
    : Math.max(minPurchaseDelayMin, DEFAULT_SETTINGS.maxPurchaseDelayMin);
  return { minLeadGapMin, maxLeadGapMin, minPurchaseDelayMin, maxPurchaseDelayMin };
};

// Validates and normalizes user-submitted drip gap settings in minutes
const validateSettingsInput = (input = {}, fallback = DEFAULT_SETTINGS) => {
  const parseField = (key, label) => {
    const raw = input[key] !== undefined && input[key] !== "" && input[key] !== null ? input[key] : fallback[key];
    const num = Number(raw);
    if (!Number.isFinite(num) || num < 1 || num > MAX_ALLOWED_GAP_MIN) {
      const err = new Error(`${label} must be between 1 and ${MAX_ALLOWED_GAP_MIN} minutes.`);
      err.status = 400;
      throw err;
    }
    return Math.round(num);
  };

  const minLeadGapMin = parseField("minLeadGapMin", "Lead min gap");
  const maxLeadGapMin = parseField("maxLeadGapMin", "Lead max gap");
  const minPurchaseDelayMin = parseField("minPurchaseDelayMin", "Purchase min gap");
  const maxPurchaseDelayMin = parseField("maxPurchaseDelayMin", "Purchase max gap");

  if (maxLeadGapMin < minLeadGapMin) {
    const err = new Error("Lead max gap must be greater than or equal to Lead min gap.");
    err.status = 400;
    throw err;
  }
  if (maxPurchaseDelayMin < minPurchaseDelayMin) {
    const err = new Error("Purchase max gap must be greater than or equal to Purchase min gap.");
    err.status = 400;
    throw err;
  }

  return { minLeadGapMin, maxLeadGapMin, minPurchaseDelayMin, maxPurchaseDelayMin };
};

// Normalizes an optional array of selected catalog product DIDs
const sanitizeProductDids = (raw) => {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((v) => String(v || "").trim()).filter(Boolean))];
};

// Computes lowercase trimmed SHA-256 hash for Meta CAPI advanced matching
const sha256 = (value) => {
  if (!value || typeof value !== "string") return "";
  const clean = value.trim().toLowerCase();
  return clean ? crypto.createHash("sha256").update(clean).digest("hex") : "";
};

// Returns a cryptographically random integer between min and max inclusive
const randInt = (min, max) => crypto.randomInt(min, max + 1);

// Shuffles an array copy using cryptographically random Fisher-Yates swaps
const shuffleArray = (list) => {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = crypto.randomInt(0, i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
};

// Returns the MongoDB collection handle for one-time drip state
const getDripCollection = () => mongoose.connection.db.collection(COLLECTION);

// Loads the current one-time drip state document for a target from MongoDB
const loadState = async (targetKey = "shop") => {
  if (mongoose.connection?.readyState !== 1) return null;
  const target = resolveTarget(targetKey);
  return getDripCollection().findOne({ _id: target.stateId });
};

// Persists partial updates to the target one-time drip state document
const saveState = async (targetKey, patch) => {
  if (mongoose.connection?.readyState !== 1) return null;
  const target = resolveTarget(targetKey);
  await getDripCollection().updateOne(
    { _id: target.stateId },
    { $set: { ...patch, target: target.key, updatedAt: new Date() } },
    { upsert: true },
  );
  return loadState(target.key);
};

// Parses a single RFC-4180 CSV line supporting quoted commas and escaped quotes
const parseCsvLine = (line) => {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      out.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
};

// Loads 500+ BDT in-stock catalog products from PlexiviaStore's live Meta Catalog CSV feed with DB fallback
const loadStoreCatalogProducts = async () => {
  try {
    const res = await fetch(STORE_CATALOG_FEED_URL);
    if (res.ok) {
      const text = await res.text();
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      if (lines.length > 1) {
        const headers = parseCsvLine(lines[0]);
        const items = lines.slice(1).map((line) => {
          const cols = parseCsvLine(line);
          const row = {};
          headers.forEach((h, idx) => {
            row[h] = cols[idx] || "";
          });
          const price = parseFloat(String(row.sale_price || row.price || "0").replace(/[^\d.]/g, "")) || 0;
          const link = String(row.link || "").trim();
          const slugMatch = link.match(/\/product\/([^/?#]+)/i);
          return {
            did: String(row.id || "").trim(),
            slug: slugMatch ? slugMatch[1] : "",
            name: String(row.title || "").trim(),
            sku: "",
            price,
            link: link || `${TARGETS.store.baseUrl}/`,
            availability: String(row.availability || "").toLowerCase(),
          };
        }).filter((p) => p.did && p.price >= STORE_MIN_PRODUCT_PRICE && p.availability !== "out of stock");
        if (items.length) return items;
      }
    }
  } catch {
  }

  if (mongoose.connection?.readyState !== 1) return [];
  const db = mongoose.connection.db;
  const sf = await db.collection("storefronts").findOne(
    { domain: TARGETS.store.domain },
    { projection: { catalogCollection: 1 } },
  ).catch(() => null);
  const colName = sf?.catalogCollection || "plexi_products";
  const docs = await db.collection(colName)
    .find({ active: { $ne: false } })
    .project({ did: 1, slug: 1, name: 1, price: 1, offerPrice: 1, sku: 1 })
    .sort({ name: 1 })
    .toArray()
    .catch(() => []);
  return docs
    .map((d) => {
      const price = Number(d.offerPrice || d.price || 0);
      const slug = String(d.slug || "");
      return {
        did: String(d.did || ""),
        slug,
        name: String(d.name || ""),
        sku: String(d.sku || ""),
        price,
        link: slug ? `${TARGETS.store.baseUrl}/product/${slug}` : `${TARGETS.store.baseUrl}/`,
      };
    })
    .filter((d) => d.did && d.price >= STORE_MIN_PRODUCT_PRICE);
};

// Queries mid-range delivered orders (500-799 BDT) for the shop drip
const queryShopOrders = async (scope = "unsent_43") => {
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

// Queries delivered non-low-value orders for the PlexiviaStore mixed drip
const queryStoreOrders = async (scope = "mixed_gte500") => {
  const ordersCol = mongoose.connection.db.collection("orders");
  const totalFilter = scope === "high_gt1000"
    ? { $gt: 1000 }
    : scope === "high_gte800"
      ? { $gte: 800 }
      : { $gte: 500 };

  return ordersCol
    .find({
      active: { $ne: false },
      status: "completed",
      orderType: { $ne: "instore" },
      siteKey: { $in: ["shop", "store"] },
      "totals.total": totalFilter,
    })
    .sort({ createdAt: 1 })
    .toArray();
};

// Picks the closest-priced catalog product from a pool for deterministic catalog matching
const pickMappedCatalogProduct = (pool, orderValue, orderNumber) => {
  if (!pool.length) return null;
  const priced = pool.filter((p) => p.price > 0);
  const candidates = priced.length ? priced : pool;
  const sorted = [...candidates].sort((a, b) => Math.abs(a.price - orderValue) - Math.abs(b.price - orderValue));
  const topSlice = sorted.slice(0, Math.min(3, sorted.length));
  const hashNum = parseInt(sha256(orderNumber).slice(0, 8), 16) || 0;
  return topSlice[hashNum % topSlice.length];
};

// Builds normalized Meta CAPI user_data, custom_data, and product URL for an order and target
const buildOrderCapiParts = async (order, targetKey = "shop", selectedProductDids = []) => {
  const target = resolveTarget(targetKey);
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
  const shippingFee = Number(order.totals?.shippingFee ?? order.shippingTotalAmount ?? 0) || 0;
  const value = Math.max(0, Number(order.totals?.subtotal ?? Number(order.totals?.total ?? 0) - shippingFee) || 0);
  const checkoutUrl = `${target.baseUrl}/checkout`;

  if (target.key === "store") {
    const catalog = await loadStoreCatalogProducts();
    const selectedSet = new Set(sanitizeProductDids(selectedProductDids));
    const selectedPool = selectedSet.size ? catalog.filter((p) => selectedSet.has(p.did)) : [];
    const activePool = selectedPool.length ? selectedPool : catalog;

    const catByDid = new Map();
    const catByName = new Map();
    activePool.forEach((p) => {
      catByDid.set(p.did, p);
      if (p.slug) catByDid.set(p.slug, p);
      if (p.name) catByName.set(p.name.toLowerCase(), p);
    });

    const mappedProduct = (() => {
      if (!selectedPool.length && items.length) {
        const direct = catByDid.get(items[0].productDid) || catByName.get(String(items[0].name || "").toLowerCase());
        if (direct) return direct;
      }
      return pickMappedCatalogProduct(activePool, value, resolvedOrderNumber);
    })();

    const qty = mappedProduct && mappedProduct.price > 0
      ? Math.max(1, Math.min(5, Math.round(value / mappedProduct.price)))
      : Math.max(1, items.reduce((acc, it) => acc + (it.quantity || 1), 0));
    const unitPrice = mappedProduct?.price > 0 ? mappedProduct.price : value;
    const contents = mappedProduct
      ? [{ id: mappedProduct.did, quantity: qty, item_price: unitPrice }]
      : [{ id: "product", quantity: 1, item_price: value }];
    const contentIds = contents.map((c) => c.id);
    const productUrl = mappedProduct?.link
      || (mappedProduct?.slug ? `${target.baseUrl}/product/${mappedProduct.slug}` : `${target.baseUrl}/`);
    const baseCustom = {
      currency: "BDT",
      value: value || unitPrice * qty,
      content_type: "product",
      contents,
      content_ids: contentIds,
      num_items: qty,
    };
    return { resolvedOrderNumber, userData, contents, contentIds, value: baseCustom.value, baseCustom, productUrl, checkoutUrl };
  }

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
  const productUrl = firstMatched?.slug ? `${target.baseUrl}/product/${firstMatched.slug}` : `${target.baseUrl}/`;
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

// Resolves live Meta Pixel ID and Access Token for the given drip target
const resolveTargetPixel = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  if (target.key === "store") {
    return getMetaPixelConfig({ headers: { origin: target.baseUrl }, siteKey: "store", clientDomain: target.domain });
  }
  return getMetaPixelConfig("shop");
};

// Posts a batch of live CAPI events to the target pixel without test_event_code and records logs
const postLiveTargetEvents = async (targetKey, events, orderNumber) => {
  const target = resolveTarget(targetKey);
  const pixelCfg = await resolveTargetPixel(target.key);
  if (!pixelCfg?.pixelId || !pixelCfg?.accessToken) {
    throw new Error(`${target.key === "store" ? "PlexiviaStore" : "Shop"} Meta Pixel credentials are missing.`);
  }

  const endpoint = `https://graph.facebook.com/${GRAPH_VERSION}/${pixelCfg.pixelId}/events?access_token=${pixelCfg.accessToken}`;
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
        site: target.site,
        pixelId: pixelCfg.pixelId,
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

// Clears active in-memory timers for a specific drip target
const clearTimers = (targetKey = "shop") => {
  const rt = getRuntime(resolveTarget(targetKey).key);
  if (rt.leadTimer) {
    clearTimeout(rt.leadTimer);
    rt.leadTimer = null;
  }
  if (rt.purchaseTimer) {
    clearTimeout(rt.purchaseTimer);
    rt.purchaseTimer = null;
  }
};

// Dispatches ViewContent, AddToCart, InitiateCheckout, and Lead for the next queued order
const fireNextLead = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  if (rt.tickBusy) return;
  rt.tickBusy = true;
  try {
    const state = await loadState(target.key);
    if (!state || state.status !== "running") return;

    const idx = state.cursor || 0;
    const queue = state.queue || [];
    if (idx >= queue.length) {
      await checkCompletionAndSchedule(target.key);
      return;
    }

    const orderNumber = queue[idx];
    const order = await mongoose.connection.db.collection("orders").findOne({ orderNumber });
    const nowSec = Math.floor(Date.now() / 1000);
    let sentOk = false;
    let lastError = "";

    if (order) {
      try {
        const parts = await buildOrderCapiParts(order, target.key, state.selectedProductDids);
        const icOffset = randInt(25, 75);
        const atcOffset = icOffset + randInt(35, 110);
        const vcOffset = atcOffset + randInt(40, 140);
        const pfx = target.eventPrefix;
        const events = [
          {
            event_name: "ViewContent",
            event_time: nowSec - vcOffset,
            event_id: `${pfx}_vc_${parts.resolvedOrderNumber}`,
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
            event_id: `${pfx}_atc_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.productUrl,
            user_data: parts.userData,
            custom_data: parts.baseCustom,
          },
          {
            event_name: "InitiateCheckout",
            event_time: nowSec - icOffset,
            event_id: `${pfx}_ic_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.checkoutUrl,
            user_data: parts.userData,
            custom_data: parts.baseCustom,
          },
          {
            event_name: "Lead",
            event_time: nowSec,
            event_id: `${pfx}_lead_${parts.resolvedOrderNumber}`,
            action_source: "website",
            event_source_url: parts.checkoutUrl,
            user_data: parts.userData,
            custom_data: { ...parts.baseCustom, order_id: parts.resolvedOrderNumber },
          },
        ];
        await postLiveTargetEvents(target.key, events, parts.resolvedOrderNumber);
        sentOk = true;
      } catch (err) {
        lastError = err.message || "Lead dispatch failed";
      }
    }

    const cfg = resolveSettings(state);
    const nextCursor = idx + 1;
    const hasMoreLeads = nextCursor < queue.length;
    const nextLeadGapSec = hasMoreLeads ? randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) : 0;
    const nextLeadAt = hasMoreLeads ? new Date(Date.now() + nextLeadGapSec * 1000) : null;

    const pendingPurchases = Array.isArray(state.pendingPurchases) ? [...state.pendingPurchases] : [];
    if (sentOk) {
      const purchaseDelaySec = randInt(cfg.minPurchaseDelayMin * 60, cfg.maxPurchaseDelayMin * 60);
      pendingPurchases.push({
        orderNumber,
        fireAt: new Date(Date.now() + purchaseDelaySec * 1000),
      });
    }

    const sentNow = sentOk ? new Date() : null;
    await saveState(target.key, {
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
    rt.tickBusy = false;
    await checkCompletionAndSchedule(target.key);
  }
};

// Dispatches any due Purchase events whose scheduled delay after Lead has elapsed
const fireDuePurchases = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  if (rt.tickBusy) return;
  rt.tickBusy = true;
  try {
    const state = await loadState(target.key);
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
        const parts = await buildOrderCapiParts(order, target.key, state.selectedProductDids);
        const nowSec = Math.floor(Date.now() / 1000);
        const purchaseEvent = {
          event_name: "Purchase",
          event_time: nowSec,
          event_id: `${target.eventPrefix}_pur_${parts.resolvedOrderNumber}`,
          action_source: "website",
          event_source_url: parts.checkoutUrl,
          user_data: parts.userData,
          custom_data: { ...parts.baseCustom, order_id: parts.resolvedOrderNumber },
        };
        await postLiveTargetEvents(target.key, [purchaseEvent], parts.resolvedOrderNumber);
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

    await saveState(target.key, {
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
    rt.tickBusy = false;
    await checkCompletionAndSchedule(target.key);
  }
};

// Schedules the next Lead and Purchase timers or marks the target drip completed
const checkCompletionAndSchedule = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  clearTimers(target.key);
  const state = await loadState(target.key);
  if (!state || state.status !== "running") return;

  const cfg = resolveSettings(state);
  const minLeadMs = cfg.minLeadGapMin * 60 * 1000;
  const maxLeadMs = cfg.maxLeadGapMin * 60 * 1000;
  const maxPurchaseMs = cfg.maxPurchaseDelayMin * 60 * 1000;
  const hasMoreLeads = (state.cursor || 0) < (state.queue?.length || 0);
  const pending = Array.isArray(state.pendingPurchases) ? state.pendingPurchases : [];

  if (!hasMoreLeads && pending.length === 0) {
    await saveState(target.key, { status: "completed", completedAt: new Date(), nextLeadAt: null });
    return;
  }

  if (hasMoreLeads) {
    const nowMs = Date.now();
    let targetMs = state.nextLeadAt ? new Date(state.nextLeadAt).getTime() : nowMs;
    const lastLeadMs = state.lastLeadSentAt ? new Date(state.lastLeadSentAt).getTime() : 0;
    if (targetMs - nowMs > maxLeadMs) {
      targetMs = nowMs + randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) * 1000;
      await saveState(target.key, { nextLeadAt: new Date(targetMs) });
    } else if (lastLeadMs > 0 && nowMs < lastLeadMs + minLeadMs && targetMs < lastLeadMs + minLeadMs) {
      targetMs = Math.max(nowMs + 5000, lastLeadMs + randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) * 1000);
      await saveState(target.key, { nextLeadAt: new Date(targetMs) });
    }
    const delayMs = Math.max(1000, targetMs - nowMs);
    rt.leadTimer = setTimeout(() => {
      fireNextLead(target.key).catch(() => null);
    }, delayMs);
  }

  if (pending.length > 0) {
    const nowMs = Date.now();
    let changed = false;
    const normalizedPending = pending.map((p) => {
      const fireMs = new Date(p.fireAt).getTime();
      if (fireMs - nowMs > maxPurchaseMs) {
        changed = true;
        return {
          ...p,
          fireAt: new Date(nowMs + randInt(cfg.minPurchaseDelayMin * 60, cfg.maxPurchaseDelayMin * 60) * 1000),
        };
      }
      return p;
    });
    if (changed) {
      await saveState(target.key, { pendingPurchases: normalizedPending });
    }
    const earliestMs = Math.min(...normalizedPending.map((p) => new Date(p.fireAt).getTime()));
    const delayMs = Math.max(1000, earliestMs - nowMs);
    rt.purchaseTimer = setTimeout(() => {
      fireDuePurchases(target.key).catch(() => null);
    }, delayMs);
  }
};

// Returns live status, counts, gap settings, catalog products, and next fire timestamps
export const getOneTimeDripStatus = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const [state, pixelCfg, catalogProducts] = await Promise.all([
    loadState(target.key),
    resolveTargetPixel(target.key).catch(() => ({ pixelId: "" })),
    target.key === "store" ? loadStoreCatalogProducts() : Promise.resolve([]),
  ]);
  const settings = resolveSettings(state);
  const selectedProductDids = sanitizeProductDids(state?.selectedProductDids);

  if (!state || state.status === "idle") {
    let availableCounts = {};
    let defaultTotal = 0;
    if (target.key === "store") {
      const [mixed500, high800, high1000] = await Promise.all([
        queryStoreOrders("mixed_gte500"),
        queryStoreOrders("high_gte800"),
        queryStoreOrders("high_gt1000"),
      ]);
      availableCounts = {
        mixed_gte500: mixed500.length,
        high_gte800: high800.length,
        high_gt1000: high1000.length,
      };
      defaultTotal = mixed500.length;
    } else {
      const [unsent43, all75] = await Promise.all([
        queryShopOrders("unsent_43"),
        queryShopOrders("all_75"),
      ]);
      availableCounts = { unsent_43: unsent43.length, all_75: all75.length };
      defaultTotal = unsent43.length;
    }

    return {
      target: target.key,
      pixelId: pixelCfg?.pixelId || "",
      baseUrl: target.baseUrl,
      status: "idle",
      scope: state?.scope || target.defaultScope,
      settings,
      selectedProductDids,
      catalogProducts,
      availableCounts,
      total: defaultTotal,
      leadsSent: 0,
      leadsRemaining: defaultTotal,
      purchasesSent: 0,
      purchasesPending: 0,
      pendingPurchases: [],
      failedCount: 0,
      lastSentAt: null,
      lastLeadSentAt: null,
      lastPurchaseSentAt: null,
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
    target: target.key,
    pixelId: pixelCfg?.pixelId || "",
    baseUrl: target.baseUrl,
    status: state.status || "idle",
    scope: state.scope || target.defaultScope,
    settings,
    selectedProductDids,
    catalogProducts,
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

// Updates lead/purchase gap minute ranges and optional selected catalog products for a target
export const updateOneTimeDripSettings = async (input = {}, targetKey = "shop") => {
  const target = resolveTarget(targetKey || input.target);
  const state = await loadState(target.key);
  const current = resolveSettings(state);
  const settings = validateSettingsInput(input, current);
  const patch = { settings };

  if (Array.isArray(input.selectedProductDids)) {
    patch.selectedProductDids = sanitizeProductDids(input.selectedProductDids);
  }
  if (!state) {
    patch.status = "idle";
  }

  if (state?.status === "running") {
    const hasMoreLeads = (state.cursor || 0) < (state.queue?.length || 0);
    if (hasMoreLeads) {
      const nowMs = Date.now();
      const baseMs = state.lastLeadSentAt ? new Date(state.lastLeadSentAt).getTime() : nowMs;
      const currentNextMs = state.nextLeadAt ? new Date(state.nextLeadAt).getTime() : 0;
      const minNextMs = baseMs + settings.minLeadGapMin * 60 * 1000;
      const maxNextMs = baseMs + settings.maxLeadGapMin * 60 * 1000;
      if (!currentNextMs || currentNextMs < minNextMs || currentNextMs > maxNextMs) {
        const nextDelaySec = randInt(settings.minLeadGapMin * 60, settings.maxLeadGapMin * 60);
        patch.nextLeadAt = new Date(Math.max(nowMs + 5000, baseMs + nextDelaySec * 1000));
      }
    }
  }

  await saveState(target.key, patch);
  if (state?.status === "running") {
    await checkCompletionAndSchedule(target.key);
  }
  return getOneTimeDripStatus(target.key);
};

// Starts the one-time drip or resumes a stopped drip for the chosen target
export const startOneTimeDrip = async ({
  target: rawTarget = "shop",
  scope,
  settings: rawSettings,
  selectedProductDids: rawSelectedDids,
} = {}) => {
  const target = resolveTarget(rawTarget);
  const existing = await loadState(target.key);
  const resolvedSettings = rawSettings
    ? validateSettingsInput(rawSettings, resolveSettings(existing))
    : resolveSettings(existing);
  const resolvedSelectedDids = Array.isArray(rawSelectedDids)
    ? sanitizeProductDids(rawSelectedDids)
    : sanitizeProductDids(existing?.selectedProductDids);

  if (existing && ["running", "completed"].includes(existing.status)) {
    const err = new Error("One-time drip has already been used and cannot run again.");
    err.status = 409;
    throw err;
  }

  if (existing?.status === "stopped") {
    const hasMoreLeads = (existing.cursor || 0) < (existing.queue?.length || 0);
    const pending = Array.isArray(existing.pendingPurchases) ? existing.pendingPurchases : [];
    if (!hasMoreLeads && pending.length === 0) {
      const err = new Error("One-time drip has no remaining leads or purchases to resume.");
      err.status = 409;
      throw err;
    }
    const nextLeadAt = hasMoreLeads
      ? new Date(Date.now() + randInt(resolvedSettings.minLeadGapMin * 60, resolvedSettings.maxLeadGapMin * 60) * 1000)
      : null;
    await saveState(target.key, {
      status: "running",
      settings: resolvedSettings,
      selectedProductDids: resolvedSelectedDids,
      nextLeadAt,
    });
    await checkCompletionAndSchedule(target.key);
    return getOneTimeDripStatus(target.key);
  }

  let normalizedScope = target.defaultScope;
  let orders = [];
  if (target.key === "store") {
    normalizedScope = ["mixed_gte500", "high_gte800", "high_gt1000"].includes(scope) ? scope : "mixed_gte500";
    orders = shuffleArray(await queryStoreOrders(normalizedScope));
  } else {
    normalizedScope = scope === "all_75" ? "all_75" : "unsent_43";
    orders = await queryShopOrders(normalizedScope);
  }

  if (orders.length === 0) {
    const err = new Error("No eligible orders found for this drip.");
    err.status = 400;
    throw err;
  }

  const queue = orders.map((o) => String(o.orderNumber));
  await saveState(target.key, {
    status: "running",
    scope: normalizedScope,
    settings: resolvedSettings,
    selectedProductDids: resolvedSelectedDids,
    queue,
    cursor: 0,
    leadsSent: 0,
    purchasesSent: 0,
    failedCount: 0,
    pendingPurchases: [],
    lastSentAt: null,
    lastLeadSentAt: null,
    lastPurchaseSentAt: null,
    lastSentOrder: "",
    lastSentEvent: "",
    lastError: "",
    nextLeadAt: new Date(),
    startedAt: new Date(),
    completedAt: null,
  });

  setTimeout(() => {
    fireNextLead(target.key).catch(() => null);
  }, 500);

  return getOneTimeDripStatus(target.key);
};

// Stops a currently running one-time drip and clears its scheduled timers
export const stopOneTimeDrip = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  clearTimers(target.key);
  const state = await loadState(target.key);
  if (!state || state.status !== "running") {
    return getOneTimeDripStatus(target.key);
  }
  await saveState(target.key, { status: "stopped", nextLeadAt: null });
  return getOneTimeDripStatus(target.key);
};

// Resumes all active one-time drips (shop and store) after a backend server restart
export const resumeOneTimeDripIfRunning = async () => {
  for (const targetKey of Object.keys(TARGETS)) {
    const state = await loadState(targetKey);
    if (state?.status === "running") {
      await checkCompletionAndSchedule(targetKey);
    }
  }
};
