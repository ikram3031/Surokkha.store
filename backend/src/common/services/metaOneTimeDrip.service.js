import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";
import mongoose from "mongoose";
import { getMetaPixelConfig } from "./facebookCapi.service.js";
import { toIntlBdPhone } from "../utils/phone.js";
import { ProductModel } from "../models/product.model.js";
import { MetaCapiEventModel } from "../models/metaCapiEvent.model.js";
import { StorefrontModel } from "../models/storefront.model.js";
import { config } from "../config/index.js";
import {
  loadStoreCatalogProducts,
  buildComboCart,
  loadOrganicVisitorPool,
  pickOrganicLandingUrl,
} from "./metaDripCatalog.helper.js";

const COLLECTION = "meta_one_time_drip";
const GRAPH_VERSION = "v19.0";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SHOP_DRIP_JSON_PATH = path.resolve(__dirname, "../data/surokkhashop_drip_ssh26001.json");
let cachedShopDripOrders = null;

const TARGETS = {
  shop: {
    key: "shop",
    stateId: "all_domains_gte750_v1",
    site: "shop",
    baseUrl: "https://surokkha.shop",
    eventPrefix: "drip",
    defaultScope: "all_completed_gte750_ratio",
  },
  store: {
    key: "store",
    stateId: "plexivia_mixed_v1",
    site: "PLX",
    domain: "plexivia.online",
    baseUrl: "https://plexivia.online",
    eventPrefix: "pxdrip",
    defaultScope: "mixed_gte500",
  },
  sst: {
    key: "sst",
    stateId: "surokkha_store_gte700_v1",
    site: "sst",
    domain: "surokkhastore.shop",
    baseUrl: "https://surokkhastore.shop",
    eventPrefix: "sstdrip",
    defaultScope: "completed_gte700_non_sst",
  },
};

const DEFAULT_SETTINGS = {
  minOrganicGapSec: 45,
  maxOrganicGapSec: 180,
  minPvToVcSec: 60,
  maxPvToVcSec: 90,
  minVcToAtcSec: 30,
  maxVcToAtcSec: 90,
  minAtcToIcSec: 30,
  maxAtcToIcSec: 90,
  minIcToLeadSec: 20,
  maxIcToLeadSec: 60,
  minLeadGapMin: 30,
  maxLeadGapMin: 120,
  minPurchaseDelayMin: 40,
  maxPurchaseDelayMin: 150,
};

const SETTING_RANGES = [
  { minKey: "minOrganicGapSec", maxKey: "maxOrganicGapSec", min: 10, max: 3600, label: "Organic gap", unit: "seconds" },
  { minKey: "minPvToVcSec", maxKey: "maxPvToVcSec", min: 5, max: 600, label: "PageView to ViewContent gap", unit: "seconds" },
  { minKey: "minVcToAtcSec", maxKey: "maxVcToAtcSec", min: 5, max: 600, label: "ViewContent to AddToCart gap", unit: "seconds" },
  { minKey: "minAtcToIcSec", maxKey: "maxAtcToIcSec", min: 5, max: 600, label: "AddToCart to InitiateCheckout gap", unit: "seconds" },
  { minKey: "minIcToLeadSec", maxKey: "maxIcToLeadSec", min: 5, max: 600, label: "InitiateCheckout to Lead gap", unit: "seconds" },
  { minKey: "minLeadGapMin", maxKey: "maxLeadGapMin", min: 1, max: 1440, label: "Lead gap", unit: "minutes" },
  { minKey: "minPurchaseDelayMin", maxKey: "maxPurchaseDelayMin", min: 1, max: 1440, label: "Purchase delay", unit: "minutes" },
];

const runtimeMap = new Map();

const STOREFRONT_CACHE_TTL_MS = 30 * 1000;
const storefrontCache = { list: [], loadedAt: 0 };

// Reloads the active storefront list (slug, domain, catalog, orderPrefix) used to map a drip target to its own site
const refreshStorefrontCache = async () => {
  if (Date.now() - storefrontCache.loadedAt < STOREFRONT_CACHE_TTL_MS) return;
  if (mongoose.connection?.readyState !== 1) return;
  const docs = await StorefrontModel.find({ status: "active" }).select("slug domain catalogCollection orderPrefix").lean().catch(() => null);
  if (!Array.isArray(docs)) return;
  storefrontCache.list = docs.map((d) => {
    const col = String(d.catalogCollection || "").trim().toLowerCase();
    const slug = String(d.slug || "").trim().toLowerCase();
    const mode = col === "plexi_products" ? "store" : (slug === "sst" || col === "store_products") ? "sst" : "shop";
    return {
      slug,
      domain: String(d.domain || "").trim().toLowerCase(),
      orderPrefix: String(d.orderPrefix || "").trim().toUpperCase(),
      mode,
    };
  });
  storefrontCache.loadedAt = Date.now();
};

// Maps a storefront slug, domain, or legacy alias to its drip profile bound to that storefront's slug and domain
const resolveTarget = (raw) => {
  const clean = String(raw || "").toLowerCase().trim();
  const list = storefrontCache.list;
  const legacyMode = ["store", "kkt"].includes(clean)
    ? "store"
    : ["sst", "surokkhastore.shop"].includes(clean)
      ? "sst"
      : clean === "shop"
        ? "shop"
        : "";
  const match = list.find((s) => s.slug === clean || s.domain === clean)
    || (legacyMode ? list.find((s) => s.mode === legacyMode) : null);
  if (match) {
    return {
      ...TARGETS[match.mode],
      slug: match.slug,
      site: match.slug,
      domain: match.domain,
      orderPrefix: match.orderPrefix || "",
      baseUrl: `https://${match.domain}`,
    };
  }
  if (legacyMode === "store") return TARGETS.store;
  if (legacyMode === "sst") return TARGETS.sst;
  return TARGETS.shop;
};

// Returns active storefront site keys for drip order queries including legacy shop/store keys
const resolveActiveSiteKeys = async () => {
  const slugs = await StorefrontModel.distinct("slug", { status: "active" }).catch(() => []);
  return Array.from(new Set(["shop", "store", ...slugs.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean)]));
};

// Returns the mutable per-target timer and lock handle
const getRuntime = (targetKey) => {
  if (!runtimeMap.has(targetKey)) {
    runtimeMap.set(targetKey, {
      leadTimer: null,
      purchaseTimer: null,
      stepTimer: null,
      organicTimer: null,
      tickBusy: false,
      organicBusy: false,
    });
  }
  return runtimeMap.get(targetKey);
};

// Resolves effective drip timing settings with defaults for all 7 min-max ranges
const resolveSettings = (state) => {
  const src = state?.settings || {};
  const resolved = {};
  for (const rule of SETTING_RANGES) {
    const rawMin = Number(src[rule.minKey]);
    const minVal = Number.isFinite(rawMin) && rawMin >= rule.min && rawMin <= rule.max
      ? Math.round(rawMin)
      : DEFAULT_SETTINGS[rule.minKey];
    const rawMax = Number(src[rule.maxKey]);
    const maxVal = Number.isFinite(rawMax) && rawMax >= minVal && rawMax <= rule.max
      ? Math.round(rawMax)
      : Math.max(minVal, DEFAULT_SETTINGS[rule.maxKey]);
    resolved[rule.minKey] = minVal;
    resolved[rule.maxKey] = maxVal;
  }
  return resolved;
};

// Validates and normalizes user-submitted drip gap settings across all 7 optional min-max pairs
const validateSettingsInput = (input = {}, fallback = DEFAULT_SETTINGS) => {
  const src = input?.settings && typeof input.settings === "object" ? { ...input, ...input.settings } : input;
  const parseField = (key, min, max, label, unit) => {
    const raw = src[key] !== undefined && src[key] !== "" && src[key] !== null ? src[key] : fallback[key];
    const num = Number(raw);
    if (!Number.isFinite(num) || num < min || num > max) {
      const err = new Error(`${label} must be between ${min} and ${max} ${unit}.`);
      err.status = 400;
      throw err;
    }
    return Math.round(num);
  };

  const validated = {};
  for (const rule of SETTING_RANGES) {
    const minVal = parseField(rule.minKey, rule.min, rule.max, `${rule.label} min`, rule.unit);
    const maxVal = parseField(rule.maxKey, rule.min, rule.max, `${rule.label} max`, rule.unit);
    if (maxVal < minVal) {
      const err = new Error(`${rule.label} max must be greater than or equal to ${rule.label} min.`);
      err.status = 400;
      throw err;
    }
    validated[rule.minKey] = minVal;
    validated[rule.maxKey] = maxVal;
  }
  return validated;
};

// Normalizes an optional array of selected catalog product DIDs
const sanitizeProductDids = (raw) => {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map((v) => String(v || "").trim()).filter(Boolean))];
};

// Normalizes persisted organic event counters into a safe default object
const normalizeOrganicStats = (raw) => ({
  pageViewsSent: Number(raw?.pageViewsSent || 0),
  viewContentsSent: Number(raw?.viewContentsSent || 0),
  addToCartsSent: Number(raw?.addToCartsSent || 0),
});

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
  await refreshStorefrontCache();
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

// Loads and caches the curated Sep-Oct 1000+ drip orders JSON for surokkhashop
const loadShopDripJsonOrders = () => {
  if (Array.isArray(cachedShopDripOrders)) return cachedShopDripOrders;
  try {
    if (!fs.existsSync(SHOP_DRIP_JSON_PATH)) return [];
    const parsed = JSON.parse(fs.readFileSync(SHOP_DRIP_JSON_PATH, "utf8"));
    cachedShopDripOrders = Array.isArray(parsed) ? parsed : [];
    return cachedShopDripOrders;
  } catch {
    return [];
  }
};

// Finds a drip order by orderNumber from the curated JSON first, then MongoDB orders
const findDripOrderByNumber = async (orderNumber) => {
  const jsonOrder = loadShopDripJsonOrders().find((o) => String(o.orderNumber) === String(orderNumber));
  if (jsonOrder) return jsonOrder;
  return mongoose.connection.db.collection("orders").findOne({ orderNumber });
};

// Interleaves >1000 BDT and 750-1000 BDT shuffled order lists proportionally across the full queue
const interleaveOrdersByRatio = (highOrders, midOrders) => {
  const high = shuffleArray(highOrders);
  const mid = shuffleArray(midOrders);
  if (!mid.length) return high;
  if (!high.length) return mid;
  const total = high.length + mid.length;
  const result = [];
  let hi = 0;
  let mi = 0;
  for (let i = 0; i < total; i += 1) {
    const expectedMid = ((i + 1) * mid.length) / total;
    if (mi < mid.length && (hi >= high.length || mi + 0.5 < expectedMid)) {
      result.push(mid[mi]);
      mi += 1;
    } else {
      result.push(high[hi]);
      hi += 1;
    }
  }
  return result;
};

// Queries eligible delivered orders across all domains or legacy scopes for the surokkha.shop drip
const queryShopOrders = async (scope = "all_completed_gte750_ratio") => {
  if (scope === "sep_oct_1000plus_ssh") {
    return loadShopDripJsonOrders();
  }
  const ordersCol = mongoose.connection.db.collection("orders");
  if (scope === "all_completed_gte750_ratio") {
    const allDocs = await ordersCol
      .find({
        active: { $ne: false },
        status: "completed",
        orderType: { $ne: "instore" },
        "totals.total": { $gte: 750 },
      })
      .sort({ createdAt: 1 })
      .toArray();
    const highOrders = allDocs.filter((d) => Number(d.totals?.total || 0) > 1000);
    const midOrders = allDocs.filter((d) => {
      const total = Number(d.totals?.total || 0);
      return total >= 750 && total <= 1000;
    });
    return interleaveOrdersByRatio(highOrders, midOrders);
  }
  if (scope === "all_completed_gt1000") {
    const gt1000Docs = await ordersCol
      .find({
        active: { $ne: false },
        status: "completed",
        orderType: { $ne: "instore" },
        "totals.total": { $gt: 1000 },
      })
      .sort({ createdAt: 1 })
      .toArray();
    return shuffleArray(gt1000Docs);
  }
  const activeSiteKeys = await resolveActiveSiteKeys();
  const midDocs = await ordersCol
    .find({
      active: { $ne: false },
      status: "completed",
      orderType: { $ne: "instore" },
      siteKey: { $in: activeSiteKeys },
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
      siteKey: { $in: activeSiteKeys },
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
  const activeSiteKeys = await resolveActiveSiteKeys();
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
      siteKey: { $in: activeSiteKeys },
      "totals.total": totalFilter,
    })
    .sort({ createdAt: 1 })
    .toArray();
};

// Queries completed 700+ BDT non-instore orders excluding surokkhastore.shop for the Surokkha Store drip
const querySstOrders = async (scope = "completed_gte700_non_sst") => {
  const ordersCol = mongoose.connection.db.collection("orders");
  const totalFilter = scope === "completed_gte1000_non_sst" ? { $gte: 1000 } : { $gte: 700 };
  return ordersCol
    .find({
      active: { $ne: false },
      status: "completed",
      orderType: { $ne: "instore" },
      siteKey: { $ne: "sst" },
      site: { $ne: "sst" },
      "tracking.pageUrl": { $not: /surokkhastore\.shop/i },
      "totals.total": totalFilter,
    })
    .sort({ createdAt: 1 })
    .toArray();
};

// Resolves the dynamic outbound order ID prefix from StorefrontModel orderPrefix and 2-digit year
const resolveOutboundPrefix = (targetKey = "store") => {
  const target = resolveTarget(targetKey);
  const rawPrefix = String(
    target.orderPrefix ||
    config.sites?.[target.slug]?.orderPrefix ||
    config.sites?.[target.key]?.orderPrefix ||
    target.slug ||
    target.key ||
    ""
  ).trim().toUpperCase();
  const basePrefix = rawPrefix.slice(0, 3) || "OR";
  const yy = String(new Date().getFullYear()).slice(-2);
  return `${basePrefix}${yy}`;
};

// Generates a unique outbound prefix + 3-digit uppercase hex order ID map for every queued store order
const buildStoreOrderIdMap = (queue = [], targetKey = "store") => {
  const outboundPrefix = resolveOutboundPrefix(targetKey);
  const used = new Set();
  const map = {};
  queue.forEach((orig) => {
    let candidate = "";
    do {
      candidate = `${outboundPrefix}${crypto.randomBytes(2).toString("hex").slice(0, 3).toUpperCase()}`;
    } while (used.has(candidate));
    used.add(candidate);
    map[orig] = candidate;
  });
  return map;
};

// Generates sequential SSH2601..SSH26N outbound order IDs for every queued shop drip order
const buildSequentialShopOrderIdMap = (queue = []) => {
  const yy = String(new Date().getFullYear()).slice(-2);
  const map = {};
  queue.forEach((orig, idx) => {
    map[orig] = `SSH${yy}${String(idx + 1).padStart(2, "0")}`;
  });
  return map;
};

// Resolves the outbound Meta order_id for a target using orderIdMap, dynamic prefix, or original ID
const resolveOutboundOrderId = (rawOrderNumber, targetKey, orderIdMap = null) => {
  const orig = String(rawOrderNumber || "");
  if (orderIdMap && orderIdMap[orig]) return orderIdMap[orig];
  if (resolveTarget(targetKey).key !== "store") return orig;
  const outboundPrefix = resolveOutboundPrefix(targetKey);
  return `${outboundPrefix}${sha256(`${outboundPrefix.toLowerCase()}:${orig}`).slice(0, 3).toUpperCase()}`;
};

// Returns true when a catalog product is an MO, Smart Pack, or 3-in-1 combo item suitable for fallback
const isMoComboOrSmartProduct = (product) =>
  /smart[\s-]*pack|3[\s-]*in[\s-]*1|ultimate|\bmo\b/i.test(String(product?.name || ""));

// Aligns matched ordered items' prices so contents sum cleanly to the real order value
const alignMatchedContents = (contents, realValue) => {
  if (!contents.length || realValue <= 0) return contents;
  const totalQty = contents.reduce((acc, c) => acc + (c.quantity || 1), 0);
  const currentSum = contents.reduce((acc, c) => acc + c.item_price * (c.quantity || 1), 0);
  if (Math.round(currentSum * 100) === Math.round(realValue * 100)) return contents;
  if (contents.length === 1) {
    const qty = contents[0].quantity || 1;
    const perUnit = Math.round((realValue / qty) * 100) / 100;
    if (Math.round(perUnit * qty * 100) === Math.round(realValue * 100)) {
      return [{ id: contents[0].id, quantity: qty, item_price: perUnit }];
    }
    return [{ id: contents[0].id, quantity: 1, item_price: realValue }];
  }
  const scaled = contents.map((c) => {
    const qty = c.quantity || 1;
    const ratio = currentSum > 0 ? (c.item_price * qty) / currentSum : 1 / contents.length;
    const unitPrice = Math.max(1, Math.round(((realValue * ratio) / qty) * 100) / 100);
    return { id: c.id, quantity: qty, item_price: unitPrice };
  });
  const prefix = scaled.slice(0, -1);
  const prefixSum = prefix.reduce((acc, c) => acc + c.item_price * c.quantity, 0);
  const last = scaled[scaled.length - 1];
  const remainder = Math.round((realValue - prefixSum) * 100) / 100;
  if (remainder > 0 && last.quantity === 1) {
    return [...prefix, { id: last.id, quantity: 1, item_price: remainder }];
  }
  if (totalQty > 0 && remainder > 0) {
    return [...prefix, { id: last.id, quantity: 1, item_price: remainder }];
  }
  return [{ id: contents[0].id, quantity: 1, item_price: realValue }];
};

// Matches real ordered items against the storefront catalog and returns CAPI product parts or null
const buildRealMatchedParts = (items, catalog, value, targetBaseUrl) => {
  if (!Array.isArray(items) || !items.length || !Array.isArray(catalog) || !catalog.length) return null;
  const byDid = new Map();
  const bySlug = new Map();
  const byName = new Map();
  catalog.forEach((p) => {
    if (p.did) byDid.set(String(p.did).trim(), p);
    if (p.slug) bySlug.set(String(p.slug).trim().toLowerCase(), p);
    if (p.name) byName.set(String(p.name).trim().toLowerCase(), p);
  });
  const merged = new Map();
  let primaryMatch = null;
  let primarySpend = -1;
  items.forEach((item) => {
    const rawDid = String(item.productDid || "").trim();
    const rawSlug = String(item.slug || "").trim().toLowerCase();
    const rawName = String(item.name || "").trim().toLowerCase();
    const matched = byDid.get(rawDid)
      || bySlug.get(rawSlug)
      || bySlug.get(rawDid.toLowerCase())
      || byName.get(rawName)
      || null;
    if (!matched) return;
    const qty = Math.max(1, Number(item.quantity || 1));
    const unitPrice = Math.max(0, Number(item.unitPrice || matched.price || 0));
    const lineSpend = unitPrice * qty;
    if (lineSpend > primarySpend) {
      primarySpend = lineSpend;
      primaryMatch = matched;
    }
    const existing = merged.get(matched.did);
    if (existing) {
      existing.quantity += qty;
    } else {
      merged.set(matched.did, { id: String(matched.did), quantity: qty, item_price: unitPrice });
    }
  });
  if (!merged.size || !primaryMatch) return null;
  const rawContents = Array.from(merged.values());
  const realValue = Math.round(Math.max(0, Number(value) || 0) * 100) / 100;
  const contents = realValue > 0 ? alignMatchedContents(rawContents, realValue) : rawContents;
  const finalValue = realValue > 0
    ? realValue
    : Math.round(contents.reduce((acc, c) => acc + c.item_price * c.quantity, 0) * 100) / 100;
  const contentIds = contents.map((c) => c.id);
  const numItems = contents.reduce((acc, c) => acc + c.quantity, 0) || 1;
  const productUrl = primaryMatch.link
    || (primaryMatch.slug ? `${targetBaseUrl}/product/${primaryMatch.slug}` : `${targetBaseUrl}/shop`);
  return {
    contents,
    contentIds,
    value: finalValue,
    numItems,
    productUrl,
    baseCustom: {
      currency: "BDT",
      value: finalValue,
      content_type: "product",
      contents,
      content_ids: contentIds,
      num_items: numItems,
    },
  };
};

// Builds normalized Meta CAPI user_data, custom_data, and product URL for an order and target
const buildOrderCapiParts = async (order, targetKey = "shop", selectedProductDids = [], orderIdMap = null) => {
  const target = resolveTarget(targetKey);
  const resolvedOrderNumber = resolveOutboundOrderId(order.orderNumber || order._id, target.slug || target.key, orderIdMap);
  const customer = order.billingInfo || order.shippingInfo || {};
  const fallbackShip = order.shippingInfo || {};
  const fullName = String(customer.fullName || fallbackShip.fullName || order.customerName || "").trim();
  const nameParts = fullName.split(/\s+/);
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";
  const rawEmail = String(customer.email || fallbackShip.email || order.email || order.customerEmail || "").trim();
  const rawPhone = String(customer.phone || fallbackShip.phone || order.phone || order.customerPhone || "").trim();
  const normPhone = toIntlBdPhone(rawPhone);
  const rawCity = String(customer.city || customer.district || customer.thana || fallbackShip.district || fallbackShip.thana || "dhaka").trim();
  const rawState = String(customer.state || customer.division || customer.district || fallbackShip.division || fallbackShip.district || "dhaka").trim();
  const rawZip = String(customer.zip || fallbackShip.zip || "").trim();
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

  const catalog = await loadStoreCatalogProducts(target.slug || target.domain || target.key);
  if (order.sourceOrderNumber && items.length) {
    const firstItem = items[0];
    const matched = catalog.find((p) => p.did === firstItem.productDid || p.name === firstItem.name) || null;
    const itemId = firstItem.productDid || matched?.did || firstItem.productId || "product";
    const itemPrice = Number(firstItem.unitPrice || value || 0);
    const contents = [{ id: itemId, quantity: Number(firstItem.quantity || 1), item_price: itemPrice }];
    const contentIds = [itemId];
    const numItems = Number(firstItem.quantity || 1);
    const slug = firstItem.slug || matched?.slug || "";
    const productUrl = matched?.link || (slug ? `${target.baseUrl}/product/${slug}` : `${target.baseUrl}/shop`);
    const baseCustom = {
      currency: "BDT",
      value: itemPrice,
      content_type: "product",
      contents,
      content_ids: contentIds,
      num_items: numItems,
    };
    return {
      resolvedOrderNumber,
      userData,
      contents,
      contentIds,
      value: itemPrice,
      baseCustom,
      productUrl,
      checkoutUrl,
    };
  }
  if (catalog.length) {
    const selectedSet = new Set(sanitizeProductDids(selectedProductDids));
    if (target.key === "shop" && selectedSet.size === 0) {
      const realMatched = buildRealMatchedParts(items, catalog, value, target.baseUrl);
      if (realMatched) {
        return {
          resolvedOrderNumber,
          userData,
          contents: realMatched.contents,
          contentIds: realMatched.contentIds,
          value: realMatched.value,
          baseCustom: realMatched.baseCustom,
          productUrl: realMatched.productUrl,
          checkoutUrl,
        };
      }
    }
    const selectedPool = selectedSet.size ? catalog.filter((p) => selectedSet.has(p.did)) : [];
    const moFallbackPool = target.key === "shop" && !selectedPool.length
      ? catalog.filter(isMoComboOrSmartProduct)
      : [];
    const activePool = selectedPool.length
      ? selectedPool
      : moFallbackPool.length
        ? moFallbackPool
        : catalog;
    const combo = buildComboCart(activePool, value, resolvedOrderNumber, target.baseUrl, {
      preserveValue: target.key === "shop",
    });
    const contents = Array.isArray(combo?.contents) && combo.contents.length
      ? combo.contents
      : [{ id: "product", quantity: 1, item_price: value }];
    const contentIds = Array.isArray(combo?.contentIds) && combo.contentIds.length
      ? combo.contentIds
      : contents.map((c) => c.id);
    const comboValue = Number(combo?.value || value || 0);
    const numItems = Number(combo?.numItems || contents.reduce((acc, c) => acc + (c.quantity || 1), 0) || 1);
    const primary = combo?.primaryProduct || null;
    const productUrl = primary?.link
      || (primary?.slug ? `${target.baseUrl}/product/${primary.slug}` : `${target.baseUrl}/shop`);
    const baseCustom = {
      currency: "BDT",
      value: comboValue,
      content_type: "product",
      contents,
      content_ids: contentIds,
      num_items: numItems,
    };
    return {
      resolvedOrderNumber,
      userData,
      contents,
      contentIds,
      value: comboValue,
      baseCustom,
      productUrl,
      checkoutUrl,
    };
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

// Resolves live Meta Pixel ID and Access Token dynamically from StorefrontModel for the given drip target
const resolveTargetPixel = async (targetKey = "shop") => {
  await refreshStorefrontCache();
  const target = resolveTarget(targetKey);
  const storefront = await StorefrontModel.findOne({
    $or: [{ slug: target.slug || targetKey }, ...(target.domain ? [{ domain: target.domain }] : [])],
    status: "active",
  })
    .select("slug domain")
    .lean()
    .catch(() => null);
  const resolvedDomain = storefront?.domain || target.domain || "";
  const resolvedSiteKey = storefront?.slug || target.key;
  if (resolvedDomain) {
    return getMetaPixelConfig({ headers: { origin: `https://${resolvedDomain}` }, siteKey: resolvedSiteKey, clientDomain: resolvedDomain });
  }
  return getMetaPixelConfig(resolvedSiteKey);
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

// Clears all active in-memory timers for a specific drip target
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
  if (rt.stepTimer) {
    clearTimeout(rt.stepTimer);
    rt.stepTimer = null;
  }
  if (rt.organicTimer) {
    clearTimeout(rt.organicTimer);
    rt.organicTimer = null;
  }
};

// Checks whether a running target still has buyer queue items, pending funnel steps, or pending purchases
const hasActiveBuyerWork = (state) => {
  const hasMoreLeads = (state?.cursor || 0) < (state?.queue?.length || 0);
  const pendingSteps = Array.isArray(state?.pendingSteps) ? state.pendingSteps : [];
  const pendingPurchases = Array.isArray(state?.pendingPurchases) ? state.pendingPurchases : [];
  return hasMoreLeads || pendingSteps.length > 0 || pendingPurchases.length > 0;
};

// Builds a single Meta CAPI funnel event payload for a specific step and timestamp
const buildFunnelStepEvent = (target, step, parts, nowSec) => {
  const pfx = target.eventPrefix;
  if (step === "PageView") {
    return {
      event_name: "PageView",
      event_time: nowSec,
      event_id: `${pfx}_pv_${parts.resolvedOrderNumber}`,
      action_source: "website",
      event_source_url: parts.productUrl || `${target.baseUrl}/shop`,
      user_data: parts.userData,
    };
  }
  if (step === "ViewContent") {
    return {
      event_name: "ViewContent",
      event_time: nowSec,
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
    };
  }
  if (step === "AddToCart") {
    return {
      event_name: "AddToCart",
      event_time: nowSec,
      event_id: `${pfx}_atc_${parts.resolvedOrderNumber}`,
      action_source: "website",
      event_source_url: parts.productUrl,
      user_data: parts.userData,
      custom_data: parts.baseCustom,
    };
  }
  if (step === "InitiateCheckout") {
    return {
      event_name: "InitiateCheckout",
      event_time: nowSec,
      event_id: `${pfx}_ic_${parts.resolvedOrderNumber}`,
      action_source: "website",
      event_source_url: parts.checkoutUrl,
      user_data: parts.userData,
      custom_data: parts.baseCustom,
    };
  }
  return {
    event_name: "Lead",
    event_time: nowSec,
    event_id: `${pfx}_lead_${parts.resolvedOrderNumber}`,
    action_source: "website",
    event_source_url: parts.checkoutUrl,
    user_data: parts.userData,
    custom_data: { ...parts.baseCustom, order_id: parts.resolvedOrderNumber },
  };
};

// Returns the next staggered buyer step and configured delay bounds for a completed store step
const getNextFunnelStepConfig = (step, cfg) => {
  if (step === "ViewContent") {
    return { nextStep: "AddToCart", minSec: cfg.minVcToAtcSec, maxSec: cfg.maxVcToAtcSec };
  }
  if (step === "AddToCart") {
    return { nextStep: "InitiateCheckout", minSec: cfg.minAtcToIcSec, maxSec: cfg.maxAtcToIcSec };
  }
  if (step === "InitiateCheckout") {
    return { nextStep: "Lead", minSec: cfg.minIcToLeadSec, maxSec: cfg.maxIcToLeadSec };
  }
  return null;
};

// Returns configured min and max seconds allowed for a pending store funnel step
const getStepDelayBoundsSec = (step, cfg) => {
  if (step === "ViewContent") return { minSec: cfg.minPvToVcSec, maxSec: cfg.maxPvToVcSec };
  if (step === "AddToCart") return { minSec: cfg.minVcToAtcSec, maxSec: cfg.maxVcToAtcSec };
  if (step === "InitiateCheckout") return { minSec: cfg.minAtcToIcSec, maxSec: cfg.maxAtcToIcSec };
  return { minSec: cfg.minIcToLeadSec, maxSec: cfg.maxIcToLeadSec };
};

// Dispatches the next queued buyer order starting with real-time PageView and staggered funnel steps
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
    const order = await findDripOrderByNumber(orderNumber);
    const nowSec = Math.floor(Date.now() / 1000);
    const cfg = resolveSettings(state);
    const nextCursor = idx + 1;
    const hasMoreLeads = nextCursor < queue.length;
    const nextLeadGapSec = hasMoreLeads ? randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) : 0;
    const nextLeadAt = hasMoreLeads ? new Date(Date.now() + nextLeadGapSec * 1000) : null;

    let sentOk = false;
    let lastError = "";
    let resolvedNum = orderNumber;

    if (order) {
      try {
        const parts = await buildOrderCapiParts(order, target.key, state.selectedProductDids, state.orderIdMap);
        resolvedNum = parts.resolvedOrderNumber;
        const pvEvent = buildFunnelStepEvent(target, "PageView", parts, nowSec);
        await postLiveTargetEvents(target.key, [pvEvent], resolvedNum);
        sentOk = true;
      } catch (err) {
        lastError = err.message || "PageView dispatch failed";
      }
    } else {
      lastError = "Order not found";
    }

    const pendingSteps = Array.isArray(state.pendingSteps) ? [...state.pendingSteps] : [];
    if (sentOk) {
      const vcDelaySec = randInt(cfg.minPvToVcSec, cfg.maxPvToVcSec);
      pendingSteps.push({
        orderNumber,
        step: "ViewContent",
        fireAt: new Date(Date.now() + vcDelaySec * 1000),
      });
    }

    const sentNow = sentOk ? new Date() : null;
    await saveState(target.key, {
      cursor: nextCursor,
      failedCount: (state.failedCount || 0) + (sentOk ? 0 : 1),
      lastSentAt: sentNow || state.lastSentAt || null,
      lastSentOrder: sentOk ? resolvedNum : state.lastSentOrder || "",
      lastSentEvent: sentOk ? "PageView" : state.lastSentEvent || "",
      lastError,
      nextLeadAt,
      pendingSteps,
    });
  } finally {
    rt.tickBusy = false;
    await checkCompletionAndSchedule(target.key);
  }
};

// Dispatches due real-time store funnel steps (ViewContent, AddToCart, InitiateCheckout, Lead)
const fireDueSteps = async (targetKey = "store") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  if (rt.tickBusy) return;
  rt.tickBusy = true;
  try {
    const state = await loadState(target.key);
    if (!state || state.status !== "running") return;

    const now = Date.now();
    const pendingSteps = Array.isArray(state.pendingSteps) ? [...state.pendingSteps] : [];
    const due = pendingSteps
      .filter((s) => new Date(s.fireAt).getTime() <= now + 2000)
      .sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime());
    const remaining = pendingSteps.filter((s) => new Date(s.fireAt).getTime() > now + 2000);

    if (due.length === 0) return;

    const cfg = resolveSettings(state);
    const pendingPurchases = Array.isArray(state.pendingPurchases) ? [...state.pendingPurchases] : [];
    let leadsSent = state.leadsSent || 0;
    let failedCount = state.failedCount || 0;
    let lastSentAt = state.lastSentAt || null;
    let lastLeadSentAt = state.lastLeadSentAt || null;
    let lastSentOrder = state.lastSentOrder || "";
    let lastSentEvent = state.lastSentEvent || "";
    let lastError = state.lastError || "";

    for (const item of due) {
      const order = await findDripOrderByNumber(item.orderNumber);
      if (!order) continue;
      try {
        const parts = await buildOrderCapiParts(order, target.key, state.selectedProductDids, state.orderIdMap);
        const nowSec = Math.floor(Date.now() / 1000);
        const event = buildFunnelStepEvent(target, item.step, parts, nowSec);
        await postLiveTargetEvents(target.key, [event], parts.resolvedOrderNumber);

        const stepNow = new Date();
        lastSentAt = stepNow;
        lastSentOrder = parts.resolvedOrderNumber;
        lastSentEvent = item.step;
        lastError = "";

        if (item.step === "Lead") {
          leadsSent += 1;
          lastLeadSentAt = stepNow;
          const purchaseDelaySec = randInt(cfg.minPurchaseDelayMin * 60, cfg.maxPurchaseDelayMin * 60);
          pendingPurchases.push({
            orderNumber: item.orderNumber,
            fireAt: new Date(Date.now() + purchaseDelaySec * 1000),
          });
        } else {
          const nextCfg = getNextFunnelStepConfig(item.step, cfg);
          if (nextCfg) {
            const delaySec = randInt(nextCfg.minSec, nextCfg.maxSec);
            remaining.push({
              orderNumber: item.orderNumber,
              step: nextCfg.nextStep,
              fireAt: new Date(Date.now() + delaySec * 1000),
            });
          }
        }
      } catch (err) {
        failedCount += 1;
        lastError = err.message || `${item.step} dispatch failed`;
      }
    }

    await saveState(target.key, {
      leadsSent,
      failedCount,
      lastSentAt,
      lastLeadSentAt,
      lastSentOrder,
      lastSentEvent,
      lastError,
      pendingSteps: remaining,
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
      const order = await findDripOrderByNumber(item.orderNumber);
      if (!order) continue;
      try {
        const parts = await buildOrderCapiParts(order, target.key, state.selectedProductDids, state.orderIdMap);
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

// Fires a single organic visitor PageView, ViewContent, or AddToCart event for a storefront drip
const fireOrganicEvent = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  if (rt.organicBusy) return;
  rt.organicBusy = true;
  try {
    const state = await loadState(target.key);
    if (!state || state.status !== "running" || !hasActiveBuyerWork(state)) return;

    const [visitors, catalog] = await Promise.all([
      loadOrganicVisitorPool(),
      loadStoreCatalogProducts(target.slug || target.domain || target.key),
    ]);

    const nowMs = Date.now();
    const nowSec = Math.floor(nowMs / 1000);
    const visitor = Array.isArray(visitors) && visitors.length
      ? visitors[randInt(0, visitors.length - 1)]
      : { country: [sha256("bd")], external_id: [sha256(`org_${nowMs}_${randInt(1000, 9999)}`)] };

    const product = Array.isArray(catalog) && catalog.length
      ? catalog[randInt(0, catalog.length - 1)]
      : null;

    const roll = randInt(1, 100);
    const eventType = !product || roll <= 65 ? "PageView" : roll <= 90 ? "ViewContent" : "AddToCart";
    const suffix = eventType === "PageView" ? "pv" : eventType === "ViewContent" ? "vc" : "atc";
    const eventId = `${target.eventPrefix}_org_${suffix}_${nowMs}_${randInt(1000, 9999)}`;

    let eventPayload;
    if (eventType === "PageView") {
      eventPayload = {
        event_name: "PageView",
        event_time: nowSec,
        event_id: eventId,
        action_source: "website",
        event_source_url: pickOrganicLandingUrl(catalog, target.baseUrl) || `${target.baseUrl}/shop`,
        user_data: visitor,
      };
    } else if (eventType === "ViewContent") {
      eventPayload = {
        event_name: "ViewContent",
        event_time: nowSec,
        event_id: eventId,
        action_source: "website",
        event_source_url: product.link || `${target.baseUrl}/product/${product.slug}`,
        user_data: visitor,
        custom_data: {
          currency: "BDT",
          value: product.price,
          content_type: "product",
          contents: [{ id: product.did, quantity: 1, item_price: product.price }],
          content_ids: [product.did],
        },
      };
    } else {
      eventPayload = {
        event_name: "AddToCart",
        event_time: nowSec,
        event_id: eventId,
        action_source: "website",
        event_source_url: product.link || `${target.baseUrl}/product/${product.slug}`,
        user_data: visitor,
        custom_data: {
          currency: "BDT",
          value: product.price,
          content_type: "product",
          contents: [{ id: product.did, quantity: 1, item_price: product.price }],
          content_ids: [product.did],
          num_items: 1,
        },
      };
    }

    let sentOk = false;
    try {
      await postLiveTargetEvents(target.key, [eventPayload], "organic");
      sentOk = true;
    } catch {
      sentOk = false;
    }

    const latest = await loadState(target.key);
    if (!latest || latest.status !== "running" || !hasActiveBuyerWork(latest)) return;

    const cfg = resolveSettings(latest);
    const nextOrganicAt = new Date(Date.now() + randInt(cfg.minOrganicGapSec, cfg.maxOrganicGapSec) * 1000);
    const statField = eventType === "PageView"
      ? "organicStats.pageViewsSent"
      : eventType === "ViewContent"
        ? "organicStats.viewContentsSent"
        : "organicStats.addToCartsSent";

    const updateDoc = {
      $set: { nextOrganicAt, updatedAt: new Date() },
      ...(sentOk ? { $inc: { [statField]: 1 } } : {}),
    };
    await getDripCollection().updateOne({ _id: target.stateId, status: "running" }, updateDoc);
  } finally {
    rt.organicBusy = false;
    await scheduleOrganicTimer(target.key);
  }
};

// Schedules the independent organic traffic timer while a storefront drip is actively running
const scheduleOrganicTimer = async (targetKey = "shop") => {
  const target = resolveTarget(targetKey);
  const rt = getRuntime(target.key);
  if (rt.organicTimer) {
    clearTimeout(rt.organicTimer);
    rt.organicTimer = null;
  }
  const state = await loadState(target.key);
  if (!state || state.status !== "running" || !hasActiveBuyerWork(state)) return;

  const cfg = resolveSettings(state);
  const nowMs = Date.now();
  const maxGapMs = cfg.maxOrganicGapSec * 1000;
  let targetMs = state.nextOrganicAt ? new Date(state.nextOrganicAt).getTime() : 0;
  if (!targetMs || targetMs - nowMs > maxGapMs) {
    targetMs = nowMs + randInt(cfg.minOrganicGapSec, cfg.maxOrganicGapSec) * 1000;
    await getDripCollection().updateOne(
      { _id: target.stateId, status: "running" },
      { $set: { nextOrganicAt: new Date(targetMs), updatedAt: new Date() } },
    );
  }

  const delayMs = Math.max(1000, targetMs - nowMs);
  rt.organicTimer = setTimeout(() => {
    fireOrganicEvent(target.key).catch(() => null);
  }, delayMs);
};

// Schedules Lead, Step, Purchase, and Organic timers or marks the target drip completed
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
  const pendingSteps = Array.isArray(state.pendingSteps) ? state.pendingSteps : [];
  const pending = Array.isArray(state.pendingPurchases) ? state.pendingPurchases : [];

  if (!hasMoreLeads && pendingSteps.length === 0 && pending.length === 0) {
    await saveState(target.key, {
      status: "completed",
      completedAt: new Date(),
      nextLeadAt: null,
      nextOrganicAt: null,
    });
    return;
  }

  if (hasMoreLeads) {
    const nowMs = Date.now();
    let targetMs = state.nextLeadAt ? new Date(state.nextLeadAt).getTime() : nowMs;
    const lastLeadMs = state.lastLeadSentAt ? new Date(state.lastLeadSentAt).getTime() : 0;
    if (targetMs - nowMs > maxLeadMs) {
      targetMs = nowMs + randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) * 1000;
      await saveState(target.key, { nextLeadAt: new Date(targetMs) });
    } else if (
      target.key === "shop"
      && lastLeadMs > 0
      && nowMs < lastLeadMs + minLeadMs
      && targetMs < lastLeadMs + minLeadMs
    ) {
      targetMs = Math.max(nowMs + 5000, lastLeadMs + randInt(cfg.minLeadGapMin * 60, cfg.maxLeadGapMin * 60) * 1000);
      await saveState(target.key, { nextLeadAt: new Date(targetMs) });
    }
    const delayMs = Math.max(1000, targetMs - nowMs);
    rt.leadTimer = setTimeout(() => {
      fireNextLead(target.key).catch(() => null);
    }, delayMs);
  }

  if (pendingSteps.length > 0) {
    const nowMs = Date.now();
    let stepsChanged = false;
    const normalizedSteps = pendingSteps.map((s) => {
      const bounds = getStepDelayBoundsSec(s.step, cfg);
      const fireMs = new Date(s.fireAt).getTime();
      if (fireMs - nowMs > bounds.maxSec * 1000) {
        stepsChanged = true;
        return {
          ...s,
          fireAt: new Date(nowMs + randInt(bounds.minSec, bounds.maxSec) * 1000),
        };
      }
      return s;
    });
    if (stepsChanged) {
      await saveState(target.key, { pendingSteps: normalizedSteps });
    }
    const earliestStepMs = Math.min(...normalizedSteps.map((s) => new Date(s.fireAt).getTime()));
    const stepDelayMs = Math.max(1000, earliestStepMs - nowMs);
    rt.stepTimer = setTimeout(() => {
      fireDueSteps(target.key).catch(() => null);
    }, stepDelayMs);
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

  await scheduleOrganicTimer(target.key);
};

// Returns live status, counts, gap settings, catalog products, organic stats, and next fire timestamps
export const getOneTimeDripStatus = async (targetKey = "shop") => {
  await refreshStorefrontCache();
  const target = resolveTarget(targetKey);
  const [state, pixelCfg, catalogProducts] = await Promise.all([
    loadState(target.key),
    resolveTargetPixel(target.key).catch(() => ({ pixelId: "" })),
    loadStoreCatalogProducts(target.slug || target.domain || target.key),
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
    } else if (target.key === "sst") {
      const [gte700, gte1000] = await Promise.all([
        querySstOrders("completed_gte700_non_sst"),
        querySstOrders("completed_gte1000_non_sst"),
      ]);
      availableCounts = {
        completed_gte700_non_sst: gte700.length,
        completed_gte1000_non_sst: gte1000.length,
      };
      defaultTotal = gte700.length;
    } else {
      const [allGte750, allGt1000, sepOct1000] = await Promise.all([
        queryShopOrders("all_completed_gte750_ratio"),
        queryShopOrders("all_completed_gt1000"),
        queryShopOrders("sep_oct_1000plus_ssh"),
      ]);
      availableCounts = {
        all_completed_gte750_ratio: allGte750.length,
        all_completed_gt1000: allGt1000.length,
        sep_oct_1000plus_ssh: sepOct1000.length,
      };
      defaultTotal = allGte750.length;
    }

    const defaultSelectedDids = selectedProductDids;

    return {
      target: target.key,
      pixelId: pixelCfg?.pixelId || "",
      baseUrl: target.baseUrl,
      status: "idle",
      scope: state?.scope || target.defaultScope,
      settings,
      selectedProductDids: defaultSelectedDids,
      catalogProducts,
      availableCounts,
      total: defaultTotal,
      leadsSent: 0,
      leadsRemaining: defaultTotal,
      purchasesSent: 0,
      purchasesPending: 0,
      pendingPurchases: [],
      pendingStepsCount: 0,
      organicStats: normalizeOrganicStats(),
      failedCount: 0,
      lastSentAt: null,
      lastLeadSentAt: null,
      lastPurchaseSentAt: null,
      lastSentOrder: "",
      lastSentEvent: "",
      nextLeadAt: null,
      nextPurchaseAt: null,
      nextOrganicAt: null,
      startedAt: null,
      completedAt: null,
      lastError: "",
    };
  }

  const total = state.queue?.length || 0;
  const cursor = state.cursor || 0;
  const targetRef = target.slug || target.key;
  const pending = (Array.isArray(state.pendingPurchases) ? state.pendingPurchases : [])
    .map((p) => ({
      orderNumber: p.orderNumber,
      outboundOrderNumber: resolveOutboundOrderId(p.orderNumber, targetRef, state.orderIdMap),
      fireAt: p.fireAt,
    }))
    .sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime());
  const nextPurchaseAt = pending.length ? new Date(pending[0].fireAt) : null;
  const sortedSteps = (Array.isArray(state.pendingSteps) ? state.pendingSteps : [])
    .map((s) => ({ orderNumber: s.orderNumber, step: s.step, fireAt: s.fireAt }))
    .sort((a, b) => new Date(a.fireAt).getTime() - new Date(b.fireAt).getTime());
  const pendingStepsCount = sortedSteps.length;
  const nextStep = sortedSteps.length ? sortedSteps[0] : null;
  const upcomingQueue = Array.isArray(state.queue) ? state.queue.slice(cursor, cursor + 15) : [];
  const upcomingQueueItems = upcomingQueue.map((orderNumber) => ({
    orderNumber,
    outboundOrderNumber: resolveOutboundOrderId(orderNumber, targetRef, state.orderIdMap),
  }));
  const nextOrderNumber = upcomingQueue.length ? upcomingQueue[0] : null;
  const nextOutboundOrderNumber = upcomingQueueItems.length ? upcomingQueueItems[0].outboundOrderNumber : null;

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
    cursor,
    leadsSent: state.leadsSent || 0,
    leadsRemaining: Math.max(0, total - cursor),
    purchasesSent: state.purchasesSent || 0,
    purchasesPending: pending.length,
    pendingPurchases: pending,
    pendingStepsCount,
    nextStep,
    nextOrderNumber,
    nextOutboundOrderNumber,
    upcomingQueue,
    upcomingQueueItems,
    organicStats: normalizeOrganicStats(state.organicStats),
    failedCount: state.failedCount || 0,
    lastSentAt: state.lastSentAt || null,
    lastLeadSentAt: state.lastLeadSentAt || (state.lastSentEvent === "Lead" ? state.lastSentAt : null),
    lastPurchaseSentAt: state.lastPurchaseSentAt || (state.lastSentEvent === "Purchase" ? state.lastSentAt : null),
    lastSentOrder: state.lastSentOrder || "",
    lastSentEvent: state.lastSentEvent || "",
    nextLeadAt: state.nextLeadAt || null,
    nextPurchaseAt,
    nextOrganicAt: state.nextOrganicAt || null,
    startedAt: state.startedAt || null,
    completedAt: state.completedAt || null,
    lastError: state.lastError || "",
  };
};

// Updates drip timing ranges and optional selected catalog products for a target
export const updateOneTimeDripSettings = async (input = {}, targetKey = "shop") => {
  await refreshStorefrontCache();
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
    const nowMs = Date.now();
    const hasMoreLeads = (state.cursor || 0) < (state.queue?.length || 0);
    if (hasMoreLeads) {
      const baseMs = state.lastLeadSentAt && target.key === "shop"
        ? new Date(state.lastLeadSentAt).getTime()
        : nowMs;
      const currentNextMs = state.nextLeadAt ? new Date(state.nextLeadAt).getTime() : 0;
      const minNextMs = baseMs + settings.minLeadGapMin * 60 * 1000;
      const maxNextMs = baseMs + settings.maxLeadGapMin * 60 * 1000;
      if (!currentNextMs || currentNextMs < minNextMs || currentNextMs > maxNextMs) {
        const nextDelaySec = randInt(settings.minLeadGapMin * 60, settings.maxLeadGapMin * 60);
        patch.nextLeadAt = new Date(Math.max(nowMs + 5000, baseMs + nextDelaySec * 1000));
      }
    }
    if (hasActiveBuyerWork(state)) {
      const currentOrgMs = state.nextOrganicAt ? new Date(state.nextOrganicAt).getTime() : 0;
      const minOrgMs = nowMs + settings.minOrganicGapSec * 1000;
      const maxOrgMs = nowMs + settings.maxOrganicGapSec * 1000;
      if (!currentOrgMs || currentOrgMs < minOrgMs || currentOrgMs > maxOrgMs) {
        patch.nextOrganicAt = new Date(nowMs + randInt(settings.minOrganicGapSec, settings.maxOrganicGapSec) * 1000);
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
  await refreshStorefrontCache();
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
    const queue = Array.isArray(existing.queue) ? existing.queue : [];
    let resumeCursor = existing.cursor || 0;
    const remainingSlice = queue.slice(resumeCursor);
    if (remainingSlice.length > 0) {
      const alreadySentDocs = await MetaCapiEventModel.find({
        site: target.site,
        orderNumber: { $in: remainingSlice },
        eventName: { $in: ["Lead", "Purchase"] },
        status: "sent",
      }).select("orderNumber").lean().catch(() => []);
      const alreadySentSet = new Set(alreadySentDocs.map((d) => String(d.orderNumber)));
      while (resumeCursor < queue.length && alreadySentSet.has(String(queue[resumeCursor]))) {
        resumeCursor += 1;
      }
    }
    const hasMoreLeads = resumeCursor < queue.length;
    const pendingSteps = Array.isArray(existing.pendingSteps) ? existing.pendingSteps : [];
    const pending = Array.isArray(existing.pendingPurchases) ? existing.pendingPurchases : [];
    if (!hasMoreLeads && pendingSteps.length === 0 && pending.length === 0) {
      await saveState(target.key, {
        status: "completed",
        cursor: resumeCursor,
        completedAt: new Date(),
        nextLeadAt: null,
        nextOrganicAt: null,
      });
      return getOneTimeDripStatus(target.key);
    }
    const nowMs = Date.now();
    const lastLeadMs = existing.lastLeadSentAt ? new Date(existing.lastLeadSentAt).getTime() : 0;
    const minGapMs = resolvedSettings.minLeadGapMin * 60 * 1000;
    const nextLeadAt = hasMoreLeads
      ? (!lastLeadMs || nowMs - lastLeadMs >= minGapMs
        ? new Date(nowMs + 5000)
        : new Date(lastLeadMs + randInt(resolvedSettings.minLeadGapMin * 60, resolvedSettings.maxLeadGapMin * 60) * 1000))
      : null;
    const nextOrganicAt = new Date(nowMs + randInt(resolvedSettings.minOrganicGapSec, resolvedSettings.maxOrganicGapSec) * 1000);
    await saveState(target.key, {
      status: "running",
      cursor: resumeCursor,
      pausedAt: null,
      settings: resolvedSettings,
      selectedProductDids: resolvedSelectedDids,
      nextLeadAt,
      nextOrganicAt,
    });
    await checkCompletionAndSchedule(target.key);
    return getOneTimeDripStatus(target.key);
  }

  let normalizedScope = target.defaultScope;
  let orders = [];
  if (target.key === "store") {
    normalizedScope = ["mixed_gte500", "high_gte800", "high_gt1000"].includes(scope) ? scope : "mixed_gte500";
    orders = shuffleArray(await queryStoreOrders(normalizedScope));
  } else if (target.key === "sst") {
    normalizedScope = ["completed_gte700_non_sst", "completed_gte1000_non_sst"].includes(scope)
      ? scope
      : "completed_gte700_non_sst";
    orders = shuffleArray(await querySstOrders(normalizedScope));
  } else {
    normalizedScope = ["all_completed_gte750_ratio", "all_completed_gt1000", "sep_oct_1000plus_ssh", "all_75", "unsent_43"].includes(scope)
      ? scope
      : "all_completed_gte750_ratio";
    orders = await queryShopOrders(normalizedScope);
  }

  if (orders.length === 0) {
    const err = new Error("No eligible orders found for this drip.");
    err.status = 400;
    throw err;
  }

  const queue = orders.map((o) => String(o.orderNumber));
  const orderIdMap = target.key === "store"
    ? buildStoreOrderIdMap(queue, target.slug || target.key)
    : target.key === "shop"
      ? buildSequentialShopOrderIdMap(queue)
      : null;
  const nextOrganicAt = new Date(Date.now() + randInt(resolvedSettings.minOrganicGapSec, resolvedSettings.maxOrganicGapSec) * 1000);

  await saveState(target.key, {
    status: "running",
    scope: normalizedScope,
    settings: resolvedSettings,
    selectedProductDids: resolvedSelectedDids,
    queue,
    ...(orderIdMap ? { orderIdMap } : {}),
    cursor: 0,
    leadsSent: 0,
    purchasesSent: 0,
    failedCount: 0,
    pendingSteps: [],
    pendingPurchases: [],
    organicStats: { pageViewsSent: 0, viewContentsSent: 0, addToCartsSent: 0 },
    lastSentAt: null,
    lastLeadSentAt: null,
    lastPurchaseSentAt: null,
    lastSentOrder: "",
    lastSentEvent: "",
    lastError: "",
    nextLeadAt: new Date(),
    nextOrganicAt,
    startedAt: new Date(),
    completedAt: null,
  });

  setTimeout(() => {
    fireNextLead(target.key).catch(() => null);
  }, 500);
  await scheduleOrganicTimer(target.key);

  return getOneTimeDripStatus(target.key);
};

// Stops a currently running one-time drip and clears its scheduled timers
export const stopOneTimeDrip = async (targetKey = "shop") => {
  await refreshStorefrontCache();
  const target = resolveTarget(targetKey);
  clearTimers(target.key);
  const state = await loadState(target.key);
  if (!state || state.status !== "running") {
    return getOneTimeDripStatus(target.key);
  }
  await saveState(target.key, { status: "stopped", pausedAt: new Date(), nextLeadAt: null, nextOrganicAt: null });
  clearTimers(target.key);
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
