import { env } from "../../common/config/env.js";
import { extractClientIp } from "../../common/services/facebookCapi.service.js";
import { isIpExcluded } from "../../common/services/capiSettings.service.js";
import {
  findActivePublicSiteConfig,
  resolveStorefrontDomain,
} from "../../common/utils/storefrontPublicPayload.js";

// Returns the active public site config for an individual domain from storefronts with legacy fallback
export const getPublicSiteConfig = async (req, res, next) => {
  try {
    const domain = resolveStorefrontDomain(req, env.STOREFRONT_DOMAIN);
    if (!domain) {
      return res.json({ status: "success", data: null });
    }
    const [payload, excluded] = await Promise.all([
      findActivePublicSiteConfig(domain, true),
      isIpExcluded(extractClientIp(req)),
    ]);
    const finalPayload = payload && excluded ? { ...payload, excludeMetaTracking: true } : payload;
    res.set("Cache-Control", excluded || env.NODE_ENV !== "production" ? "no-store" : "public, max-age=60");
    return res.json({ status: "success", data: finalPayload });
  } catch (error) {
    return next(error);
  }
};
