import { CMSContentModel } from "../../common/models/cmsContent.model.js";
import { env } from "../../common/config/env.js";
import { getStoreMetaPixelConfig } from "../../common/services/facebookCapi.service.js";
import {
  findActivePublicSiteConfig,
  resolveStorefrontDomain,
} from "../../common/utils/storefrontPublicPayload.js";

// Resolves public browser pixel settings for the store without exposing server CAPI credentials
const getPublicStorePixel = async () => {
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
    const domain = resolveStorefrontDomain(req, env.STOREFRONT_DOMAIN);
    const [sectionBgDoc, storefrontConfig] = await Promise.all([
      CMSContentModel.findOne({
        type: "section-bg",
        page: "home",
        site: "store",
        isActive: true,
      })
        .sort({ updatedAt: -1 })
        .select("items updatedAt")
        .lean(),
      domain ? findActivePublicSiteConfig(domain, false).catch(() => null) : Promise.resolve(null),
    ]);

    const metaPixel = storefrontConfig
      ? resolveStorefrontPublicPixel(storefrontConfig)
      : await getPublicStorePixel();

    const sectionBackgrounds = Object.fromEntries(
      (sectionBgDoc?.items || [])
        .filter((i) => i.isActive !== false && i.badge && i.image)
        .map((i) => [i.badge, i.image])
    );

    const cacheControl =
      env.NODE_ENV === "production" ? "public, max-age=60" : "no-store";
    res.set("Cache-Control", cacheControl);
    res.json({
      status: "success",
      data: {
        cms: { sectionBackgrounds },
        metaPixel,
        storefrontConfig,
      },
    });
  } catch {
    res.status(500).json({ status: "error", message: "Unable to load site config" });
  }
};
