import { ItemModel } from "../../common/models/item.model.js";
import { CategoryModel } from "../../common/models/category.model.js";
import { logger } from "../../common/config/logger.js";
import { escapeXml } from "../../common/services/blog.service.js";
import { resolveActiveStorefrontRecord } from "../../common/utils/storefrontPublicPayload.js";

// Public origin of the store; every sitemap URL points here
const STORE_SITE_URL = String(process.env.STORE_SITE_URL || "https://surokkhastore.shop").replace(/\/+$/, "");

// Formats one <url> entry for a sitemap
const urlEntry = (siteUrl, path, lastmod) =>
  `  <url>\n    <loc>${escapeXml(`${siteUrl}${path}`)}</loc>\n    <lastmod>${new Date(lastmod || Date.now()).toISOString()}</lastmod>\n  </url>`;

// GET /store/v1/seo/sitemap-catalog.xml — active products, items, group offers and categories
export const getCatalogSitemap = async (req, res) => {
  try {
    const [activeStorefront, items, categories] = await Promise.all([
      resolveActiveStorefrontRecord(req),
      ItemModel.find({ isActive: true }).select("slug type updatedAt").lean(),
      CategoryModel.find({ isActive: { $ne: false } }).select("slug updatedAt").lean(),
    ]);
    const siteUrl = (activeStorefront?.domain ? `https://${activeStorefront.domain}` : STORE_SITE_URL).replace(/\/+$/, "");

    const seen = new Set();
    const entries = [];
    const add = (path, lastmod) => {
      if (seen.has(path)) return;
      seen.add(path);
      entries.push(urlEntry(siteUrl, path, lastmod));
    };

    categories.forEach((c) => c.slug && add(`/category/${encodeURIComponent(c.slug)}`, c.updatedAt));
    items.forEach((p) => {
      if (!p.slug) return;
      const base = p.type === "group" ? "/group-offer" : "/product";
      add(`${base}/${encodeURIComponent(p.slug)}`, p.updatedAt);
    });

    res.setHeader("Cache-Control", "public, max-age=3600");
    res
      .type("application/xml")
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join("\n")}\n</urlset>\n`);
  } catch (err) {
    logger.error({ err }, "Failed to build catalog sitemap");
    res.status(500).type("text/plain").send("Unable to build sitemap");
  }
};
