import { ProductEventModel, PRODUCT_EVENT_TYPES } from "../../common/models/productEvent.model.js";
import { normalizeDomain } from "../../common/models/siteConfig.model.js";
import { extractClientIp } from "../../common/services/facebookCapi.service.js";
import { parseUserAgent } from "../../common/helper/visitorTracking.js";
import { logger } from "../../common/config/logger.js";

const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);

const BOT_RX = /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i;

// Resolves storefront site ("store" vs "shop") from route flag, URL prefix, tenant domain, body, pageUrl, or origin/referer headers
const resolveProductEventSite = (req, bodySite, pageUrl) => {
  if (req.productEventSite === "store" || bodySite === "store") return "store";
  if (req.originalUrl?.startsWith("/store/")) return "store";
  const tenantDomain = normalizeDomain(req.headers?.["x-tenant-domain"]);
  if (tenantDomain && tenantDomain !== "surokkha.shop") return "store";
  const hint = `${req.headers?.origin || ""} ${req.headers?.referer || ""} ${pageUrl || ""}`.toLowerCase();
  if (hint.includes("plexivia")) return "store";
  return "shop";
};

// Public storefront endpoint. Accepts { events: [...] } (or a single event) and stores one row per product action.
export const recordProductEvents = async (req, res) => {
  try {
    const userAgent = str(req.headers?.["user-agent"], 400);
    if (BOT_RX.test(userAgent)) return res.json({ status: "success", saved: 0 });

    const body = req.body || {};
    const raw = Array.isArray(body.events) ? body.events : [body];
    const ip = extractClientIp(req) || "";
    const { device, os, browser } = parseUserAgent(userAgent);
    const defaultSite = resolveProductEventSite(req, str(body.site, 20).toLowerCase(), str(raw[0]?.pageUrl, 400));

    const docs = raw
      .slice(0, 30)
      .map((e) => ({
        site: resolveProductEventSite(req, str(e?.site, 20).toLowerCase(), str(e?.pageUrl, 400)) || defaultSite,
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
      }))
      .filter((d) => d.productKey && PRODUCT_EVENT_TYPES.includes(d.eventType));

    if (docs.length) await ProductEventModel.insertMany(docs, { ordered: false });
    return res.json({ status: "success", saved: docs.length });
  } catch (err) {
    logger?.warn?.(`[ProductEvent] save failed: ${err.message}`);
    // Tracking must never break the storefront
    return res.json({ status: "success", saved: 0 });
  }
};
