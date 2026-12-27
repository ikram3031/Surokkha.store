import { DirectOfferModel } from "../models/directOffer.model.js";

const CACHE_TTL_MS = 30 * 1000;
let cache = { at: 0, offers: [] };
let systemSeeded = false;

const SYSTEM_DIRECT_OFFERS = [
  {
    systemKey: "free_delivery_1000",
    name: "Free Delivery on Orders Over ৳1,000",
    isActive: true,
    discountPercent: 0,
    freeDelivery: true,
    siteWide: true,
    membersOnly: false,
    minOrderAmount: 1000,
    products: [],
    excludedProducts: [],
  },
  {
    systemKey: "member_extra_5",
    name: "Extra 5% Discount for Registered Members",
    isActive: true,
    discountPercent: 5,
    freeDelivery: false,
    siteWide: true,
    membersOnly: true,
    minOrderAmount: 0,
    products: [],
    excludedProducts: [],
  },
];

// Ensures the two built-in default Direct Offers exist in the database (idempotent, never overwrites toggle state)
export const ensureSystemDirectOffers = async () => {
  if (systemSeeded) return;
  for (const def of SYSTEM_DIRECT_OFFERS) {
    await DirectOfferModel.findOneAndUpdate(
      { systemKey: def.systemKey },
      { $setOnInsert: def },
      { upsert: true, new: false }
    );
  }
  systemSeeded = true;
};

// Validates a dashboard Direct Offer payload and returns { errors, normalized }
export const normalizeDirectOfferPayload = (body = {}) => {
  const errors = [];
  const name = String(body.name || "").trim();
  if (!name) errors.push("Name is required");

  const discountPercent = Math.max(0, Number(body.discountPercent) || 0);
  if (discountPercent > 100) errors.push("Percentage discount cannot exceed 100%");
  const freeDelivery = body.freeDelivery === true;
  if (!(discountPercent > 0) && !freeDelivery) errors.push("Give a percentage discount, free delivery, or both");

  const siteWide = body.siteWide === true;
  const sites = [...new Set((Array.isArray(body.sites) ? body.sites : []).map((s) => String(s || "").trim().toLowerCase()).filter(Boolean))];
  const minOrderAmount = Math.max(0, Number(body.minOrderAmount) || 0);
  const products = [...new Set((Array.isArray(body.products) ? body.products : []).map((id) => String(id || "").trim()).filter(Boolean))];
  const excludedProducts = [...new Set((Array.isArray(body.excludedProducts) ? body.excludedProducts : []).map((id) => String(id || "").trim()).filter(Boolean))];
  if (!siteWide && products.length === 0) errors.push("Select at least one product");

  const DAY_ONLY = /^\d{4}-\d{2}-\d{2}$/;
  const toDate = (v, endOfDay) => {
    if (!v) return null;
    const s = String(v).trim();
    return new Date(DAY_ONLY.test(s) ? `${s}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}+06:00` : s);
  };
  const validFrom = toDate(body.validFrom, false);
  const validTo = toDate(body.validTo, true);
  if ((validFrom && isNaN(validFrom)) || (validTo && isNaN(validTo))) errors.push("Invalid date");
  else if (validFrom && validTo && validTo < validFrom) errors.push("End date must be after the start date");

  return {
    errors,
    normalized: {
      name,
      isActive: body.isActive !== false,
      discountPercent,
      freeDelivery,
      siteWide,
      sites,
      membersOnly: body.membersOnly === true,
      minOrderAmount,
      validFrom,
      validTo,
      products: siteWide ? [] : products,
      excludedProducts: siteWide ? excludedProducts : [],
    },
  };
};

// Drops the cached active offers so the next storefront read sees a dashboard change in this process
export const clearDirectOfferCache = () => {
  cache = { at: 0, offers: [] };
};

// Active, in-date Direct Offers, cached briefly because every product response reads them
export const getActiveDirectOffers = async () => {
  await ensureSystemDirectOffers();
  if (Date.now() - cache.at < CACHE_TTL_MS) return cache.offers;
  const now = new Date();
  const offers = await DirectOfferModel.find({
    isActive: true,
    $and: [
      { $or: [{ validFrom: null }, { validFrom: { $lte: now } }] },
      { $or: [{ validTo: null }, { validTo: { $gte: now } }] },
    ],
  }).lean();
  cache = { at: Date.now(), offers };
  return offers;
};

// Best offer for one product id: specific Direct Offers take priority over site-wide (minOrderAmount === 0) offers
const offerFor = (offers, keys, isGroupOffer) => {
  const specific = offers.filter((o) => !o.siteWide && (o.products || []).some((id) => keys.has(id)));
  const matches = specific.length > 0
    ? specific
    : isGroupOffer
      ? []
      : offers.filter(
          (o) =>
            o.siteWide &&
            !o.membersOnly &&
            !(Number(o.minOrderAmount) > 0) &&
            !(o.excludedProducts || []).some((id) => keys.has(id)),
        );
  if (matches.length === 0) return null;
  const best = matches.reduce((a, b) => ((b.discountPercent || 0) > (a.discountPercent || 0) ? b : a));
  return {
    id: String(best._id),
    name: best.name,
    discountPercent: best.discountPercent || 0,
    freeDelivery: matches.some((o) => o.freeDelivery),
  };
};

// Checks whether a Direct Offer applies to the given storefront siteKey (empty sites means all sites)
const offerMatchesSite = (offer, siteKey) => {
  const cleanSite = String(siteKey || "").trim().toLowerCase();
  const sites = Array.isArray(offer?.sites) ? offer.sites.map((s) => String(s || "").trim().toLowerCase()).filter(Boolean) : [];
  if (!cleanSite || sites.length === 0) return true;
  return sites.includes(cleanSite);
};

// Public shape of active site-wide Direct Offers with a minimum order threshold evaluated at checkout
export const getSiteWideDirectOffers = async (siteKey = "") => {
  const offers = await getActiveDirectOffers();
  return offers
    .filter((o) => o.siteWide && offerMatchesSite(o, siteKey) && (Number(o.minOrderAmount) > 0 || o.membersOnly))
    .map((o) => ({
      id: String(o._id),
      systemKey: o.systemKey || null,
      name: o.name,
      discountPercent: Number(o.discountPercent) || 0,
      freeDelivery: Boolean(o.freeDelivery),
      membersOnly: Boolean(o.membersOnly),
      minOrderAmount: Number(o.minOrderAmount) || 0,
      excludedProducts: Array.isArray(o.excludedProducts) ? o.excludedProducts : [],
    }));
};

// Direct Offer price: the percentage comes off the regular price, and the product's own offer price is
// ignored, so a Direct Offer always shows the real price struck through. No percentage means no sale price.
const discounted = (price, percent) => {
  const regular = Number(price) || 0;
  if (!(regular > 0) || !(percent > 0)) return null;
  return Math.round(regular * (1 - percent / 100));
};

// Applies active Direct Offers to serialized storefront products: replaces offerPrice and flags free delivery
export const applyDirectOffers = async (products, siteKey = "") => {
  const list = (Array.isArray(products) ? products : [products]).filter(Boolean);
  if (list.length === 0) return products;
  const offers = (await getActiveDirectOffers()).filter((o) => offerMatchesSite(o, siteKey));
  if (offers.length === 0) return products;

  for (const p of list) {
    const keys = new Set([p.id, p._id, p.did].filter(Boolean).map(String));
    const offer = offerFor(offers, keys, Boolean(p.groupOffer));
    if (!offer) continue;
    p.directOffer = offer;
    if (offer.freeDelivery) p.freeDelivery = true;
    p.offerPrice = discounted(p.price, offer.discountPercent);
    if (Array.isArray(p.variants)) {
      p.variants = p.variants.map((v) => ({ ...v, offerPrice: discounted(v.price, offer.discountPercent) }));
    }
  }
  return products;
};
