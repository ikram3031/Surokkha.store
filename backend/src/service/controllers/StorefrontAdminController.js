import fs from "fs";
import path from "path";
import multer from "multer";
import mongoose from "mongoose";
import { StorefrontModel, normalizeDomain } from "../../common/models/storefront.model.js";
import { MetaCapiEventModel } from "../../common/models/metaCapiEvent.model.js";
import { testMetaCapiConnection } from "../../common/services/facebookCapi.service.js";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "storefronts");

const FIELD_MAP = {
  primaryLogo: "branding.primaryLogo",
  darkLogo: "branding.darkLogo",
  invoiceLogo: "branding.invoiceLogo",
  favicon: "branding.favicon",
  ogImage: "seo.ogImage",
};

const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".ico", ".avif"]);

const UPDATABLE_FIELDS = [
  "name",
  "domain",
  "slug",
  "sourceType",
  "catalogCollection",
  "status",
  "orderPrefix",
  "branding",
  "contact",
  "theme",
  "cms",
  "slides",
  "seo",
  "pixel",
  "instance",
];

// Resolves multer disk storage destination for storefront branding and slide assets
const resolveUploadDestination = (_req, _file, cb) => {
  fs.promises
    .mkdir(UPLOAD_DIR, { recursive: true })
    .then(() => cb(null, UPLOAD_DIR))
    .catch((err) => cb(err));
};

// Generates a sanitized unique filename for uploaded storefront assets
const resolveUploadFilename = (req, file, cb) => {
  const rawExt = path.extname(file.originalname || "").toLowerCase();
  const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".png";
  const baseName =
    path
      .basename(file.originalname || "asset", rawExt)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "asset";
  const prefix = String(req.params?.id || "storefront").replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "site";
  cb(null, `${prefix}-${baseName}-${Date.now()}${ext}`);
};

const storage = multer.diskStorage({
  destination: resolveUploadDestination,
  filename: resolveUploadFilename,
});

export const uploadStorefrontAssetMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single("file");

// Converts an arbitrary string into a lowercase URL-safe slug
const slugify = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

// Escapes special regular expression characters in search terms
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Checks whether a route parameter is a valid MongoDB ObjectId
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Normalizes an optional public backend API URL for a storefront instance
const normalizeApiBaseUrl = (value) => String(value || "").trim().replace(/\/+$/, "");

// Extracts whitelisted storefront fields from the request body
const buildPayload = (body = {}) => {
  const payload = {};
  for (const key of UPDATABLE_FIELDS) {
    if (body[key] !== undefined) {
      payload[key] = body[key];
    }
  }
  if (payload.domain !== undefined) {
    payload.domain = normalizeDomain(payload.domain);
  }
  if (payload.slug !== undefined) {
    payload.slug = slugify(payload.slug);
  }
  if (payload.orderPrefix !== undefined) {
    payload.orderPrefix = String(payload.orderPrefix || "").trim().toUpperCase();
  }
  if (payload.catalogCollection !== undefined) {
    const normalizedCollection = String(payload.catalogCollection || "")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "");
    payload.catalogCollection = normalizedCollection || "items";
  }
  if (payload.cms && typeof payload.cms === "object") {
    const cleanHeaderPromos = Array.isArray(payload.cms.headerPromos)
      ? payload.cms.headerPromos
          .map((item) => ({
            text: String(item?.text || "").trim(),
            link: String(item?.link || "").trim(),
          }))
          .filter((item) => item.text)
          .slice(0, 10)
      : undefined;
    const cleanJournal =
      payload.cms.journal && typeof payload.cms.journal === "object" && !Array.isArray(payload.cms.journal)
        ? payload.cms.journal
        : undefined;
    payload.cms = {
      ...payload.cms,
      ...(payload.cms.copyrightBn !== undefined ? { copyrightBn: String(payload.cms.copyrightBn || "").trim() } : {}),
      ...(payload.cms.aboutBn !== undefined ? { aboutBn: String(payload.cms.aboutBn || "").trim() } : {}),
      ...(cleanJournal !== undefined ? { journal: cleanJournal } : {}),
      ...(cleanHeaderPromos !== undefined
        ? {
            headerPromos: cleanHeaderPromos,
            promoMessages: cleanHeaderPromos.map((item) => item.text),
            announcement: cleanHeaderPromos.map((item) => item.text).join(" · "),
          }
        : {}),
    };
  }
  if (payload.instance && typeof payload.instance === "object") {
    const allowedSync = new Set(["realtime", "hourly", "manual"]);
    const rawSync = String(payload.instance.accountingSync || "").trim().toLowerCase();
    payload.instance = {
      ...payload.instance,
      apiBaseUrl: normalizeApiBaseUrl(payload.instance.apiBaseUrl),
      dbName: String(payload.instance.dbName || "").trim(),
      accountingSync: allowedSync.has(rawSync) ? rawSync : "realtime",
      catalogRef: String(payload.instance.catalogRef || "").trim(),
    };
  }
  return payload;
};

// Computes 24-hour Meta CAPI sent and failed counts grouped by pixelId
const getCapi24hStatsByPixel = async (pixelIds) => {
  const cleanIds = [...new Set(pixelIds.filter(Boolean))];
  if (!cleanIds.length) return {};
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const rows = await MetaCapiEventModel.aggregate([
    { $match: { pixelId: { $in: cleanIds }, createdAt: { $gte: since } } },
    { $group: { _id: { pixelId: "$pixelId", status: "$status" }, count: { $sum: 1 } } },
  ]).catch(() => []);

  const statsMap = {};
  for (const row of rows) {
    const pid = row?._id?.pixelId;
    const status = row?._id?.status;
    if (!pid) continue;
    if (!statsMap[pid]) statsMap[pid] = { capi24hSent: 0, capi24hFailed: 0 };
    if (status === "sent") statsMap[pid].capi24hSent += row.count;
    if (status === "failed") statsMap[pid].capi24hFailed += row.count;
  }
  return statsMap;
};

// Removes an uploaded file safely when validation fails
const cleanupUploadedFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    return;
  }
};

// Lists all storefront documents in the storefronts collection with live 24h CAPI telemetry
export const listStorefronts = async (req, res, next) => {
  try {
    const query = {};
    const status = String(req.query?.status || "").trim().toLowerCase();
    if (status === "active" || status === "inactive") {
      query.status = status;
    }
    const search = String(req.query?.search || "").trim();
    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      query.$or = [
        { name: regex },
        { domain: regex },
        { slug: regex },
        { orderPrefix: regex },
      ];
    }

    const docs = await StorefrontModel.find(query).sort({ createdAt: -1 }).lean();
    const pixelIds = docs.map((d) => String(d.pixel?.pixelId || "").trim());
    const statsByPixel = await getCapi24hStatsByPixel(pixelIds);

    const enriched = docs.map((doc) => {
      const pid = String(doc.pixel?.pixelId || "").trim();
      const capi = statsByPixel[pid] || { capi24hSent: 0, capi24hFailed: 0 };
      return {
        ...doc,
        telemetry: {
          capi24hSent: capi.capi24hSent,
          capi24hFailed: capi.capi24hFailed,
        },
      };
    });

    return res.json({ status: "success", data: enriched });
  } catch (error) {
    return next(error);
  }
};

// Returns a single storefront document by ObjectId or slug
export const getStorefrontByIdOrSlug = async (req, res, next) => {
  try {
    const key = String(req.params?.idOrSlug || "").trim();
    const filter = isValidId(key) ? { _id: key } : { slug: slugify(key) };
    const doc = await StorefrontModel.findOne(filter).lean();
    if (!doc) {
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }
    return res.json({ status: "success", data: doc });
  } catch (error) {
    return next(error);
  }
};

// Creates a new storefront document with normalized domain, slug, and manual instance config
export const createStorefront = async (req, res, next) => {
  try {
    const payload = buildPayload(req.body);
    if (!payload.name || !String(payload.name).trim()) {
      return res.status(400).json({ status: "error", message: "Storefront name is required" });
    }
    if (!payload.domain) {
      return res.status(400).json({ status: "error", message: "A valid domain is required" });
    }
    if (!payload.slug) {
      payload.slug = slugify(payload.name) || slugify(payload.domain);
    }
    if (!payload.catalogCollection) {
      payload.catalogCollection = "items";
    }
    if (!payload.instance) {
      payload.instance = {
        apiBaseUrl: `https://api.${payload.domain}`,
        dbName: `surokkha_${payload.slug.replace(/-/g, "_")}`,
        accountingSync: "realtime",
        catalogRef: "",
      };
    }
    payload.updatedBy = req.user?.userId || null;

    const existing = await StorefrontModel.findOne({ domain: payload.domain }).lean();
    if (existing) {
      return res.status(409).json({ status: "error", message: `Domain "${payload.domain}" already exists` });
    }

    const created = await StorefrontModel.create(payload);
    return res.status(201).json({ status: "success", data: created });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "domain";
      return res.status(409).json({
        status: "error",
        message: `A storefront with this ${duplicateField} already exists`,
      });
    }
    return next(error);
  }
};

// Updates an existing storefront document across all configuration sections
export const updateStorefront = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid storefront ID" });
    }
    const payload = buildPayload(req.body);
    if (req.body?.domain !== undefined && !payload.domain) {
      return res.status(400).json({ status: "error", message: "A valid domain is required" });
    }
    payload.updatedBy = req.user?.userId || null;

    const updated = await StorefrontModel.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }
    return res.json({ status: "success", data: updated });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "domain";
      return res.status(409).json({
        status: "error",
        message: `A storefront with this ${duplicateField} already exists`,
      });
    }
    return next(error);
  }
};

// Toggles or explicitly sets the active/inactive status of a storefront
export const updateStorefrontStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid storefront ID" });
    }
    const existing = await StorefrontModel.findById(id);
    if (!existing) {
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }
    const requestedStatus = String(req.body?.status || "").trim().toLowerCase();
    existing.status =
      requestedStatus === "active" || requestedStatus === "inactive"
        ? requestedStatus
        : existing.status === "active"
          ? "inactive"
          : "active";
    existing.updatedBy = req.user?.userId || null;
    await existing.save();
    return res.json({ status: "success", data: existing });
  } catch (error) {
    return next(error);
  }
};

// Uploads a branding, OG, or slide asset for a storefront and optionally binds it to a schema field
export const uploadStorefrontAsset = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      await cleanupUploadedFile(req.file?.path);
      return res.status(400).json({ status: "error", message: "Invalid storefront ID" });
    }
    if (!req.file) {
      return res.status(400).json({ status: "error", message: "No file uploaded" });
    }
    const url = `/uploads/storefronts/${req.file.filename}`;
    const field = String(req.body?.field || "").trim();
    const targetPath = FIELD_MAP[field];
    const updatedDoc = targetPath
      ? await StorefrontModel.findByIdAndUpdate(
          id,
          { $set: { [targetPath]: url, updatedBy: req.user?.userId || null } },
          { new: true }
        )
      : await StorefrontModel.findById(id);
    if (!updatedDoc) {
      await cleanupUploadedFile(req.file?.path);
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }
    return res.json({ status: "success", url, data: updatedDoc });
  } catch (error) {
    await cleanupUploadedFile(req.file?.path);
    return next(error);
  }
};

// Executes a live Meta CAPI test event for a storefront and records verification status
export const testStorefrontMetaPixel = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid storefront ID" });
    }
    const doc = await StorefrontModel.findById(id).lean();
    if (!doc) {
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }

    const pixelId = String(req.body?.pixelId ?? doc.pixel?.pixelId ?? "").trim();
    const accessToken = String(req.body?.accessToken ?? doc.pixel?.accessToken ?? "").trim();
    const testEventCode = String(req.body?.testEventCode ?? doc.pixel?.testEventCode ?? "").trim();

    if (!pixelId || !accessToken) {
      return res.status(400).json({
        status: "error",
        message: "Both Pixel ID and Conversions API Access Token are required to test the connection.",
      });
    }

    const testResult = await testMetaCapiConnection({ pixelId, accessToken, testEventCode });
    const isSuccess = testResult.success === true;
    const now = new Date();
    const statusVal = isSuccess ? "connected" : "failed";
    const statusMsg = testResult.message || (isSuccess ? "Connected" : "Test failed");

    await StorefrontModel.updateOne(
      { _id: id },
      {
        $set: {
          "pixel.lastVerifiedAt": isSuccess ? now : doc.pixel?.lastVerifiedAt || null,
          "pixel.lastTestStatus": statusVal,
          "pixel.lastTestMessage": statusMsg,
          updatedBy: req.user?.userId || null,
        },
      }
    );

    if (!isSuccess) {
      const code = testResult.status >= 400 && testResult.status < 600 ? testResult.status : 400;
      return res.status(code).json({
        status: "error",
        message: statusMsg,
        details: testResult.raw || null,
      });
    }

    return res.json({
      status: "success",
      message: statusMsg,
      data: {
        pixelId,
        eventsReceived: testResult.eventsReceived,
        fbtraceId: testResult.fbtraceId,
        verifiedAt: now,
        mode: testEventCode ? `TEST (${testEventCode})` : "LIVE_PRODUCTION",
      },
    });
  } catch (error) {
    return next(error);
  }
};

// Deletes a storefront document by ID
export const deleteStorefront = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid storefront ID" });
    }
    const deleted = await StorefrontModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ status: "error", message: "Storefront not found" });
    }
    return res.json({ status: "success", message: "Storefront deleted", data: deleted });
  } catch (error) {
    return next(error);
  }
};
