import { SiteConfigModel, normalizeDomain } from "../../common/models/siteConfig.model.js";

// Resolves the normalized tenant domain from query params or request headers
const resolveRequestDomain = (req) => {
  const candidates = [
    req.query?.domain,
    req.headers["x-tenant-domain"],
    req.headers.origin,
    req.headers.referer,
    req.headers.host,
  ];
  for (const candidate of candidates) {
    const normalized = normalizeDomain(candidate);
    if (normalized) return normalized;
  }
  return "";
};

// Strips private server-side credentials before exposing site config publicly
const sanitizePublicConfig = (doc) => {
  if (!doc) return null;
  const sanitized = { ...doc };
  if (sanitized.pixel && typeof sanitized.pixel === "object") {
    const { accessToken, ...publicPixel } = sanitized.pixel;
    sanitized.pixel = publicPixel;
  }
  return sanitized;
};

// Returns the active white-label site config matching the incoming request domain
export const getPublicSiteConfig = async (req, res, next) => {
  try {
    const domain = resolveRequestDomain(req);
    if (!domain) {
      return res.json({ status: "success", data: null });
    }
    const doc = await SiteConfigModel.findOne({ domain, status: "active" }).lean();
    return res.json({ status: "success", data: sanitizePublicConfig(doc) });
  } catch (error) {
    return next(error);
  }
};
