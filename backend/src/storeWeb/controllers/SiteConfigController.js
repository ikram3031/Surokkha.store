import { CMSContentModel } from "../../common/models/cmsContent.model.js";
import { env } from "../../common/config/env.js";
import { config as clientConfig } from "../../common/config/index.js";
import { extractClientIp, getStoreMetaPixelConfig } from "../../common/services/facebookCapi.service.js";
import { isIpExcluded } from "../../common/services/capiSettings.service.js";
import {
  findActivePublicSiteConfig,
  resolveStorefrontDomain,
} from "../../common/utils/storefrontPublicPayload.js";

// Checks whether browser/CAPI pixel tracking is explicitly disabled for this domain or APP_SITE
const isPixelDisabledForSite = (domain = "") => {
  const activeKey = String(process.env.APP_SITE || "").trim().toLowerCase();
  const sites = Object.values(clientConfig?.sites || {});
  const matched =
    sites.find((s) => domain && String(s?.domain || "").toLowerCase() === String(domain).toLowerCase()) ||
    (activeKey ? clientConfig?.sites?.[activeKey] : null);
  return matched?.metaPixel?.isEnabled === false;
};

// Resolves public browser pixel settings for the store without exposing server CAPI credentials
const getPublicStorePixel = async (domain = "") => {
  if (isPixelDisabledForSite(domain)) {
    return { pixelId: "", enabled: false };
  }
  try {
    const meta = await getStoreMetaPixelConfig();
    const enabled = meta.isEnabled !== false && meta.enableBrowserPixel !== false;
    return { pixelId: enabled ? meta.pixelId || "" : "", enabled };
  } catch {
    return null;
  }
};

// Extracts public browser pixel fields from an authoritative storefronts document
const resolveStorefrontPublicPixel = (storefrontConfig) => {
  const meta = storefrontConfig?.trackingConfig?.meta;
  if (meta) {
    const enabled = Boolean(meta.enabled) && meta.enableBrowserPixel !== false;
    return { pixelId: enabled ? meta.pixelId || "" : "", enabled };
  }
  const enabled = Boolean(storefrontConfig?.pixel?.enabled);
  return { pixelId: enabled ? storefrontConfig?.pixel?.pixelId || "" : "", enabled };
};

// Serves legacy CMS and pixel payload alongside additive per-domain storefrontConfig data
export const getSiteConfig = async (req, res) => {
  try {
    const domain = resolveStorefrontDomain(req);
    const [storefrontConfig, excluded] = await Promise.all([
      domain ? findActivePublicSiteConfig(domain, true).catch(() => null) : Promise.resolve(null),
      isIpExcluded(extractClientIp(req)).catch(() => false),
    ]);
    const cmsSiteKey = storefrontConfig?.slug || "store";
    const sectionBgDoc = await CMSContentModel.findOne({
      type: "section-bg",
      page: "home",
      site: cmsSiteKey,
      isActive: true,
    })
      .sort({ updatedAt: -1 })
      .select("items updatedAt")
      .lean();

    const metaPixel = storefrontConfig
      ? resolveStorefrontPublicPixel(storefrontConfig)
      : await getPublicStorePixel(domain);

    const sectionBackgrounds = Object.fromEntries(
      (sectionBgDoc?.items || [])
        .filter((i) => i.isActive !== false && i.badge && i.image)
        .map((i) => [i.badge, i.image])
    );

    const finalStorefrontConfig =
      storefrontConfig && excluded ? { ...storefrontConfig, excludeMetaTracking: true } : storefrontConfig;

    const cacheControl =
      excluded || env.NODE_ENV !== "production" ? "no-store" : "public, max-age=60";
    res.set("Cache-Control", cacheControl);
    res.json({
      status: "success",
      data: {
        cms: { sectionBackgrounds },
        metaPixel,
        storefrontConfig: finalStorefrontConfig,
        excludeMetaTracking: excluded,
      },
    });
  } catch {
    res.status(500).json({ status: "error", message: "Unable to load site config" });
  }
};
