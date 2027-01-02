import mongoose from "mongoose";
import { toIntlBdPhone } from "../utils/phone.js";
import crypto from "crypto";
import { env } from "../config/env.js";
import { config as clientConfig } from "../config/index.js";
import { StoreSettingsModel } from "../models/storeSettings.model.js";
import { SiteConfigModel, normalizeDomain } from "../models/siteConfig.model.js";
import { StorefrontModel } from "../models/storefront.model.js";
import { resolveStorefrontDomain } from "../utils/storefrontPublicPayload.js";
import { MemberModel } from "../models/member.model.js";
import { ProductModel, KawaiiProductModel, StoreProductModel } from "../models/product.model.js";
import { ItemModel } from "../models/item.model.js";

// Returns the active offerPrice when positive, falling back to regular price
const resolveOfferOrBasePrice = (product) => {
  const offer = Number(product?.offerPrice);
  return Number.isFinite(offer) && offer > 0 ? offer : Number(product?.price || 0);
};
import { dispatchCapiEvent, recordCapiSkip } from "./metaCapiLog.service.js";
import { isIpExcluded } from "./capiSettings.service.js";

// Computes SHA-256 hash for CAPI user data normalization
const sha256 = (value) => {
  if (!value || typeof value !== "string") return "";
  const cleanVal = value.trim().toLowerCase();
  if (!cleanVal) return "";
  return crypto.createHash("sha256").update(cleanVal).digest("hex");
};

// Bangladeshi phone as 8801XXXXXXXXX digits for hashed matching
const normalizePhone = toIntlBdPhone;

// Meta rejects the whole event unless content_category is a string; storefront sends brand/category objects or arrays
const toCategoryString = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) return value.map(toCategoryString).filter(Boolean).join(", ");
  if (typeof value === "object") return toCategoryString(value.name || value.title || value.label || value.slug || "");
  return String(value);
};

// The store (plexivia.online) keeps its Meta Pixel in its own settings document, separate from the shop's
export const STORE_META_PIXEL_KEY = "store-meta-pixel";

// Checks explicit legacy store markers without hardcoding tenant domains
const isStoreRequest = (...sources) =>
  sources.some((s) => {
    if (!s) return false;
    if (s === "store") return true;
    if (typeof s === "object") {
      if (s.siteKey === "store" || s.metaSite === "store" || s.site === "store" || s.body?.site === "store") return true;
      if (String(s.originalUrl || s.baseUrl || "").startsWith("/store/")) return true;
    }
    return false;
  });

// Extracts the normalized tenant domain from request headers or source metadata
const extractRequestDomain = (source = null, req = null) => {
  if (req && typeof req === "object") {
    const resolved = resolveStorefrontDomain(req);
    if (resolved) return resolved;
  }
  if (source && typeof source === "object" && source !== req) {
    const resolved = resolveStorefrontDomain(source);
    if (resolved) return resolved;
  }
  const candidates = [
    source?.clientDomain,
    req?.clientDomain,
    source?.body?.eventSourceUrl,
    req?.body?.eventSourceUrl,
    typeof source === "string" && source !== "store" && source !== "shop" ? source : "",
  ];
  for (const raw of candidates) {
    const domain = normalizeDomain(raw);
    if (domain) return domain;
  }
  return "";
};

// Extracts an explicit storefront slug or site key from source or request metadata
const extractRequestSlug = (source = null, req = null) => {
  const candidates = [
    typeof source === "string" ? source : "",
    source?.siteKey,
    source?.metaSite,
    source?.site,
    req?.body?.site,
    req?.query?.site,
    req?.headers?.["x-site-key"],
  ];
  for (const raw of candidates) {
    const slug = String(raw || "").trim().toLowerCase();
    if (slug && !slug.includes(".")) return slug;
  }
  return "";
};

// Resolves the canonical site slug for MetaCapiEventModel logging
const resolveCapiSiteKey = (metaConfig = null, source = null, req = null) => {
  if (metaConfig?.siteKey) return metaConfig.siteKey;
  const slug = extractRequestSlug(source, req);
  if (slug) return slug;
  if (isStoreRequest(source, req)) return "store";
  if (metaConfig?.domain) return metaConfig.domain;
  const domain = extractRequestDomain(source, req);
  if (domain) return domain;
  return clientConfig?.clientKey || "shop";
};

// Looks up an active storefront or legacy site config with configured Meta Pixel credentials
const getSiteConfigMetaPixel = async (domain, slug = "") => {
  if (mongoose.connection?.readyState !== 1) return null;
  if (!domain && !slug) return null;
  let query = { slug, status: "active" };
  if (domain) {
    const candidateDomains = [domain];
    if (domain.startsWith("api.") || domain.startsWith("server.")) {
      const bare = domain.replace(/^(api|server)\./, "");
      if (bare) candidateDomains.push(bare);
    }
    query = { domain: { $in: candidateDomains }, status: "active" };
  }
  const storefrontDoc = await StorefrontModel.findOne(query)
    .select("pixel slug domain")
    .lean()
    .catch(() => null);
  if (storefrontDoc) {
    const pixel = storefrontDoc.pixel || {};
    const isEnabled = Boolean(pixel.enabled && pixel.pixelId && pixel.accessToken);
    return {
      pixelId: pixel.pixelId || "",
      accessToken: pixel.accessToken || "",
      testEventCode: pixel.testEventCode || "",
      isEnabled,
      enableBrowserPixel: isEnabled && pixel.enableBrowserPixel !== false,
      enableCapi: isEnabled && pixel.enableCapi !== false,
      advancedMatching: pixel.advancedMatching !== false,
      lastVerifiedAt: pixel.lastVerifiedAt || null,
      lastTestStatus: pixel.lastTestStatus || "untested",
      lastTestMessage: pixel.lastTestMessage || "",
      siteKey: storefrontDoc.slug || slug || "",
      domain: storefrontDoc.domain || domain || "",
    };
  }
  const siteDoc = await SiteConfigModel.findOne(query)
    .select("pixel slug domain")
    .lean()
    .catch(() => null);
  if (!siteDoc) return null;
  const pixel = siteDoc.pixel || {};
  const isEnabled = Boolean(pixel.enabled && pixel.pixelId && pixel.accessToken);
  return {
    pixelId: pixel.pixelId || "",
    accessToken: pixel.accessToken || "",
    testEventCode: pixel.testEventCode || "",
    isEnabled,
    enableBrowserPixel: isEnabled && pixel.enableBrowserPixel !== false,
    enableCapi: isEnabled && pixel.enableCapi !== false,
    advancedMatching: pixel.advancedMatching !== false,
    lastVerifiedAt: pixel.lastVerifiedAt || null,
    lastTestStatus: pixel.lastTestStatus || "untested",
    lastTestMessage: pixel.lastTestMessage || "",
    siteKey: siteDoc.slug || slug || "",
    domain: siteDoc.domain || domain || "",
  };
};

// Resolves the store's Meta Pixel configuration from its own settings document
export const getStoreMetaPixelConfig = async () => {
  let meta = {};
  if (mongoose.connection?.readyState === 1) {
    const doc = await StoreSettingsModel.findOne({ key: STORE_META_PIXEL_KEY }).lean().catch(() => null);
    meta = doc?.metaPixel || {};
  }
  const pixelId = meta.pixelId || env.FB_PIXEL_ID_STORE || "";
  const accessToken = meta.accessToken || env.FB_ACCESS_TOKEN_STORE || "";
  if (!pixelId || !accessToken) {
    console.warn("[Meta CAPI Config] Warning: Store Meta Pixel / CAPI credentials not configured. Event skipped.");
  }
  return {
    pixelId,
    accessToken,
    testEventCode: meta.testEventCode || env.FB_TEST_EVENT_CODE_STORE || "",
    isEnabled: meta.isEnabled ?? true,
    enableBrowserPixel: meta.enableBrowserPixel ?? true,
    enableCapi: meta.enableCapi ?? true,
    advancedMatching: meta.advancedMatching ?? true,
    lastVerifiedAt: meta.lastVerifiedAt || null,
    lastTestStatus: meta.lastTestStatus || "untested",
    lastTestMessage: meta.lastTestMessage || "",
  };
};

// Checks whether Meta Pixel tracking is explicitly disabled in clientConfig for the given domain or slug
const isMetaPixelDisabledInConfig = (domain = "", slug = "") => {
  const activeKey = String(slug || process.env.APP_SITE || "").trim().toLowerCase();
  const sites = Object.values(clientConfig?.sites || {});
  const matched =
    (domain && sites.find((s) => String(s?.domain || "").toLowerCase() === String(domain).toLowerCase())) ||
    (activeKey ? clientConfig?.sites?.[activeKey] : null);
  return matched?.metaPixel?.isEnabled === false;
};

// Resolves active Meta Pixel configuration dynamically by storefront domain/slug first, then legacy StoreSettings
export const getMetaPixelConfig = async (source = null, req = null) => {
  const domain = extractRequestDomain(source, req);
  const slug = extractRequestSlug(source, req);
  const dynamicPixel = await getSiteConfigMetaPixel(domain, slug);
  if (dynamicPixel) return dynamicPixel;

  if (isMetaPixelDisabledInConfig(domain, slug)) {
    return {
      pixelId: "",
      accessToken: "",
      testEventCode: "",
      isEnabled: false,
      enableBrowserPixel: false,
      enableCapi: false,
      advancedMatching: false,
    };
  }

  if (isStoreRequest(source, req)) {
    return getStoreMetaPixelConfig().catch((error) => {
      console.error("[Meta CAPI Config] Error resolving store Meta Pixel config:", error.message);
      return { pixelId: "", accessToken: "", testEventCode: "", isEnabled: false, enableCapi: false };
    });
  }
  try {
    let doc = null;
    if (mongoose.connection?.readyState === 1) {
      doc = await StoreSettingsModel.findOne({ key: "default" }).lean().catch(() => null);
    }
    const dbMeta = doc?.metaPixel || {};
    const dbSiteMeta = doc?.sites?.shop?.metaPixel;
    const fallbackClientMeta = clientConfig?.metaPixel || {};
    const siteConfigMeta = clientConfig?.sites?.shop?.metaPixel;

    const pixelId = dbSiteMeta?.pixelId || env.FB_PIXEL_ID_SHOP || siteConfigMeta?.pixelId || dbMeta.pixelIdShop || "";
    const accessToken = dbSiteMeta?.accessToken || env.FB_ACCESS_TOKEN_SHOP || siteConfigMeta?.accessToken || dbMeta.accessTokenShop || "";
    const testEventCode = dbSiteMeta?.testEventCode || env.FB_TEST_EVENT_CODE_SHOP || siteConfigMeta?.testEventCode || "";

    if (!pixelId || !accessToken) {
      console.warn("[Meta CAPI Config] Warning: Shop Meta Pixel / CAPI credentials not configured. Event skipped.");
    }

    return {
      pixelId,
      accessToken,
      testEventCode,
      isEnabled: dbSiteMeta?.isEnabled ?? siteConfigMeta?.isEnabled ?? dbMeta.isEnabled ?? fallbackClientMeta.isEnabled ?? true,
      enableBrowserPixel: dbSiteMeta?.enableBrowserPixel ?? siteConfigMeta?.enableBrowserPixel ?? dbMeta.enableBrowserPixel ?? fallbackClientMeta.enableBrowserPixel ?? true,
      enableCapi: dbSiteMeta?.enableCapi ?? siteConfigMeta?.enableCapi ?? dbMeta.enableCapi ?? fallbackClientMeta.enableCapi ?? true,
      advancedMatching: dbSiteMeta?.advancedMatching ?? siteConfigMeta?.advancedMatching ?? dbMeta.advancedMatching ?? fallbackClientMeta.advancedMatching ?? true,
      lastVerifiedAt: dbSiteMeta?.lastVerifiedAt || dbMeta.lastVerifiedAt || null,
      lastTestStatus: dbSiteMeta?.lastTestStatus || dbMeta.lastTestStatus || "untested",
      lastTestMessage: dbSiteMeta?.lastTestMessage || dbMeta.lastTestMessage || "",
    };
  } catch (error) {
    console.error("[Meta CAPI Config] Error resolving Meta Pixel config:", error.message);
    return {
      pixelId: env.FB_PIXEL_ID_SHOP || "",
      accessToken: env.FB_ACCESS_TOKEN_SHOP || "",
      testEventCode: env.FB_TEST_EVENT_CODE_SHOP || "",
      isEnabled: true,
      enableBrowserPixel: true,
      enableCapi: true,
      advancedMatching: true,
      lastVerifiedAt: null,
      lastTestStatus: "untested",
      lastTestMessage: "",
    };
  }
};

// Dispatches a live verification test event to Meta Graph API
export const testMetaCapiConnection = async ({ pixelId, accessToken, testEventCode = "", fbLoginId = "" }) => {
  if (!pixelId || !accessToken) {
    return {
      success: false,
      status: 400,
      message: "Pixel ID and Conversions API Access Token are required.",
    };
  }

  const endpoint = `https://graph.facebook.com/v19.0/${pixelId}/events?access_token=${accessToken}`;
  const testPayload = {
    data: [
      {
        event_name: "TestConnection",
        event_time: Math.floor(Date.now() / 1000),
        event_id: `test_${Date.now()}`,
        action_source: "website",
        user_data: {
          client_user_agent: "Flexivia-WL-Ecom/Backend-CAPI-Tester",
          external_id: [sha256(`capi-test-${pixelId}`)],
          ...(fbLoginId ? { fb_login_id: String(fbLoginId).trim() } : {}),
        },
        custom_data: {
          test: true,
          system: "WL-Ecom Admin Dashboard",
        },
      },
    ],
    ...(testEventCode ? { test_event_code: testEventCode } : {}),
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(testPayload),
    });

    const responseBody = await res.json().catch(() => ({}));

    if (!res.ok) {
      const errMsg = responseBody?.error?.message || `Meta Graph API responded with HTTP ${res.status}`;
      return {
        success: false,
        status: res.status,
        message: errMsg,
        raw: responseBody,
      };
    }

    return {
      success: true,
      status: 200,
      message: "Meta Conversions API connection verified successfully.",
      eventsReceived: responseBody?.events_received || 1,
      fbtraceId: responseBody?.fbtrace_id || "",
    };
  } catch (error) {
    return {
      success: false,
      status: 500,
      message: error.message || "Network error connecting to Meta Graph API",
    };
  }
};

// Helper to safely extract cookies from request headers or cookie parser
const getCookie = (req, name) => {
  if (req?.cookies && req.cookies[name]) return req.cookies[name];
  const cookieHeader = req?.headers?.cookie;
  if (!cookieHeader) return "";
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
};

const FBC_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

// Validates a Meta fbc value without altering its case or fbclid payload; drops malformed or expired values
const sanitizeFbc = (raw) => {
  const val = String(raw || "").trim();
  if (!val || !/^fb\.\d+\.\d+\.[^\s%]+$/.test(val)) return "";
  const parts = val.split(".");
  const ts = Number(parts[2]);
  const clickId = parts.slice(3).join(".");
  if (!Number.isFinite(ts) || Date.now() - ts > FBC_MAX_AGE_MS || ts > Date.now() + 86400000) return "";
  if (clickId.length < 10) return "";
  return val;
};

// Browser visitor id (_sk_ext_id) that the storefront pixel is initialised with. CAPI events lead with
// this same id so Meta matches each server event to its pixel twin; a known member/customer id follows.
export const resolveExternalIds = (user = {}, req = null, ...fallbacks) => {
  const visitorId =
    user?.externalId ||
    req?.body?.externalId ||
    req?.body?.external_id ||
    req?.body?.user?.externalId ||
    req?.query?.externalId ||
    req?.headers?.["x-sk-ext-id"] ||
    getCookie(req, "_sk_ext_id") ||
    "";
  const ids = [visitorId, user?.memberId, user?.did, ...fallbacks]
    .map((v) => (v == null ? "" : String(v).trim()))
    .filter(Boolean);
  return [...new Set(ids.map(sha256).filter(Boolean))];
};

// Extracts Facebook Login ID (App-Scoped User ID) from source object, req, or cookies
export const extractFbLoginId = (source = null, req = null) => {
  if (!source && !req) return "";
  let fbId = "";
  if (typeof source === "string") {
    fbId = source;
  } else if (source && typeof source === "object") {
    fbId =
      source.fb_login_id ||
      source.fbLoginId ||
      source.facebookId ||
      source.user?.fb_login_id ||
      source.user?.fbLoginId ||
      source.user?.facebookId ||
      "";
  }
  if (!fbId && req) {
    fbId =
      req.body?.fb_login_id ||
      req.body?.fbLoginId ||
      req.body?.facebookId ||
      req.query?.fb_login_id ||
      req.query?.fbLoginId ||
      req.headers?.["x-fb-login-id"] ||
      getCookie(req, "fb_login_id") ||
      getCookie(req, "_fb_login_id") ||
      getCookie(req, "fblid") ||
      "";
  }
  return String(fbId || "").trim();
};

// Extracts real client IP address (preserving native IPv6 and IPv4)
export const extractClientIp = (req) => {
  if (!req) return "";
  let ip =
    req.headers?.["cf-connecting-ip"] ||
    req.headers?.["true-client-ip"] ||
    req.headers?.["x-real-ip"] ||
    req.headers?.["x-forwarded-for"]?.split(",")?.[0]?.trim() ||
    req.socket?.remoteAddress ||
    req.ip ||
    "";

  // Clean mapped IPv4 prefixes (::ffff:192.0.2.1 -> 192.0.2.1) while preserving native IPv6 (e.g., 2400:...)
  if (ip.startsWith("::ffff:") && ip.includes(".")) {
    ip = ip.replace(/^::ffff:/, "");
  }
  return ip.trim();
};

// In-memory deduplication cache for server-side purchase events (prevents duplicate dispatches within 60s)
const recentServerPurchases = new Map();
const PURCHASE_DEDUPLICATION_WINDOW_MS = 60 * 1000;
// Meta rejects server events whose event_time is more than 7 days old
const MAX_EVENT_AGE_SEC = 7 * 24 * 60 * 60;

// When the order's Meta events happened: checkout time for abandoned checkout orders, else when it was placed
export const orderEventTime = (order) => {
  const ms = new Date(order?.leadAt || order?.createdAt || Date.now()).getTime();
  return Math.floor((Number.isFinite(ms) ? ms : Date.now()) / 1000);
};

// Sends server-side Purchase event to Meta Conversions API asynchronously
export const sendServerPurchaseEvent = async (order, req = null, options = {}) => {
  const eventName = options.eventName || "Purchase";
  const eventIdPrefix = options.eventIdPrefix || "";
  const actionSource = options.actionSource || "website";
  try {
    // Strictly prevent in-store walk-in counter sales or manual orders from being sent to Meta CAPI
    const isInstore =
      order?.orderType === "instore" ||
      req?.body?.orderType === "instore" ||
      String(order?.orderNumber || "").startsWith("IS") ||
      String(order?.billingInfo?.email || "").includes("instore@");

    if (isInstore) {
      return;
    }

    const resolvedOrderNumber = String(order?.orderNumber || order?.orderId || order?._id || "").trim();
    if (!resolvedOrderNumber) {
      return;
    }

    // Server-side idempotent deduplication guard
    const now = Date.now();
    for (const [key, timestamp] of recentServerPurchases.entries()) {
      if (now - timestamp > PURCHASE_DEDUPLICATION_WINDOW_MS) {
        recentServerPurchases.delete(key);
      }
    }

    const dedupKey = `${eventName}:${resolvedOrderNumber}`;
    if (recentServerPurchases.has(dedupKey)) {
      console.log(`[Meta CAPI Server] Deduplication guard: ${eventName} event for order ${resolvedOrderNumber} was already dispatched recently. Skipping.`);
      return;
    }
    recentServerPurchases.set(dedupKey, now);

    const eventId = `${eventIdPrefix}${resolvedOrderNumber}`;
    const metaConfig = await getMetaPixelConfig(order, req);
    const site = resolveCapiSiteKey(metaConfig, order, req);
    const { pixelId, accessToken, testEventCode, advancedMatching } = metaConfig;
    const skipBase = { eventName, eventId, orderNumber: resolvedOrderNumber, site, pixelId: pixelId || "" };
    const nowSec = Math.floor(now / 1000);
    const eventTime = Math.min(Number(options.eventTime) || nowSec, nowSec);

    if (nowSec - eventTime > MAX_EVENT_AGE_SEC) {
      await recordCapiSkip({ ...skipBase, reason: `The ${eventName} event time is more than 7 days old, so Meta would reject it.` });
      return;
    }

    if (!metaConfig.isEnabled || !metaConfig.enableCapi) {
      await recordCapiSkip({ ...skipBase, reason: `Conversions API is turned off for the ${site} pixel in Settings → Meta Pixel.` });
      return;
    }

    if (!pixelId || !accessToken) {
      await recordCapiSkip({ ...skipBase, reason: `The ${site} pixel ID or access token is missing in Settings → Meta Pixel.`, alert: true });
      return;
    }

    const customer = order.billingInfo || order.shippingInfo || {};
    const nameParts = (customer.fullName || req?.body?.billingInfo?.fullName || req?.body?.fullName || "").trim().split(" ");
    const firstName = nameParts[0] || "";
    const lastName = nameParts.slice(1).join(" ") || "";

    const tracking = order.tracking || {};
    const clientIp = extractClientIp(req) || tracking.ipAddress || "";
    const clientUserAgent = req?.headers?.["user-agent"] || tracking.userAgent || "";

    const fbp = req?.body?.fbp || req?.query?.fbp || getCookie(req, "_fbp") || tracking.fbp || "";
    const fbc = sanitizeFbc(req?.body?.fbc || req?.query?.fbc || getCookie(req, "_fbc") || tracking.fbc || "");
    const fbLoginId = extractFbLoginId(order, req);

    const rawEmail = (
      customer.email ||
      order.email ||
      order.customerEmail ||
      order.billingInfo?.email ||
      order.shippingInfo?.email ||
      req?.body?.billingInfo?.email ||
      req?.body?.shippingInfo?.email ||
      req?.body?.email ||
      req?.body?.customerEmail ||
      ""
    ).trim();

    const rawPhone = (
      customer.phone ||
      order.phone ||
      order.customerPhone ||
      order.billingInfo?.phone ||
      order.shippingInfo?.phone ||
      req?.body?.billingInfo?.phone ||
      req?.body?.shippingInfo?.phone ||
      req?.body?.phone ||
      ""
    );

    const userData = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      // Meta Conversions API Rule: User Agent must be paired with Client IP Address
      ...(clientIp && clientUserAgent ? { client_user_agent: clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(fbLoginId ? { fb_login_id: fbLoginId } : {}),
    };
    const externalIds = resolveExternalIds(
      { externalId: order.externalId || tracking.visitorId },
      req,
      order.member,
      order.customerDid,
      order.orderNumber || order._id,
    );
    if (externalIds.length) userData.external_id = externalIds;

    if (advancedMatching) {
      const hashedEmail = sha256(rawEmail);
      const normalizedPhoneNum = normalizePhone(rawPhone);
      const hashedPhone = sha256(normalizedPhoneNum);
      const hashedFn = sha256(firstName);
      const hashedLn = sha256(lastName);

      const rawCity = (
        customer.city ||
        customer.district ||
        customer.thana ||
        req?.body?.billingInfo?.city ||
        req?.body?.billingInfo?.district ||
        "dhaka"
      );
      const hashedCity = sha256(rawCity);

      const rawState = (
        customer.state ||
        customer.division ||
        customer.district ||
        req?.body?.billingInfo?.state ||
        req?.body?.billingInfo?.division ||
        req?.body?.billingInfo?.district ||
        req?.body?.state ||
        req?.body?.division ||
        req?.body?.district ||
        "dhaka"
      );
      const hashedState = sha256(rawState);

      const rawZip = customer.zip || req?.body?.billingInfo?.zip || "";
      const hashedCountry = sha256("bd");

      if (hashedEmail) userData.em = [hashedEmail];
      if (hashedPhone) userData.ph = [hashedPhone];
      if (hashedFn) userData.fn = [hashedFn];
      if (hashedLn) userData.ln = [hashedLn];
      if (hashedCity) userData.ct = [hashedCity];
      if (hashedState) userData.st = [hashedState];
      if (rawZip) userData.zp = [sha256(rawZip)];
      if (hashedCountry) userData.country = [hashedCountry];

      // Attempt to enrich ge (gender) and db (date of birth) from linked member record or req.body
      try {
        const memberId = order.member || req?.body?.memberId || req?.body?.member || null;
        const memberEmail = rawEmail || "";

        // Prefer req.body signals (passed from storefront at checkout time)
        const rawGender = (req?.body?.gender || req?.body?.gen || "").toLowerCase().trim();
        const rawDob = req?.body?.dob || req?.body?.dateOfBirth || req?.body?.db || "";

        let resolvedGender = rawGender;
        let resolvedDob = rawDob;

        // If not in req.body, try member database lookup
        if (mongoose.connection?.readyState === 1 && (!resolvedGender || !resolvedDob || !userData.fb_login_id) && (memberId || memberEmail)) {
          const query = memberId
            ? { _id: memberId }
            : { email: memberEmail.toLowerCase() };
          const memberDoc = await MemberModel.findOne(query).select("gender dob dateOfBirth fbLoginId facebookId").lean().catch(() => null);
          if (memberDoc) {
            if (!userData.fb_login_id && (memberDoc.fbLoginId || memberDoc.facebookId)) {
              userData.fb_login_id = String(memberDoc.fbLoginId || memberDoc.facebookId).trim();
            }
            if (!resolvedGender && memberDoc.gender) resolvedGender = String(memberDoc.gender).toLowerCase().trim();
            if (!resolvedDob && (memberDoc.dob || memberDoc.dateOfBirth)) {
              resolvedDob = memberDoc.dob || memberDoc.dateOfBirth;
            }
          }
        }

        // ge: normalize to "m" or "f" for Meta CAPI
        if (resolvedGender) {
          const genderNorm = resolvedGender.startsWith("m") ? "m" : resolvedGender.startsWith("f") ? "f" : "";
          if (genderNorm) userData.ge = [sha256(genderNorm)];
        }

        // db: normalize to YYYYMMDD for Meta CAPI
        if (resolvedDob) {
          const dobStr = String(resolvedDob).replace(/\D/g, "");
          if (dobStr.length === 8) {
            // Already YYYYMMDD
            userData.db = [sha256(dobStr)];
          } else {
            const dobDate = new Date(resolvedDob);
            if (!isNaN(dobDate.getTime())) {
              const y = dobDate.getFullYear();
              const m = String(dobDate.getMonth() + 1).padStart(2, "0");
              const d = String(dobDate.getDate()).padStart(2, "0");
              userData.db = [sha256(`${y}${m}${d}`)];
            }
          }
        }
      } catch (_enrichErr) {
        // Non-fatal: skip ge/db enrichment if lookup fails
      }

    }

    const items = Array.isArray(order.items) ? order.items : [];

    if (items.length === 0) {
      await recordCapiSkip({ ...skipBase, reason: "The order has no product lines to report." });
      return;
    }
    const productDids = items.map((i) => i.productDid).filter(Boolean);
    const productSkus = items.map((i) => i.sku).filter(Boolean);
    const productNames = items.map((i) => i.name).filter(Boolean);
    const validMongoIds = items
      .flatMap((i) => [i.productId, i.itemId])
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    let dbProducts = [];
    if (mongoose.connection?.readyState === 1) {
      const productQuery = {
        $or: [
          ...(validMongoIds.length ? [{ _id: { $in: validMongoIds } }] : []),
          ...(productDids.length ? [{ did: { $in: productDids } }, { slug: { $in: productDids } }] : []),
          ...(productSkus.length ? [{ sku: { $in: productSkus } }] : []),
          ...(productNames.length ? [{ name: { $in: productNames } }] : []),
        ],
      };
      const [prods, plexiProds, storeProds, sharedItems] = await Promise.all([
        ProductModel.find(productQuery, 'slug did _id sku name').lean().catch(() => []),
        KawaiiProductModel.find(productQuery, 'slug did _id sku name').lean().catch(() => []),
        StoreProductModel.find(productQuery, 'slug did _id sku name').lean().catch(() => []),
        ItemModel.find(productQuery, 'slug did _id sku name').lean().catch(() => []),
      ]);
      dbProducts = [...(prods || []), ...(plexiProds || []), ...(storeProds || []), ...(sharedItems || [])];
    }

    const dbMap = new Map();
    dbProducts.forEach((p) => {
      if (p._id) dbMap.set(String(p._id), p);
      if (p.did) dbMap.set(p.did, p);
      if (p.slug) dbMap.set(p.slug, p);
      if (p.sku) dbMap.set(p.sku, p);
      if (p.name) dbMap.set(p.name, p);
    });

    const shippingFee = Number(order.totals?.shippingFee ?? order.shippingTotalAmount ?? 0) || 0;
    const discountAmount = Math.max(0, Number(order.discountTotalAmount ?? order.totals?.discount ?? 0) || 0);
    const rawSubtotal =
      order.totals?.subtotal != null
        ? Number(order.totals.subtotal) || 0
        : Math.max(0, (Number(order.totals?.total ?? order.total ?? order.totalAmount ?? 0) || 0) - shippingFee);
    const orderTotalAmount =
      order.totals?.subtotal != null ? Math.max(0, rawSubtotal - discountAmount) : rawSubtotal;
    const hasNetScaling = discountAmount > 0 && rawSubtotal > 0;
    const netRatio = hasNetScaling ? orderTotalAmount / rawSubtotal : 1;

    const contents = items
      .map((item) => {
        const matched =
          dbMap.get(item.productDid) ||
          dbMap.get(String(item.productId || "")) ||
          dbMap.get(String(item.itemId || "")) ||
          dbMap.get(item.sku) ||
          dbMap.get(item.name);
        const resolvedId = String(
          matched?.did ||
          item.productDid ||
          (matched?._id ? String(matched._id) : "") ||
          item.productId ||
          item.itemId ||
          item.sku ||
          ""
        ).trim();
        const unitPrice = Number(item.unitPrice || 0);
        return {
          id: resolvedId,
          quantity: item.quantity || 1,
          item_price: hasNetScaling ? Math.round(unitPrice * netRatio * 100) / 100 : unitPrice,
        };
      })
      .filter((c) => c.id);

    const contentIds = [...new Set(contents.map((c) => c.id).filter(Boolean))];

    const customData = {
      currency: "BDT",
      value: orderTotalAmount,
      content_type: "product",
      contents,
      content_ids: contentIds,
      num_items: items.reduce((acc, i) => acc + (i.quantity || 1), 0),
      order_id: resolvedOrderNumber,
    };

    const resolveEventSourceUrl = () => {
      if (options.eventSourcePath) {
        const base = String(tracking.pageUrl || clientConfig?.sites?.[site]?.storefrontUrl || "").trim();
        if (base) {
          try {
            return `${new URL(base).origin}${options.eventSourcePath}`;
          } catch {
            return `${base.replace(/\/+$/, "")}${options.eventSourcePath}`;
          }
        }
      }
      return req?.body?.eventSourceUrl || req?.headers?.referer || req?.headers?.origin || tracking.pageUrl || clientConfig?.sites?.[site]?.storefrontUrl || undefined;
    };

    const eventPayload = {
      event_name: eventName,
      event_time: eventTime,
      event_id: eventId,
      action_source: actionSource,
      event_source_url: resolveEventSourceUrl(),
      user_data: userData,
      custom_data: customData,
    };
    if (!eventPayload.event_source_url) delete eventPayload.event_source_url;

    const requestBody = {
      data: [eventPayload],
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    dispatchCapiEvent({ eventName, eventId, orderNumber: resolvedOrderNumber, site, pixelId, accessToken, requestBody }).catch((err) =>
      console.warn(`[Meta CAPI Server] ${eventName} dispatch exception:`, err.message),
    );
  } catch (err) {
    console.warn("[Meta CAPI Server] Request builder exception:", err.message);
    await recordCapiSkip({
      eventName,
      eventId: `${eventIdPrefix}${order?.orderNumber || ""}`,
      orderNumber: String(order?.orderNumber || ""),
      site: resolveCapiSiteKey(null, order, req),
      reason: `The event could not be built: ${err.message}`,
      alert: true,
    }).catch(() => null);
  }
};

// Event a new order sends to Meta when it is placed: Lead if its page set setNewOrderAsLead, else Purchase
export const sendServerOrderPlacedEvent = (order, req = null) => {
  if (!order) return;
  if (!order.setNewOrderAsLead) return sendServerPurchaseEvent(order, req);
  return sendServerPurchaseEvent(order, req, { eventName: "Lead", eventTime: orderEventTime(order) });
};

export const sendServerConfirmedPurchaseEvent = (order) => {
  if (!order?.setNewOrderAsLead) return;
  return sendServerPurchaseEvent(order, null, {
    eventName: "Purchase",
    eventTime: orderEventTime(order),
    eventSourcePath: "/checkout",
  });
};

// Sends server-side ViewContent event to Meta Conversions API asynchronously with IPv6 preservation
export const sendServerViewContentEvent = async ({
  product,
  req = null,
  eventId = "",
  eventSourceUrl = "",
  user = {},
}) => {
  try {
    const metaConfig = await getMetaPixelConfig(req || eventSourceUrl);

    if (!metaConfig.isEnabled || !metaConfig.enableCapi) {
      return;
    }

    const { pixelId, accessToken, testEventCode, advancedMatching } = metaConfig;

    if (!pixelId || !accessToken) {
      return;
    }

    const clientIp = extractClientIp(req);
    const clientUserAgent = req?.headers?.["user-agent"] || "";
    const fbp = req?.body?.fbp || req?.query?.fbp || getCookie(req, "_fbp") || "";
    const fbc = sanitizeFbc(req?.body?.fbc || req?.query?.fbc || getCookie(req, "_fbc") || "");
    const fbLoginId = extractFbLoginId(user, req);

    const userData = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      ...(clientIp && clientUserAgent ? { client_user_agent: clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(fbLoginId ? { fb_login_id: fbLoginId } : {}),
    };
    const externalIds = resolveExternalIds(user, req);
    if (externalIds.length) userData.external_id = externalIds;

    if (advancedMatching && user) {
      const email = user.email || "";
      const phone = user.phone || "";
      if (email) userData.em = [sha256(email)];
      if (phone) userData.ph = [sha256(normalizePhone(phone))];

      const name = (user.name || user.fullName || "").trim();
      if (name) {
        const parts = name.split(/\s+/);
        if (parts[0]) userData.fn = [sha256(parts[0])];
        if (parts.length > 1) userData.ln = [sha256(parts.slice(1).join(" "))];
      } else {
        if (user.fn) userData.fn = [sha256(user.fn)];
        if (user.ln) userData.ln = [sha256(user.ln)];
      }

      if (user.city || user.district) userData.ct = [sha256(user.city || user.district)];
      if (user.state || user.division || user.district) userData.st = [sha256(user.state || user.division || user.district)];
      userData.country = [sha256("bd")];
    }

    const price = resolveOfferOrBasePrice(product);
    const productId = String(product?.did || product?._id || product?.id || "");
    const category = toCategoryString(product?.category);

    const contentIds = [...new Set([
      product?.did,
      product?._id ? String(product._id) : "",
      product?.id ? String(product.id) : "",
    ].filter(Boolean))];

    const customData = {
      currency: "BDT",
      value: price,
      content_name: "Item 1",
      content_category: category,
      content_ids: contentIds.length ? contentIds : (productId ? [productId] : []),
      content_type: "product",
      contents: productId
        ? [
            {
              id: String(product?.did || productId),
              quantity: 1,
              item_price: price,
            },
          ]
        : [],
    };

    const eventPayload = {
      event_name: "ViewContent",
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId || `view_${productId}_${Date.now()}`,
      action_source: "website",
      ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
      user_data: userData,
      custom_data: customData,
    };

    const requestBody = {
      data: [eventPayload],
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    const site = resolveCapiSiteKey(metaConfig, req || eventSourceUrl, req);
    dispatchCapiEvent({
      eventName: "ViewContent",
      eventId: eventPayload.event_id,
      orderNumber: "",
      site,
      pixelId,
      accessToken,
      requestBody,
    }).catch((err) => {
      console.warn("[Meta CAPI ViewContent] Dispatch error:", err.message);
    });
  } catch (err) {
    console.warn("[Meta CAPI ViewContent] Request builder exception:", err.message);
  }
};

// Sends server-side AddToCart event to Meta Conversions API using product.did as canonical content_id
export const sendServerAddToCartEvent = async ({
  product,
  quantity = 1,
  currency = "BDT",
  req = null,
  eventId = "",
  eventSourceUrl = "",
  user = {},
}) => {
  try {
    const metaConfig = await getMetaPixelConfig(req || eventSourceUrl);

    if (!metaConfig.isEnabled || !metaConfig.enableCapi) {
      return;
    }

    const { pixelId, accessToken, testEventCode, advancedMatching } = metaConfig;

    if (!pixelId || !accessToken) {
      return;
    }

    const clientIp = extractClientIp(req);
    const clientUserAgent = req?.headers?.["user-agent"] || "";
    const fbp = req?.body?.fbp || req?.query?.fbp || getCookie(req, "_fbp") || "";
    const fbc = sanitizeFbc(req?.body?.fbc || req?.query?.fbc || getCookie(req, "_fbc") || "");
    const fbLoginId = extractFbLoginId(user, req);

    const userData = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      ...(clientIp && clientUserAgent ? { client_user_agent: clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(fbLoginId ? { fb_login_id: fbLoginId } : {}),
    };
    const externalIds = resolveExternalIds(user, req);
    if (externalIds.length) userData.external_id = externalIds;

    if (advancedMatching && user) {
      const email = user.email || "";
      const phone = user.phone || "";
      if (email) userData.em = [sha256(email)];
      if (phone) userData.ph = [sha256(normalizePhone(phone))];

      const name = (user.name || user.fullName || "").trim();
      if (name) {
        const parts = name.split(/\s+/);
        if (parts[0]) userData.fn = [sha256(parts[0])];
        if (parts.length > 1) userData.ln = [sha256(parts.slice(1).join(" "))];
      } else {
        if (user.fn) userData.fn = [sha256(user.fn)];
        if (user.ln) userData.ln = [sha256(user.ln)];
      }

      if (user.city || user.district) userData.ct = [sha256(user.city || user.district)];
      if (user.state || user.division || user.district) userData.st = [sha256(user.state || user.division || user.district)];
      userData.country = [sha256("bd")];
    }

    const price = resolveOfferOrBasePrice(product);
    const productId = String(product?.did || product?._id || product?.id || "");
    const productName = product?.name || "";
    const category = toCategoryString(product?.category);
    const qty = Number(quantity || 1);

    const atcContentIds = [...new Set([
      product?.did,
      product?._id ? String(product._id) : "",
      product?.id ? String(product.id) : "",
    ].filter(Boolean))];

    const customData = {
      currency,
      value: price * qty,
      content_name: "Item 1",
      content_category: category,
      content_ids: atcContentIds.length ? atcContentIds : (productId ? [productId] : []),
      content_type: "product",
      contents: productId
        ? [
            {
              id: String(product?.did || productId),
              quantity: qty,
              item_price: price,
            },
          ]
        : [],
      num_items: qty,
    };

    const eventPayload = {
      event_name: "AddToCart",
      event_time: Math.floor(Date.now() / 1000),
      event_id: eventId || `atc_${productId}_${Date.now()}`,
      action_source: "website",
      ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
      user_data: userData,
      custom_data: customData,
    };

    const requestBody = {
      data: [eventPayload],
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    const site = resolveCapiSiteKey(metaConfig, req || eventSourceUrl, req);
    dispatchCapiEvent({
      eventName: "AddToCart",
      eventId: eventPayload.event_id,
      orderNumber: "",
      site,
      pixelId,
      accessToken,
      requestBody,
    }).catch((err) => {
      console.warn("[Meta CAPI AddToCart] Dispatch error:", err.message);
    });
  } catch (err) {
    console.warn("[Meta CAPI AddToCart] Request builder exception:", err.message);
  }
};

// Replaces any content_name in customData with generic Item 1..N labels
const sanitizeCapiCustomData = (customData) => {
  if (!customData || typeof customData !== "object") return customData;
  const sanitized = { ...customData };
  if ("content_name" in sanitized && sanitized.content_name) {
    const count = Array.isArray(sanitized.contents) && sanitized.contents.length > 0
      ? sanitized.contents.length
      : Array.isArray(sanitized.content_ids) && sanitized.content_ids.length > 0
        ? sanitized.content_ids.length
        : 1;
    sanitized.content_name = Array.from({ length: count }, (_, idx) => `Item ${idx + 1}`).join(", ");
  }
  return sanitized;
};

// Sends a server-side checkout funnel event to Meta Conversions API
const sendServerCheckoutFunnelEvent = async ({ eventName = 'InitiateCheckout', customData, req = null, eventId = '', eventSourceUrl = '', user = {} }) => {
  try {
    const metaConfig = await getMetaPixelConfig(req || eventSourceUrl);
    if (!metaConfig.isEnabled || !metaConfig.enableCapi) return;
    const { pixelId, accessToken, testEventCode, advancedMatching } = metaConfig;
    if (!pixelId || !accessToken) return;

    const clientIp = extractClientIp(req);
    const clientUserAgent = req?.headers?.['user-agent'] || '';
    const fbp = req?.body?.fbp || req?.query?.fbp || getCookie(req, '_fbp') || '';
    const fbc = sanitizeFbc(req?.body?.fbc || req?.query?.fbc || getCookie(req, '_fbc') || '');
    const fbLoginId = extractFbLoginId(user, req);

    const userData = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      ...(clientIp && clientUserAgent ? { client_user_agent: clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(fbLoginId ? { fb_login_id: fbLoginId } : {}),
    };
    const externalIds = resolveExternalIds(user, req);
    if (externalIds.length) userData.external_id = externalIds;

    if (advancedMatching && user) {
      const email = user.email || '';
      const phone = user.phone || '';
      if (email) userData.em = [sha256(email)];
      if (phone) userData.ph = [sha256(normalizePhone(phone))];

      const name = (user.name || user.fullName || '').trim();
      if (name) {
        const parts = name.split(/\s+/);
        if (parts[0]) userData.fn = [sha256(parts[0])];
        if (parts.length > 1) userData.ln = [sha256(parts.slice(1).join(' '))];
      } else {
        if (user.fn) userData.fn = [sha256(user.fn)];
        if (user.ln) userData.ln = [sha256(user.ln)];
      }

      if (user.city || user.district) userData.ct = [sha256(user.city || user.district)];
      if (user.state || user.division || user.district) userData.st = [sha256(user.state || user.division || user.district)];
      userData.country = [sha256('bd')];
    }

    const resolvedEventId = eventId || `${eventName.toLowerCase()}_${Date.now()}`;
    const eventData = [
      {
        event_name: eventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
        event_id: resolvedEventId,
        user_data: userData,
        custom_data: sanitizeCapiCustomData(customData),
      },
    ];

    const payload = {
      data: eventData,
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    const site = resolveCapiSiteKey(metaConfig, req || eventSourceUrl, req);
    dispatchCapiEvent({
      eventName,
      eventId: resolvedEventId,
      orderNumber: '',
      site,
      pixelId,
      accessToken,
      requestBody: payload,
    }).catch((err) => {
      console.warn(`[Meta CAPI ${eventName}] Dispatch error:`, err.message);
    });
  } catch (err) {
    console.warn(`[Meta CAPI ${eventName}] Request builder exception:`, err.message);
  }
};

// Sends server-side PageView event to Meta Conversions API
export const sendServerPageViewEvent = (params = {}) => sendServerCheckoutFunnelEvent({ ...params, eventName: 'PageView' });

// Sends server-side InitiateCheckout event to Meta Conversions API
export const sendServerInitiateCheckoutEvent = (params = {}) => sendServerCheckoutFunnelEvent({ ...params, eventName: 'InitiateCheckout' });

// Sends server-side Lead event to Meta Conversions API
export const sendServerLeadEvent = (params = {}) => sendServerCheckoutFunnelEvent({ ...params, eventName: 'Lead' });

// Sends server-side AddPaymentInfo event to Meta Conversions API
export const sendServerAddPaymentInfoEvent = async ({ customData, req = null, eventId = '', eventSourceUrl = '', user = {} }) => {
  try {
    const metaConfig = await getMetaPixelConfig(req || eventSourceUrl);
    if (!metaConfig.isEnabled || !metaConfig.enableCapi) return;
    const { pixelId, accessToken, testEventCode, advancedMatching } = metaConfig;
    if (!pixelId || !accessToken) return;

    const clientIp = extractClientIp(req);
    const clientUserAgent = req?.headers?.['user-agent'] || '';
    const fbp = req?.body?.fbp || req?.query?.fbp || getCookie(req, '_fbp') || '';
    const fbc = sanitizeFbc(req?.body?.fbc || req?.query?.fbc || getCookie(req, '_fbc') || '');
    const fbLoginId = extractFbLoginId(user, req);

    const userData = {
      ...(clientIp ? { client_ip_address: clientIp } : {}),
      ...(clientIp && clientUserAgent ? { client_user_agent: clientUserAgent } : {}),
      ...(fbp ? { fbp } : {}),
      ...(fbc ? { fbc } : {}),
      ...(fbLoginId ? { fb_login_id: fbLoginId } : {}),
    };
    const externalIds = resolveExternalIds(user, req);
    if (externalIds.length) userData.external_id = externalIds;

    if (advancedMatching && user) {
      const email = user.email || '';
      const phone = user.phone || '';
      if (email) userData.em = [sha256(email)];
      if (phone) userData.ph = [sha256(normalizePhone(phone))];

      const name = (user.name || user.fullName || '').trim();
      if (name) {
        const parts = name.split(/\s+/);
        if (parts[0]) userData.fn = [sha256(parts[0])];
        if (parts.length > 1) userData.ln = [sha256(parts.slice(1).join(' '))];
      } else {
        if (user.fn) userData.fn = [sha256(user.fn)];
        if (user.ln) userData.ln = [sha256(user.ln)];
      }

      if (user.city || user.district) userData.ct = [sha256(user.city || user.district)];
      if (user.state || user.division || user.district) userData.st = [sha256(user.state || user.division || user.district)];
      userData.country = [sha256('bd')];
    }

    const resolvedEventId = eventId || `addpaymentinfo_${Date.now()}`;
    const eventData = [
      {
        event_name: 'AddPaymentInfo',
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'website',
        ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
        event_id: resolvedEventId,
        user_data: userData,
        custom_data: sanitizeCapiCustomData(customData),
      },
    ];

    const payload = {
      data: eventData,
      ...(testEventCode ? { test_event_code: testEventCode } : {}),
    };

    const site = resolveCapiSiteKey(metaConfig, req || eventSourceUrl, req);
    dispatchCapiEvent({
      eventName: 'AddPaymentInfo',
      eventId: resolvedEventId,
      orderNumber: '',
      site,
      pixelId,
      accessToken,
      requestBody: payload,
    }).catch((err) => {
      console.warn('[Meta CAPI AddPaymentInfo] Dispatch error:', err.message);
    });
  } catch (err) {
    console.warn('[Meta CAPI AddPaymentInfo] Request builder exception:', err.message);
  }
};

// Broadcasts a custom "Fake Order" CAPI event to every active storefront pixel with CAPI enabled
export const sendFakeOrderCapiEventToAllSites = async ({
  orderNumber = "",
  phone = "",
  email = "",
  fullName = "",
  city = "",
  state = "",
  ipAddress = "",
  userAgent = "",
  fbp = "",
  fbc = "",
  value = 0,
  source = "order",
} = {}) => {
  try {
    if (mongoose.connection?.readyState !== 1) return;
    const storefronts = await StorefrontModel.find({
      status: "active",
      "pixel.enabled": true,
      "pixel.enableCapi": { $ne: false },
      "pixel.pixelId": { $exists: true, $ne: "" },
      "pixel.accessToken": { $exists: true, $ne: "" },
    })
      .select("slug domain pixel")
      .lean();

    if (!storefronts.length) return;

    const cleanPhone = normalizePhone(String(phone || "").trim());
    const cleanEmail = String(email || "").trim().toLowerCase();
    const nameParts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    const userData = {
      country: [sha256("bd")],
      ...(ipAddress ? { client_ip_address: String(ipAddress).trim() } : {}),
      ...(ipAddress && userAgent ? { client_user_agent: String(userAgent).trim() } : {}),
      ...(fbp ? { fbp: String(fbp).trim() } : {}),
      ...(fbc ? { fbc: String(fbc).trim() } : {}),
      ...(cleanPhone ? { ph: [sha256(cleanPhone)] } : {}),
      ...(cleanEmail && cleanEmail.includes("@") ? { em: [sha256(cleanEmail)] } : {}),
      ...(nameParts[0] ? { fn: [sha256(nameParts[0])] } : {}),
      ...(nameParts.length > 1 ? { ln: [sha256(nameParts.slice(1).join(" "))] } : {}),
      ...(city ? { ct: [sha256(String(city))] } : {}),
      ...(state ? { st: [sha256(String(state))] } : {}),
    };

    const refKey = String(orderNumber || cleanPhone || cleanEmail || crypto.randomBytes(4).toString("hex"));
    const nowSec = Math.floor(Date.now() / 1000);
    const numValue = Math.max(0, Number(value) || 0);

    await Promise.all(
      storefronts.map((sf) => {
        const pixelId = String(sf.pixel?.pixelId || "").trim();
        const accessToken = String(sf.pixel?.accessToken || "").trim();
        const testEventCode = String(sf.pixel?.testEventCode || "").trim();
        const site = String(sf.slug || sf.domain || "").trim().toLowerCase();
        const eventId = `fake_order_${site}_${refKey}_${nowSec}`;
        const eventSourceUrl = sf.domain ? `https://${sf.domain}/checkout` : "";
        const requestBody = {
          data: [
            {
              event_name: "Fake Order",
              event_time: nowSec,
              event_id: eventId,
              action_source: "website",
              ...(eventSourceUrl ? { event_source_url: eventSourceUrl } : {}),
              user_data: userData,
              custom_data: {
                currency: "BDT",
                value: numValue,
                source,
                ...(orderNumber ? { order_id: String(orderNumber) } : {}),
              },
            },
          ],
          ...(testEventCode ? { test_event_code: testEventCode } : {}),
        };
        return dispatchCapiEvent({
          eventName: "Fake Order",
          eventId,
          orderNumber: String(orderNumber || ""),
          site,
          pixelId,
          accessToken,
          requestBody,
        }).catch((err) => console.warn(`[Meta CAPI Fake Order] ${site} dispatch error:`, err.message));
      }),
    );
  } catch (err) {
    console.warn("[Meta CAPI Fake Order] Broadcast exception:", err.message);
  }
};
