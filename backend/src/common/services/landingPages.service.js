import { StoreSettingsModel } from "../models/storeSettings.model.js";

export const DEFAULT_LANDING_PAGES = [
  {
    slug: "offer",
    name: "Offer Landing",
    path: "/offer",
    site: "both",
    description: "Main single-page tiered-discount offer funnel used by Meta campaigns.",
    isActive: true,
    hasTieredDiscount: true,
    discountTiers: [
      { minAmount: 400, discountPercent: 16 },
      { minAmount: 800, discountPercent: 24 },
      { minAmount: 1200, discountPercent: 32 },
    ],
    badgeText: "",
    heroTitle: "",
    heroSubtitle: "",
  },
  {
    slug: "flash-sale",
    name: "Flash Sale Landing",
    path: "/flash-sale",
    site: "shop",
    description: "Dynamic 3-tier Flash Sale landing page grouped by live product discount percentages.",
    isActive: true,
    hasTieredDiscount: false,
    discountTiers: [],
    badgeText: "",
    heroTitle: "Flat Discount 32%",
    heroSubtitle: "বিজয়ের আনন্দ দ্বিগুণ করুন সুরক্ষার সাথে",
  },
  {
    slug: "combo-offer",
    name: "Combo Offer Landing",
    path: "/combo-offer",
    site: "both",
    description: "Dedicated All-in-One 30 Pcs combo pack sales landing page.",
    isActive: true,
    hasTieredDiscount: false,
    discountTiers: [],
    badgeText: "",
    heroTitle: "",
    heroSubtitle: "",
  },
  {
    slug: "special-offer",
    name: "Special Offer Landing",
    path: "/special-offer",
    site: "shop",
    description: "Standalone promotional special-offer landing page.",
    isActive: true,
    hasTieredDiscount: false,
    discountTiers: [],
    badgeText: "",
    heroTitle: "",
    heroSubtitle: "",
  },
];

// Normalizes and sorts discount tiers while ensuring valid numeric thresholds
const normalizeTiers = (tiers) => {
  if (!Array.isArray(tiers)) return [];
  return tiers
    .map((t) => ({
      minAmount: Math.max(0, Math.round(Number(t?.minAmount ?? t?.min ?? 0) || 0)),
      discountPercent: Math.min(100, Math.max(0, Math.round(Number(t?.discountPercent ?? t?.off ?? 0) || 0))),
    }))
    .filter((t) => t.minAmount > 0 && t.discountPercent > 0)
    .sort((a, b) => a.minAmount - b.minAmount);
};

// Merges stored landing page rows with defaults so newly added landing pages always appear
const mergeWithDefaults = (stored = []) => {
  const bySlug = new Map();
  for (const item of stored) {
    if (item?.slug) bySlug.set(String(item.slug).toLowerCase(), item);
  }
  const merged = DEFAULT_LANDING_PAGES.map((def) => {
    const existing = bySlug.get(def.slug);
    if (!existing) return { ...def, discountTiers: def.discountTiers.map((t) => ({ ...t })) };
    bySlug.delete(def.slug);
    const existingTiers = Array.isArray(existing.discountTiers) && existing.discountTiers.length
      ? normalizeTiers(existing.discountTiers)
      : def.discountTiers.map((t) => ({ ...t }));
    return {
      slug: def.slug,
      name: existing.name || def.name,
      path: existing.path || def.path,
      site: existing.site || def.site,
      description: existing.description ?? def.description,
      isActive: existing.isActive !== undefined ? Boolean(existing.isActive) : def.isActive,
      hasTieredDiscount: existing.hasTieredDiscount !== undefined ? Boolean(existing.hasTieredDiscount) : def.hasTieredDiscount,
      discountTiers: def.hasTieredDiscount || existing.hasTieredDiscount ? existingTiers : [],
      badgeText: existing.badgeText ?? def.badgeText,
      heroTitle: existing.heroTitle ?? def.heroTitle,
      heroSubtitle: existing.heroSubtitle ?? def.heroSubtitle,
    };
  });
  for (const extra of bySlug.values()) {
    merged.push({
      slug: String(extra.slug).toLowerCase(),
      name: extra.name || extra.slug,
      path: extra.path || `/${extra.slug}`,
      site: extra.site || "shop",
      description: extra.description || "",
      isActive: extra.isActive !== false,
      hasTieredDiscount: Boolean(extra.hasTieredDiscount),
      discountTiers: normalizeTiers(extra.discountTiers),
      badgeText: extra.badgeText || "",
      heroTitle: extra.heroTitle || "",
      heroSubtitle: extra.heroSubtitle || "",
    });
  }
  return merged;
};

// Loads landing page configs from MongoDB and seeds defaults into StoreSettings if missing
export const getLandingPagesConfig = async () => {
  const doc = await StoreSettingsModel.findOne({ key: "default" }).lean();
  const stored = Array.isArray(doc?.landingPages) ? doc.landingPages : [];
  const merged = mergeWithDefaults(stored);
  if (stored.length < merged.length) {
    await StoreSettingsModel.findOneAndUpdate(
      { key: "default" },
      { $set: { landingPages: merged } },
      { upsert: true, new: true }
    );
  }
  return merged;
};

// Returns a single public landing page configuration by slug
export const getPublicLandingPageBySlug = async (slug) => {
  const normalized = String(slug || "").trim().toLowerCase();
  const all = await getLandingPagesConfig();
  return all.find((item) => item.slug === normalized) || null;
};

// Updates a specific landing page's configuration and persists it to MongoDB
export const updateLandingPageConfig = async (slug, payload = {}, userId = null) => {
  const normalized = String(slug || "").trim().toLowerCase();
  const current = await getLandingPagesConfig();
  const idx = current.findIndex((item) => item.slug === normalized);
  if (idx === -1) return null;

  const target = current[idx];
  const nextTiers =
    payload.discountTiers !== undefined
      ? normalizeTiers(payload.discountTiers)
      : target.discountTiers;

  const updatedItem = {
    ...target,
    name: typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : target.name,
    description: typeof payload.description === "string" ? payload.description.trim() : target.description,
    isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : target.isActive,
    hasTieredDiscount:
      payload.hasTieredDiscount !== undefined ? Boolean(payload.hasTieredDiscount) : target.hasTieredDiscount,
    discountTiers: nextTiers,
    badgeText: typeof payload.badgeText === "string" ? payload.badgeText.trim() : target.badgeText,
    heroTitle: typeof payload.heroTitle === "string" ? payload.heroTitle.trim() : target.heroTitle,
    heroSubtitle: typeof payload.heroSubtitle === "string" ? payload.heroSubtitle.trim() : target.heroSubtitle,
  };

  const nextList = [...current];
  nextList[idx] = updatedItem;

  await StoreSettingsModel.findOneAndUpdate(
    { key: "default" },
    { $set: { landingPages: nextList, updatedBy: userId } },
    { upsert: true, new: true }
  );

  return { item: updatedItem, landingPages: nextList };
};
