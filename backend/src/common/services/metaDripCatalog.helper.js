import crypto from "crypto";
import mongoose from "mongoose";
import { StorefrontModel } from "../models/storefront.model.js";

export const STORE_CATALOG_FEED_URL =
  "https://api.plexivia.online/api/v1/products/feed/meta-catalog-store.csv?collection=plexi_products&domain=plexivia.online";
export const STORE_BASE_URL = "https://plexivia.online";

// Resolves storefront catalog feed URL, base URL, and collection dynamically from StorefrontModel
const resolveStorefrontCatalogConfig = async (siteKeyOrDomain = "") => {
  const clean = String(siteKeyOrDomain || "").trim().toLowerCase();
  const isShopAlias = ["shop", "ssh", "surokkha.shop"].includes(clean);
  const isStoreAlias = ["store", "plx", "px", "sst", "plexivia.online"].includes(clean);
  let sf = null;
  if (mongoose.connection?.readyState === 1) {
    if (clean) {
      sf = await StorefrontModel.findOne({
        $or: [{ slug: clean }, { domain: clean }],
        status: "active",
      })
        .select("slug domain catalogCollection")
        .lean()
        .catch(() => null);
    }
    if (!sf && isShopAlias) {
      sf = await StorefrontModel.findOne({
        $or: [{ catalogCollection: "products" }, { domain: "surokkha.shop" }],
        status: "active",
      })
        .select("slug domain catalogCollection")
        .lean()
        .catch(() => null);
    }
    if (!sf && (isStoreAlias || !clean)) {
      sf = await StorefrontModel.findOne({
        $or: [{ catalogCollection: "plexi_products" }, { domain: "plexivia.online" }],
        status: "active",
      })
        .select("slug domain catalogCollection")
        .lean()
        .catch(() => null);
    }
  }
  const fallbackDomain = isShopAlias ? "surokkha.shop" : "plexivia.online";
  const fallbackCollection = isShopAlias ? "products" : "plexi_products";
  const domain = String(sf?.domain || fallbackDomain).trim();
  const catalogCollection = String(sf?.catalogCollection || fallbackCollection).trim();
  const baseUrl = `https://${domain}`;
  const feedUrl = domain === "surokkhastore.shop"
    ? `${baseUrl}/meta-catalog.csv`
    : `https://api.${domain}/api/v1/products/feed/meta-catalog-store.csv?collection=${encodeURIComponent(catalogCollection)}&domain=${encodeURIComponent(domain)}`;
  return { baseUrl, feedUrl, catalogCollection, domain, slug: sf?.slug || "" };
};

const CATALOG_CACHE_TTL_MS = 5 * 60 * 1000;
const VISITOR_CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 10000;

const catalogCacheMap = new Map();
let visitorCache = { items: [], expiresAt: 0, limit: 0 };

// Parses RFC-4180 CSV text into rows supporting quoted commas, newlines, and escaped quotes
const parseCsvRows = (text) => {
  const rows = [];
  let row = [];
  let cur = "";
  let inQuotes = false;
  const input = String(text || "");
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (ch === '"') {
      if (inQuotes && input[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      row.push(cur);
      cur = "";
    } else if ((ch === "\r" || ch === "\n") && !inQuotes) {
      if (ch === "\r" && input[i + 1] === "\n") {
        i += 1;
      }
      row.push(cur);
      if (row.some((cell) => cell !== "")) {
        rows.push(row);
      }
      row = [];
      cur = "";
    } else {
      cur += ch;
    }
  }
  row.push(cur);
  if (row.some((cell) => cell !== "")) {
    rows.push(row);
  }
  return rows;
};

// Maps a parsed CSV header/column row into a normalized store catalog item
const mapCsvRowToProduct = (headers, cols, baseUrl = STORE_BASE_URL) => {
  const row = {};
  headers.forEach((h, idx) => {
    row[String(h || "").trim()] = cols[idx] || "";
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
    link: link || `${baseUrl}/`,
    availability: String(row.availability || "").trim().toLowerCase(),
  };
};

// Loads fallback store catalog products from MongoDB storefronts and catalog collections
const loadStoreCatalogFromDb = async (siteKeyOrDomain = "", resolvedCfg = null) => {
  if (mongoose.connection?.readyState !== 1) return [];
  const db = mongoose.connection.db;
  const cfg = resolvedCfg || await resolveStorefrontCatalogConfig(siteKeyOrDomain);
  const docs = await db.collection(cfg.catalogCollection)
    .find({ isActive: true, excludeFromMetaCatalog: { $ne: true } })
    .project({ did: 1, slug: 1, name: 1, price: 1, offerPrice: 1, sku: 1 })
    .sort({ name: 1 })
    .toArray()
    .catch(() => []);
  return docs
    .map((d) => {
      const price = Number(d.offerPrice || d.price || 0) || 0;
      const slug = String(d.slug || "").trim();
      return {
        did: String(d.did || "").trim(),
        slug,
        name: String(d.name || "").trim(),
        sku: "",
        price,
        link: slug ? `${cfg.baseUrl}/product/${slug}` : `${cfg.baseUrl}/`,
        availability: "in stock",
      };
    })
    .filter((d) => d.did);
};

// Loads all in-stock store catalog products from the live CSV feed with 5-minute per-storefront cache and DB fallback
export const loadStoreCatalogProducts = async (siteKeyOrDomain = "") => {
  const cfg = await resolveStorefrontCatalogConfig(siteKeyOrDomain);
  const cacheKey = `${cfg.catalogCollection}:${cfg.domain}`;
  const cached = catalogCacheMap.get(cacheKey);
  if (cached?.items?.length && Date.now() < cached.expiresAt) {
    return cached.items;
  }
  try {
    const res = await fetch(cfg.feedUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (res.ok) {
      const text = await res.text();
      const rows = parseCsvRows(text);
      if (rows.length > 1) {
        const headers = rows[0];
        const items = rows
          .slice(1)
          .map((cols) => mapCsvRowToProduct(headers, cols, cfg.baseUrl))
          .filter((p) => p.did && p.availability !== "out of stock");
        if (items.length) {
          catalogCacheMap.set(cacheKey, { items, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS });
          return items;
        }
      }
    }
  } catch {
  }
  const dbItems = await loadStoreCatalogFromDb(siteKeyOrDomain, cfg);
  if (dbItems.length) {
    catalogCacheMap.set(cacheKey, { items: dbItems, expiresAt: Date.now() + CATALOG_CACHE_TTL_MS });
  }
  return dbItems;
};

// Generates a deterministic SHA-256 integer in [min, max] when seeded, or crypto.randomInt otherwise
const seededNextInt = (rngState, min, max) => {
  if (max <= min) return min;
  const span = max - min + 1;
  if (!rngState.seed) return min + crypto.randomInt(0, span);
  const digest = crypto.createHash("sha256").update(`${rngState.seed}:${rngState.counter}`).digest();
  rngState.counter += 1;
  return min + (digest.readUInt32BE(0) % span);
};

// Computes total price across picked { item, quantity } entries
const calcPickedTotal = (picked) =>
  picked.reduce((acc, entry) => acc + (Number(entry.item.price) || 0) * entry.quantity, 0);

// Formats a catalog product into the public primaryProduct shape
const formatPrimaryProduct = (product, baseUrl = STORE_BASE_URL) => {
  if (!product) return null;
  return {
    did: String(product.did || ""),
    slug: String(product.slug || ""),
    name: String(product.name || ""),
    price: Number(product.price) || 0,
    link: String(product.link || `${baseUrl}/`),
  };
};

// Aligns picked combo contents so item_price * quantity sums cleanly to the real order value
const alignContentsToValue = (contents, realValue) => {
  if (!contents.length || realValue <= 0) return contents;
  if (contents.length === 1) {
    return [{ id: contents[0].id, quantity: 1, item_price: realValue }];
  }
  const totalQty = contents.reduce((acc, c) => acc + (c.quantity || 1), 0);
  if (realValue < 1000 || totalQty <= 1) {
    return [{ id: contents[0].id, quantity: 1, item_price: realValue }];
  }
  const prefix = contents.slice(0, -1).map((c) => ({ ...c, quantity: 1 }));
  const prefixSum = prefix.reduce((acc, c) => acc + c.item_price, 0);
  const last = contents[contents.length - 1];
  const remainder = Math.round((realValue - prefixSum) * 100) / 100;
  if (remainder > 0) {
    return [...prefix, { id: last.id, quantity: 1, item_price: remainder }];
  }
  return [{ id: contents[0].id, quantity: 1, item_price: realValue }];
};

// Builds a realistic 1-3 distinct product combo basket matching orderValue (or >= 1000 BDT by default)
export const buildComboCart = (pool, orderValue, orderNumber, baseUrl = STORE_BASE_URL, options = {}) => {
  const list = Array.isArray(pool) ? pool.filter((p) => p && p.did) : [];
  if (!list.length) {
    return { contents: [], contentIds: [], value: 0, numItems: 0, primaryProduct: null };
  }
  const preserveValue = Boolean(options?.preserveValue);
  const minTargetValue = options?.minTargetValue !== undefined ? Number(options.minTargetValue) : 1000;
  const rawOrderValue = Math.max(0, Number(orderValue) || 0);
  const targetValue = preserveValue && rawOrderValue > 0
    ? rawOrderValue
    : Math.max(minTargetValue, rawOrderValue || minTargetValue);
  const priced = list.filter((p) => Number(p.price) > 0);
  const candidates = priced.length ? [...priced] : [...list];
  const rngState = { seed: String(orderNumber || "").trim(), counter: 0 };
  const maxDistinct = preserveValue && targetValue < 1000 ? 1 : Math.min(3, candidates.length);
  const minDistinct = preserveValue && targetValue < 1000 ? 1 : Math.min(2, candidates.length);
  const desiredDistinct = seededNextInt(rngState, minDistinct, maxDistinct);
  const remaining = [...candidates];
  const picked = [];
  if (preserveValue && targetValue < 1000) {
    const sorted = [...remaining].sort(
      (a, b) => Math.abs((Number(a.price) || 0) - targetValue) - Math.abs((Number(b.price) || 0) - targetValue),
    );
    const topMatches = sorted.slice(0, Math.min(3, sorted.length));
    const chosen = topMatches[seededNextInt(rngState, 0, topMatches.length - 1)];
    if (chosen) {
      picked.push({ item: chosen, quantity: 1 });
    }
  } else {
    while (picked.length < desiredDistinct && remaining.length) {
      const idx = seededNextInt(rngState, 0, remaining.length - 1);
      const [chosen] = remaining.splice(idx, 1);
      picked.push({ item: chosen, quantity: 1 });
    }
    if (calcPickedTotal(picked) < targetValue && picked.length < 3 && remaining.length) {
      const deficit = targetValue - calcPickedTotal(picked);
      const sortedRemaining = [...remaining].sort(
        (a, b) => Math.abs((Number(a.price) || 0) - deficit) - Math.abs((Number(b.price) || 0) - deficit),
      );
      const topMatches = sortedRemaining.slice(0, Math.min(3, sortedRemaining.length));
      const chosen = topMatches[seededNextInt(rngState, 0, topMatches.length - 1)];
      if (chosen) {
        picked.push({ item: chosen, quantity: 1 });
      }
    }
    const pricedEntries = picked.filter((entry) => Number(entry.item.price) > 0);
    if (!preserveValue && pricedEntries.length && calcPickedTotal(picked) < targetValue) {
      const orderedForBump = [...pricedEntries].sort(
        (a, b) => (Number(b.item.price) || 0) - (Number(a.item.price) || 0),
      );
      let guard = 0;
      while (calcPickedTotal(picked) < targetValue && guard < 50) {
        const targetEntry = orderedForBump[guard % orderedForBump.length];
        targetEntry.quantity += 1;
        guard += 1;
      }
    }
  }
  const rawContents = picked.map((entry) => ({
    id: String(entry.item.did),
    quantity: entry.quantity,
    item_price: Number(entry.item.price) || 0,
  }));
  const realValue = Math.round(targetValue * 100) / 100;
  const contents = preserveValue && rawOrderValue > 0 ? alignContentsToValue(rawContents, realValue) : rawContents;
  const contentIds = contents.map((c) => c.id);
  const value = preserveValue && rawOrderValue > 0
    ? realValue
    : Math.round(calcPickedTotal(picked) * 100) / 100;
  const numItems = contents.reduce((acc, c) => acc + c.quantity, 0);
  const primaryEntry = [...picked].sort(
    (a, b) => (Number(b.item.price) || 0) * b.quantity - (Number(a.item.price) || 0) * a.quantity,
  )[0];
  return {
    contents,
    contentIds,
    value,
    numItems,
    primaryProduct: formatPrimaryProduct(primaryEntry?.item || null, baseUrl),
  };
};

// Normalizes a raw Meta CAPI user_data object while strictly stripping fbc
const sanitizeVisitorUserData = (raw) => {
  if (!raw || typeof raw !== "object") return null;
  const fbp = String(raw.fbp || "").trim();
  if (!fbp) return null;
  const cleaned = { fbp };
  if (Array.isArray(raw.external_id) && raw.external_id.length) {
    cleaned.external_id = raw.external_id.map((v) => String(v || "").trim()).filter(Boolean);
  } else if (typeof raw.external_id === "string" && raw.external_id.trim()) {
    cleaned.external_id = [raw.external_id.trim()];
  }
  if (raw.client_ip_address) {
    cleaned.client_ip_address = String(raw.client_ip_address).trim();
  }
  if (raw.client_user_agent) {
    cleaned.client_user_agent = String(raw.client_user_agent).trim();
  }
  if (Array.isArray(raw.country) && raw.country.length) {
    cleaned.country = raw.country.map((v) => String(v || "").trim()).filter(Boolean);
  } else if (typeof raw.country === "string" && raw.country.trim()) {
    cleaned.country = [raw.country.trim()];
  }
  return cleaned;
};

// Queries a single Meta CAPI event collection for organic ViewContent and AddToCart visitor profiles
const queryVisitorCollection = async (db, colName, limit) => {
  const docs = await db.collection(colName)
    .find(
      {
        eventName: { $in: ["ViewContent", "AddToCart"] },
        "requestBody.data.user_data.fbp": { $exists: true, $nin: [null, ""] },
      },
      { projection: { "requestBody.data.user_data": 1 } },
    )
    .sort({ _id: -1 })
    .limit(limit)
    .toArray()
    .catch(() => []);
  return docs
    .map((doc) => sanitizeVisitorUserData(doc?.requestBody?.data?.[0]?.user_data))
    .filter(Boolean);
};

// Loads deduplicated organic visitor user_data objects from metacapievents and Old_metacapievents with 10-minute cache
export const loadOrganicVisitorPool = async (limit = 400) => {
  const safeLimit = Math.max(1, Number(limit) || 400);
  if (
    visitorCache.items.length
    && Date.now() < visitorCache.expiresAt
    && visitorCache.limit >= safeLimit
  ) {
    return visitorCache.items.slice(0, safeLimit);
  }
  if (mongoose.connection?.readyState !== 1) return [];
  const db = mongoose.connection.db;
  const [recentVisitors, oldVisitors] = await Promise.all([
    queryVisitorCollection(db, "metacapievents", safeLimit),
    queryVisitorCollection(db, "Old_metacapievents", safeLimit),
  ]);
  const seenFbp = new Set();
  const pool = [];
  [...recentVisitors, ...oldVisitors].forEach((ud) => {
    if (pool.length >= safeLimit || seenFbp.has(ud.fbp)) return;
    seenFbp.add(ud.fbp);
    pool.push(ud);
  });
  if (pool.length) {
    visitorCache = {
      items: pool,
      expiresAt: Date.now() + VISITOR_CACHE_TTL_MS,
      limit: safeLimit,
    };
  }
  return pool;
};

// Picks a natural weighted storefront landing URL across home, shop, offers, and catalog products
export const pickOrganicLandingUrl = (catalog, baseUrl = STORE_BASE_URL) => {
  const root = String(baseUrl || STORE_BASE_URL).replace(/\/+$/, "");
  const roll = crypto.randomInt(0, 100);
  if (roll < 30) return `${root}/`;
  if (roll < 55) return `${root}/shop`;
  if (roll < 70) return `${root}/offers`;
  const list = Array.isArray(catalog) ? catalog.filter((p) => p && (p.link || p.slug)) : [];
  if (!list.length) return `${root}/shop`;
  const chosen = list[crypto.randomInt(0, list.length)];
  return chosen.link || `${root}/product/${chosen.slug}`;
};
