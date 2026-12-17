import { StorefrontModel, normalizeDomain } from "../models/storefront.model.js";
import { SiteConfigModel } from "../models/siteConfig.model.js";

// Resolves the target storefront domain from env lock, path params, query, or headers
export const resolveStorefrontDomain = (req, lockedDomain = "") => {
  const normalizedLock = normalizeDomain(lockedDomain);
  if (normalizedLock) return normalizedLock;

  const candidates = [
    req.params?.domain,
    req.query?.domain,
    req.headers?.["x-tenant-domain"],
    req.headers?.origin,
    req.headers?.referer,
    req.headers?.host,
  ];
  for (const candidate of candidates) {
    const normalized = normalizeDomain(candidate);
    if (normalized) return normalized;
  }
  return "";
};

// Formats a storefront or legacy site config into a backwards-compatible public payload with additive fields
export const buildPublicSiteConfigPayload = (doc, configSource = "storefronts") => {
  if (!doc || typeof doc !== "object") return null;

  const seo = doc.seo && typeof doc.seo === "object" ? doc.seo : {};
  const pixel = doc.pixel && typeof doc.pixel === "object" ? doc.pixel : {};
  const instance = doc.instance && typeof doc.instance === "object" ? doc.instance : {};

  const rawCatalogCollection = String(doc.catalogCollection || "items").trim().toLowerCase() || "items";
  const legacyCatalogCollection = rawCatalogCollection === "products" ? "products" : "items";
  const headerPromos = Array.isArray(doc.cms?.headerPromos)
    ? doc.cms.headerPromos
        .map((item) => ({
          text: String(item?.text || "").trim(),
          link: String(item?.link || "").trim(),
        }))
        .filter((item) => item.text)
    : [];

  return {
    _id: doc._id,
    name: doc.name || "",
    domain: doc.domain || "",
    slug: doc.slug || "",
    sourceType: doc.sourceType || "White Label",
    catalogCollection: legacyCatalogCollection,
    status: doc.status || "active",
    orderPrefix: doc.orderPrefix || "",
    branding: {
      primaryLogo: doc.branding?.primaryLogo || "",
      darkLogo: doc.branding?.darkLogo || "",
      favicon: doc.branding?.favicon || "",
    },
    contact: {
      email: doc.contact?.email || "",
      phone: doc.contact?.phone || "",
      whatsappNumber: doc.contact?.whatsappNumber || "",
      whatsappDefaultMessage: doc.contact?.whatsappDefaultMessage || "",
      address: doc.contact?.address || "",
      facebookUrl: doc.contact?.facebookUrl || "",
      instagramUrl: doc.contact?.instagramUrl || "",
    },
    theme: {
      colors: {
        bgDark: doc.theme?.colors?.bgDark || "",
        surface: doc.theme?.colors?.surface || "",
        card: doc.theme?.colors?.card || "",
        border: doc.theme?.colors?.border || "",
        borderLight: doc.theme?.colors?.borderLight || "",
        primary: doc.theme?.colors?.primary || "",
        accent: doc.theme?.colors?.accent || "",
        text: doc.theme?.colors?.text || "",
        muted: doc.theme?.colors?.muted || "",
      },
      fontSans: doc.theme?.fontSans || "",
      fontDisplay: doc.theme?.fontDisplay || "",
      themeColor: doc.theme?.themeColor || "",
    },
    cms: {
      announcement: doc.cms?.announcement || "",
      promoMessages: Array.isArray(doc.cms?.promoMessages) ? doc.cms.promoMessages : [],
      headerPromos,
      copyright: doc.cms?.copyright || "",
      about: doc.cms?.about || "",
    },
    slides: Array.isArray(doc.slides) ? doc.slides : [],
    seo: {
      title: seo.title || "",
      keywords: seo.keywords || "",
      description: seo.description || "",
      ogTitle: seo.ogTitle || "",
      ogDescription: seo.ogDescription || "",
      ogImage: seo.ogImage || "",
    },
    pixel: {
      pixelId: pixel.pixelId || "",
      testEventCode: pixel.testEventCode || "",
      enabled: Boolean(pixel.enabled),
    },
    seoExtended: {
      canonicalBaseUrl: seo.canonicalBaseUrl || (doc.domain ? `https://${doc.domain}` : ""),
      robotsDirective: seo.robotsDirective || "index, follow",
      robotsTxt: seo.robotsTxt || "",
      gscVerificationCode: seo.gscVerificationCode || "",
    },
    trackingConfig: {
      meta: {
        pixelId: pixel.pixelId || "",
        oldPixelId: pixel.oldPixelId || "",
        enabled: Boolean(pixel.enabled),
        enableBrowserPixel: pixel.enableBrowserPixel !== false,
        enableCapi: pixel.enableCapi !== false,
        advancedMatching: pixel.advancedMatching !== false,
      },
      tiktok: {
        pixelId: pixel.tiktokPixelId || "",
      },
    },
    storefrontMeta: {
      apiBaseUrl: instance.apiBaseUrl || "",
      domain: doc.domain || "",
      slug: doc.slug || "",
      orderPrefix: doc.orderPrefix || "",
      catalogCollection: rawCatalogCollection,
      configSource,
    },
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
};

// Queries the storefronts collection first and falls back to legacy siteconfigs when needed
export const findActivePublicSiteConfig = async (domain, allowLegacyFallback = true) => {
  const normalized = normalizeDomain(domain);
  if (!normalized) return null;

  const storefrontDoc = await StorefrontModel.findOne({ domain: normalized, status: "active" }).lean();
  if (storefrontDoc) {
    return buildPublicSiteConfigPayload(storefrontDoc, "storefronts");
  }

  if (!allowLegacyFallback) return null;

  const legacyDoc = await SiteConfigModel.findOne({ domain: normalized, status: "active" }).lean();
  if (legacyDoc) {
    return buildPublicSiteConfigPayload(legacyDoc, "siteconfigs");
  }

  return null;
};
