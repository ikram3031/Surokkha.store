import { ProductEventModel, PRODUCT_EVENT_TYPES } from "../../common/models/productEvent.model.js";
import { StorefrontModel, normalizeDomain } from "../../common/models/storefront.model.js";
import { SiteConfigModel } from "../../common/models/siteConfig.model.js";
import { resolveStorefrontDomain } from "../../common/utils/storefrontPublicPayload.js";
import { extractClientIp } from "../../common/services/facebookCapi.service.js";
import { isIpExcluded } from "../../common/services/capiSettings.service.js";
import { parseUserAgent } from "../../common/helper/visitorTracking.js";
import { logger } from "../../common/config/logger.js";

const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);

const BOT_RX = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i;

// Resolves storefront site slug dynamically from request flags, payload, pageUrl, or storefront domain lookup
const resolveProductEventSite = async (req, bodySite, pageUrl) => {
  const explicit = str(req.productEventSite || bodySite || req.body?.siteKey, 60).toLowerCase();
  if (explicit) return explicit;
  const domain = resolveStorefrontDomain(req) || normalizeDomain(pageUrl);
  if (domain) {
    const storefront = await StorefrontModel.findOne({ domain }).select("slug").lean();
    if (storefront?.slug) return str(storefront.slug, 60).toLowerCase();
    const siteConfig = await SiteConfigModel.findOne({ domain }).select("slug").lean();
    if (siteConfig?.slug) return str(siteConfig.slug, 60).toLowerCase();
    return str(domain, 60) || "shop";
  }
  return "shop";
};

// Public storefront endpoint: accepts { events: [...] } or a single event and stores one row per product action
export const recordProductEvents = async (req, res) => {
  try {
    const userAgent = str(req.headers?.["user-agent"], 400);
    if (BOT_RX.test(userAgent)) return res.json({ status: "success", saved: 0 });

    const body = req.body || {};
    const raw = Array.isArray(body.events) ? body.events : [body];
    const ip = extractClientIp(req) || "";
    if (ip && await isIpExcluded(ip)) return res.json({ status: "success", saved: 0 });
    const { device, os, browser } = parseUserAgent(userAgent);
    const defaultSite = await resolveProductEventSite(req, str(body.site, 60).toLowerCase(), str(raw[0]?.pageUrl, 400));
    const domainSiteCache = new Map();

    const docs = (
      await Promise.all(
        raw.slice(0, 30).map(async (e) => {
          const itemSite = str(e?.site || e?.siteKey, 60).toLowerCase();
          let resolvedSite = itemSite || defaultSite;
          if (!itemSite && e?.pageUrl) {
            const itemDomain = normalizeDomain(e.pageUrl);
            if (itemDomain) {
              if (!domainSiteCache.has(itemDomain)) {
                domainSiteCache.set(itemDomain, await resolveProductEventSite(req, "", e.pageUrl));
              }
              resolvedSite = domainSiteCache.get(itemDomain) || defaultSite;
            }
          }
          return {
            site: resolvedSite,
            productKey: str(e?.productKey, 160),
            productName: str(e?.productName, 200),
            eventType: str(e?.eventType, 30),
            visitorId: str(e?.visitorId, 100),
            quantity: Math.max(1, Math.min(999, Number(e?.quantity) || 1)),
            value: Math.max(0, Number(e?.value) || 0),
            source: str(e?.source, 80) || "direct",
            referrer: str(e?.referrer, 300),
            pageUrl: str(e?.pageUrl, 400),
            device,
            os,
            browser,
            ipAddress: ip,
          };
        })
      )
    ).filter((d) => d.productKey && PRODUCT_EVENT_TYPES.includes(d.eventType));

    if (docs.length) await ProductEventModel.insertMany(docs, { ordered: false });
    return res.json({ status: "success", saved: docs.length });
  } catch (err) {
    logger?.warn?.(`[ProductEvent] save failed: ${err.message}`);
    return res.json({ status: "success", saved: 0 });
  }
};
