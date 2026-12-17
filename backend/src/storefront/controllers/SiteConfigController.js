import { env } from "../../common/config/env.js";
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
    const payload = await findActivePublicSiteConfig(domain, true);
    res.set("Cache-Control", env.NODE_ENV === "production" ? "public, max-age=60" : "no-store");
    return res.json({ status: "success", data: payload });
  } catch (error) {
    return next(error);
  }
};
