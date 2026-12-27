import { config } from "../../common/config/index.js";
import { ItemModel } from "../../common/models/item.model.js";
import {
  attachBrandNames,
  serializeProduct,
  buildProductFilter,
  buildProductSort,
  parsePagination,
} from "../../common/utils/productUtils.js";
import { applyDirectOffers } from "../../common/utils/directOffer.js";
import { resolveActiveStorefrontRecord, resolveStorefrontSiteKey } from "../../common/utils/storefrontPublicPayload.js";
import { getMetaCatalogCsv as getProductsMetaCatalogCsv } from "./ProductsController.js";

// Lists items matching filter, pagination, and sorting criteria for storefront customers
export const listItems = async (req, res, next) => {
  try {
    const method = (req.method || "GET").toUpperCase();

    const queryOptions = method === "POST" ? req.body : req.query;
    const filter = await buildProductFilter(queryOptions);
    // Shoppers only see active ones; trashed (isActive false) stay hidden
    filter.isActive = true;
    // The items collection lists what can be bought right now: out of stock and preorder stay off the
    // storefront until the stock status changes. A caller that asks for a status keeps its own filter.
    if (!filter.stockStatus) filter.stockStatus = "instock";
    // Group products (combos) are dashboard-only for now
    filter.$and = [...(filter.$and || []), { type: { $ne: "combo" } }];
    const sort = buildProductSort(queryOptions);
    const { limit, skip } = parsePagination(queryOptions);

    const items = await ItemModel.find(filter)
      .select("-stockItem -extraStock -stockQty -variants.stockItem -variants.extraStock -variants.stockQty -createdBy -updatedBy")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("categories")
      .lean();

    const count = await ItemModel.countDocuments(filter);

    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const siteKey = await resolveStorefrontSiteKey(req);

    res.json({
      status: "success",
      data: await applyDirectOffers(await attachBrandNames(items.map((p) => serializeProduct(p, "en", "item"))), siteKey),
      pagination: {
        total: count,
        limit,
        skip,
      },
    });
  } catch (err) {
    next(err);
  }
};

// Retrieves a single item details by MongoDB ObjectId, DID, or slug
export const getSingleItem = async (req, res, next) => {
  try {
    const identifier = req.params.identifier;
    const isObjectId = typeof identifier === "string" && /^[0-9a-fA-F]{24}$/.test(identifier);
    const filter = isObjectId
      ? { $or: [{ _id: identifier }, { slug: identifier }, { did: identifier }] }
      : { $or: [{ slug: identifier }, { did: identifier }] };
    filter.isActive = true;
    filter.type = { $ne: "combo" };

    const item = await ItemModel.findOne(filter)
      .select("-stockItem -extraStock -stockQty -variants.stockItem -variants.extraStock -variants.stockQty -createdBy -updatedBy")
      .populate("categories")
      .lean();

    if (!item) {
      res.status(404).json({ status: "error", message: "Item not found" });
      return;
    }

    res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");

    const siteKey = await resolveStorefrontSiteKey(req);

    res.json({
      status: "success",
      data: await applyDirectOffers(await attachBrandNames(serializeProduct(item, "en", "item")), siteKey),
    });
  } catch (err) {
    next(err);
  }
};

// Dynamically generates and returns a CSV file for Meta Commerce Manager Catalog Feed
export const getMetaCatalogCsv = async (req, res, next) => {
  try {
    if (String(req.query?.collection || '').toLowerCase() !== 'items') {
      const delegatedReq = Object.create(req, {
        query: {
          value: { ...(req.query || {}), site: req.query?.site || 'store' },
          enumerable: true,
        },
      });
      return getProductsMetaCatalogCsv(delegatedReq, res, next);
    }

    const items = await ItemModel.find({
      isActive: true,
      excludeFromMetaCatalog: { $ne: true },
      type: { $ne: "combo" }
    })
      .populate("categories")
      .lean();
    
    // Set headers for CSV download
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'inline; filename="meta_catalog_feed.csv"');
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');

    // Define CSV header matching Facebook/Meta requirements
    const headers = [
      'id', 'title', 'description', 'availability', 'condition',
      'link', 'image_link', 'brand', 'price', 'google_product_category',
      'fb_product_category', 'product_type', 'quantity_to_sell_on_facebook',
      'sale_price', 'sale_price_effective_date', 'item_group_id', 'gender',
      'color', 'size', 'age_group', 'material', 'pattern', 'shipping',
      'shipping_weight', 'custom_label_0', 'custom_label_1', 'custom_label_2',
      'custom_label_3', 'custom_label_4', 'offer_disclaimer', 'offer_disclaimer_url',
      'video[0].url', 'video[0].tag[0]', 'gtin', 'product_tags[0]', 'product_tags[1]', 'style[0]'
    ];
    
    let csvData = headers.join(',') + '\n';
    
    const storefrontDoc = await resolveActiveStorefrontRecord(req);
    const pathLower = (req.path || '').toLowerCase();
    const querySite = (req.query?.site || req.query?.siteKey || '').toLowerCase().trim();
    const targetSite =
      querySite ||
      String(storefrontDoc?.slug || '').toLowerCase().trim() ||
      (pathLower.includes('-shop') ? 'ssh' : 'sst');

    const siteConfig =
      config.sites?.[targetSite] ||
      Object.values(config.sites || {}).find((s) => String(s?.key || '').toLowerCase() === targetSite) ||
      null;
    const storefrontUrl = storefrontDoc?.domain ? `https://${storefrontDoc.domain}` : '';
    const defaultSiteUrl = config.storefrontUrl || 'https://surokkha.shop';
    const baseSiteUrl = (
      storefrontUrl ||
      siteConfig?.url ||
      siteConfig?.storefrontUrl ||
      (siteConfig?.domain ? `https://${siteConfig.domain}` : defaultSiteUrl)
    ).replace(/\/$/, '');
    const brandName = storefrontDoc?.name || siteConfig?.name || config.brandName || 'Surokkha';
    const isShopRoute = targetSite === 'ssh' || targetSite === 'shop';

    // Construct rows
    items.forEach((p) => {
      const id = p.did || String(p._id);
      const title = p.name ? p.name.replace(/"/g, '""') : '';
      const cleanDesc = (p.description || '').replace(/<[^>]*>/g, '').replace(/"/g, '""').trim();
      const description = cleanDesc ? `"${cleanDesc}"` : '""';
      // An explicit in-stock status wins over an untracked stock amount of 0
      const isOut = p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || (p.stockStatus !== 'instock' && p.type === 'simple' && p.stockAmount === 0);
      const availability = isOut ? 'out of stock' : 'in stock';
      const condition = 'new';
      
      // Resolve category slug safely from populated categories or category field
      let rawCatSlug = 'combo';
      if (Array.isArray(p.categories) && p.categories.length > 0 && p.categories[0]) {
        rawCatSlug = p.categories[0].slug || p.categories[0].name || rawCatSlug;
      } else if (p.category && typeof p.category === 'object') {
        rawCatSlug = p.category.slug || p.category.name || rawCatSlug;
      } else if (typeof p.category === 'string' && p.category.trim()) {
        rawCatSlug = p.category.trim();
      }

      const catSlug = String(rawCatSlug || 'combo')
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, '')
        .replace(/[\s_-]+/g, '-');

      const link = isShopRoute
        ? `${baseSiteUrl}/shop/${catSlug || 'combo'}/${p.slug}`
        : `${baseSiteUrl}/product/${p.slug}`;
      const rawImg = p.imageUrl || p.featuredImage || (Array.isArray(p.gallery) && p.gallery.length > 0 ? p.gallery[0] : '');
      const apiBase = (config.apiBaseUrl || 'https://api.' + (config.domain || 'plexivia.online')).replace(/\/$/, '');
      const imageLink = rawImg ? (rawImg.startsWith('http') ? rawImg : `${apiBase}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`) : '';
      
      let numPrice = 0;
      let numOfferPrice = null;

      if (p.type === 'variant' && Array.isArray(p.variants) && p.variants.length > 0) {
        const firstVariant = p.variants[0];
        numPrice = Number(firstVariant.price || 0);
        if (firstVariant.offerPrice != null && Number(firstVariant.offerPrice) > 0 && Number(firstVariant.offerPrice) < numPrice) {
          numOfferPrice = Number(firstVariant.offerPrice);
        }
      } else {
        numPrice = Number(p.price || p.regularPrice || 0);
        if (p.offerPrice != null && Number(p.offerPrice) > 0 && Number(p.offerPrice) < numPrice) {
          numOfferPrice = Number(p.offerPrice);
        }
      }

      const price = `${numPrice.toFixed(2)} BDT`;
      const salePrice = numOfferPrice ? `${numOfferPrice.toFixed(2)} BDT` : '';
      const quantity = p.stockAmount && p.stockAmount > 0 ? p.stockAmount : (p.stock && p.stock > 0 ? p.stock : 150);
      const rawCategoryName =
        (Array.isArray(p.categories) && p.categories.length > 0 && p.categories[0]?.name) ||
        (p.category && typeof p.category === 'object' && p.category.name) ||
        (typeof p.category === 'string' && p.category.trim()) ||
        'Product';
      const productType = `"${String(rawCategoryName).replace(/"/g, '""')}"`;
      const gender = 'unisex';
      const ageGroup = '';
      const googleProductCategory = isShopRoute ? '"Health & Beauty > Personal Care"' : '';
      const fbProductCategory = isShopRoute ? '"health & beauty > personal care"' : '';
      
      const row = [
        id,
        `"${title}"`,
        description,
        availability,
        condition,
        link,
        imageLink,
        `"${brandName}"`,
        price,
        googleProductCategory,
        fbProductCategory,
        productType,
        quantity,
        salePrice,
        '',
        '',
        gender,
        '',
        '',
        ageGroup,
        '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', ''
      ];
      
      csvData += row.join(',') + '\n';
    });
    
    res.send(csvData);
  } catch (err) {
    next(err);
  }
};
