import { StorefrontModel, normalizeDomain } from "../models/storefront.model.js";
import { SiteConfigModel } from "../models/siteConfig.model.js";
import { config as clientConfig } from "../config/index.js";
import { PRODUCT_COLLECTION_MODELS, getProductModelByCollection } from "../models/product.model.js";

const SUPPORTED_PUBLIC_COLLECTIONS = new Set(["items", "products", "kawaii_products", "store_products"]);

// Resolves the target storefront domain from path params, query, or headers
export const resolveStorefrontDomain = (req) => {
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
  const publicCatalogCollection = SUPPORTED_PUBLIC_COLLECTIONS.has(rawCatalogCollection)
    ? rawCatalogCollection
    : "items";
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
    catalogCollection: publicCatalogCollection,
    status: doc.status || "active",
    orderPrefix: doc.orderPrefix || "",
    branding: {
      primaryLogo: doc.branding?.primaryLogo || "",
      darkLogo: doc.branding?.darkLogo || "",
      invoiceLogo: doc.branding?.invoiceLogo || "",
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
      copyrightBn: doc.cms?.copyrightBn || "",
      about: doc.cms?.about || "",
      aboutBn: doc.cms?.aboutBn || "",
      journal: doc.cms?.journal && typeof doc.cms.journal === "object" ? doc.cms.journal : {},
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

  const candidateDomains = [normalized];
  if (normalized.startsWith("api.") || normalized.startsWith("server.")) {
    const bareDomain = normalized.replace(/^(api|server)\./, "");
    if (bareDomain) candidateDomains.push(bareDomain);
  }

  const storefrontDoc = await StorefrontModel.findOne({ domain: { $in: candidateDomains }, status: "active" }).lean();
  if (storefrontDoc) {
    return buildPublicSiteConfigPayload(storefrontDoc, "storefronts");
  }

  if (!allowLegacyFallback) return null;

  const legacyDoc = await SiteConfigModel.findOne({ domain: { $in: candidateDomains }, status: "active" }).lean();
  if (legacyDoc) {
    return buildPublicSiteConfigPayload(legacyDoc, "siteconfigs");
  }

  const configSites = Object.values(clientConfig?.sites || {});
  const matchedConfig = configSites.find((site) =>
    candidateDomains.includes(normalizeDomain(site?.domain))
  );
  if (matchedConfig) {
    return buildPublicSiteConfigPayload(
      {
        name: matchedConfig.name || "",
        domain: matchedConfig.domain || "",
        slug: matchedConfig.slug || matchedConfig.key || "",
        catalogCollection: matchedConfig.catalogCollection || "items",
        status: "active",
        orderPrefix: matchedConfig.orderPrefix || "",
        contact: { email: matchedConfig.supportEmail || "" },
        pixel: {
          pixelId: matchedConfig.metaPixel?.pixelId || "",
          enabled: Boolean(matchedConfig.metaPixel?.isEnabled),
          enableBrowserPixel: matchedConfig.metaPixel?.enableBrowserPixel !== false,
          enableCapi: matchedConfig.metaPixel?.enableCapi !== false,
          advancedMatching: matchedConfig.metaPixel?.advancedMatching !== false,
        },
        instance: { apiBaseUrl: matchedConfig.apiBaseUrl || "" },
      },
      "clientConfig"
    );
  }

  return null;
};

// Resolves the configured catalog collection name for an incoming storefront request
export const resolveStorefrontCatalogCollection = async (req) => {
  const explicitCollection = String(
    req?.productCollection || req?.query?.collection || req?.body?.collection || ""
  )
    .trim()
    .toLowerCase();
  if (PRODUCT_COLLECTION_MODELS[explicitCollection]) {
    return explicitCollection;
  }

  const domain = resolveStorefrontDomain(req);
  if (!domain) {
    return "products";
  }

  const candidateDomains = [domain];
  if (domain.startsWith("api.") || domain.startsWith("server.")) {
    const bareDomain = domain.replace(/^(api|server)\./, "");
    if (bareDomain) candidateDomains.push(bareDomain);
  }

  const storefrontDoc = await StorefrontModel.findOne({
    domain: { $in: candidateDomains },
    status: "active",
  })
    .select("catalogCollection")
    .lean();

  if (storefrontDoc?.catalogCollection) {
    return String(storefrontDoc.catalogCollection).trim().toLowerCase();
  }

  const legacyDoc = await SiteConfigModel.findOne({
    domain: { $in: candidateDomains },
    status: "active",
  })
    .select("catalogCollection")
    .lean();

  if (legacyDoc?.catalogCollection) {
    return String(legacyDoc.catalogCollection).trim().toLowerCase();
  }

  const configSites = Object.values(clientConfig?.sites || {});
  const matchedConfig = configSites.find((site) =>
    candidateDomains.includes(normalizeDomain(site?.domain))
  );
  if (matchedConfig?.catalogCollection) {
    return String(matchedConfig.catalogCollection).trim().toLowerCase();
  }

  return "products";
};

// Resolves the Mongoose product model matching the active storefront's catalog collection
export const resolveStorefrontProductModel = async (req) => {
  const collectionName = await resolveStorefrontCatalogCollection(req);
  return getProductModelByCollection(collectionName);
};

// Builds a MongoDB query filter matching siteKey with safe fallback for legacy docs without siteKey
export const buildSiteKeyFilter = (siteKey) => {
  const clean = String(siteKey || "").trim().toLowerCase();
  if (!clean) return {};
  return {
    $or: [
      { siteKey: clean },
      { siteKey: { $exists: false } },
      { siteKey: null },
      { siteKey: "" },
    ],
  };
};

// Resolves active storefront record dynamically by explicit slug, domain, or request headers
export const resolveActiveStorefrontRecord = async (req, explicitSiteKey = "") => {
  const candidateKey = String(
    explicitSiteKey ||
      req?.body?.siteKey ||
      req?.query?.siteKey ||
      req?.query?.site ||
      req?.headers?.["x-site-key"] ||
      ""
  )
    .trim()
    .toLowerCase();

  if (candidateKey) {
    const bySlug =
      (await StorefrontModel.findOne({ slug: candidateKey, status: "active" }).lean()) ||
      (await SiteConfigModel.findOne({ slug: candidateKey, status: "active" }).lean());
    if (bySlug) return bySlug;
  }

  const domain = resolveStorefrontDomain(req);
  if (!domain) return null;

  const candidateDomains = [domain];
  if (domain.startsWith("api.") || domain.startsWith("server.")) {
    const bareDomain = domain.replace(/^(api|server)\./, "");
    if (bareDomain) candidateDomains.push(bareDomain);
  }

  return (
    (await StorefrontModel.findOne({ domain: { $in: candidateDomains }, status: "active" }).lean()) ||
    (await SiteConfigModel.findOne({ domain: { $in: candidateDomains }, status: "active" }).lean()) ||
    Object.values(clientConfig?.sites || {}).find((site) =>
      candidateDomains.includes(normalizeDomain(site?.domain))
    ) ||
    null
  );
};

// Resolves the canonical siteKey slug for an incoming request or explicit siteKey
export const resolveStorefrontSiteKey = async (req, explicitSiteKey = "") => {
  const candidateKey = String(
    explicitSiteKey ||
      req?.body?.siteKey ||
      req?.query?.siteKey ||
      req?.query?.site ||
      req?.headers?.["x-site-key"] ||
      ""
  )
    .trim()
    .toLowerCase();
  if (candidateKey) return candidateKey;

  const storefrontDoc = await resolveActiveStorefrontRecord(req);
  return String(storefrontDoc?.slug || "").trim().toLowerCase();
};
