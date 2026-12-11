import fs from "fs";
import path from "path";
import multer from "multer";
import mongoose from "mongoose";
import { SiteConfigModel, normalizeDomain } from "../../common/models/siteConfig.model.js";

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "site-config");

const FIELD_MAP = {
  primaryLogo: "branding.primaryLogo",
  darkLogo: "branding.darkLogo",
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
];

// Resolves multer disk storage destination for site config assets
const resolveUploadDestination = (_req, _file, cb) => {
  fs.promises
    .mkdir(UPLOAD_DIR, { recursive: true })
    .then(() => cb(null, UPLOAD_DIR))
    .catch((err) => cb(err));
};

// Generates a sanitized unique filename for uploaded site config assets
const resolveUploadFilename = (req, file, cb) => {
  const rawExt = path.extname(file.originalname || "").toLowerCase();
  const ext = ALLOWED_EXTENSIONS.has(rawExt) ? rawExt : ".png";
  const baseName = path
    .basename(file.originalname || "asset", rawExt)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "asset";
  const prefix = String(req.params?.id || "site").replace(/[^a-zA-Z0-9]/g, "").slice(-8) || "site";
  cb(null, `${prefix}-${baseName}-${Date.now()}${ext}`);
};

const storage = multer.diskStorage({
  destination: resolveUploadDestination,
  filename: resolveUploadFilename,
});

export const uploadSiteConfigAssetMiddleware = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
}).single("file");

// Converts a string into a lowercase URL-safe slug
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

// Extracts whitelisted site config fields from the request body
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
  if (payload.catalogCollection !== undefined) {
    const normalizedCollection = String(payload.catalogCollection).trim().toLowerCase();
    payload.catalogCollection = normalizedCollection === "products" ? "products" : "items";
  }
  return payload;
};

// Lists all white-label site configs with optional search and status filters
export const listSiteConfigs = async (req, res, next) => {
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
    const configs = await SiteConfigModel.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ status: "success", data: configs });
  } catch (error) {
    return next(error);
  }
};

// Returns a single white-label site config by ID
export const getSiteConfigById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid site config ID" });
    }
    const config = await SiteConfigModel.findById(id).lean();
    if (!config) {
      return res.status(404).json({ status: "error", message: "Site config not found" });
    }
    return res.json({ status: "success", data: config });
  } catch (error) {
    return next(error);
  }
};

// Creates a new white-label site config with normalized domain and auto-generated slug
export const createSiteConfig = async (req, res, next) => {
  try {
    const payload = buildPayload(req.body);
    if (!payload.name || !String(payload.name).trim()) {
      return res.status(400).json({ status: "error", message: "Site name is required" });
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
    const existing = await SiteConfigModel.findOne({ domain: payload.domain }).lean();
    if (existing) {
      return res.status(409).json({ status: "error", message: `Domain "${payload.domain}" already exists` });
    }
    const created = await SiteConfigModel.create(payload);
    return res.status(201).json({ status: "success", data: created });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "domain";
      return res.status(409).json({
        status: "error",
        message: `A white label with this ${duplicateField} already exists`,
      });
    }
    return next(error);
  }
};

// Updates an existing white-label site config by ID
export const updateSiteConfig = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid site config ID" });
    }
    const payload = buildPayload(req.body);
    if (req.body?.domain !== undefined && !payload.domain) {
      return res.status(400).json({ status: "error", message: "A valid domain is required" });
    }
    const updated = await SiteConfigModel.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({ status: "error", message: "Site config not found" });
    }
    return res.json({ status: "success", data: updated });
  } catch (error) {
    if (error?.code === 11000) {
      const duplicateField = Object.keys(error.keyPattern || {})[0] || "domain";
      return res.status(409).json({
        status: "error",
        message: `A white label with this ${duplicateField} already exists`,
      });
    }
    return next(error);
  }
};

// Toggles or explicitly sets the active/inactive status of a white-label site config
export const updateSiteConfigStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid site config ID" });
    }
    const existing = await SiteConfigModel.findById(id);
    if (!existing) {
      return res.status(404).json({ status: "error", message: "Site config not found" });
    }
    const requestedStatus = String(req.body?.status || "").trim().toLowerCase();
    const nextStatus =
      requestedStatus === "active" || requestedStatus === "inactive"
        ? requestedStatus
        : existing.status === "active"
          ? "inactive"
          : "active";
    existing.status = nextStatus;
    await existing.save();
    return res.json({ status: "success", data: existing });
  } catch (error) {
    return next(error);
  }
};

// Removes an uploaded file safely when a request fails validation
const cleanupUploadedFile = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch {
    return;
  }
};

// Uploads a branding, OG, or slide asset and optionally updates the matching site config field
export const uploadSiteConfigAsset = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      await cleanupUploadedFile(req.file?.path);
      return res.status(400).json({ status: "error", message: "Invalid site config ID" });
    }
    if (!req.file) {
      return res.status(400).json({ status: "error", message: "No file uploaded" });
    }
    const url = `/uploads/site-config/${req.file.filename}`;
    const field = String(req.body?.field || "").trim();
    const targetPath = FIELD_MAP[field];
    const updatedDoc = targetPath
      ? await SiteConfigModel.findByIdAndUpdate(id, { $set: { [targetPath]: url } }, { new: true })
      : await SiteConfigModel.findById(id);
    if (!updatedDoc) {
      await cleanupUploadedFile(req.file?.path);
      return res.status(404).json({ status: "error", message: "Site config not found" });
    }
    return res.json({ status: "success", url, data: updatedDoc });
  } catch (error) {
    await cleanupUploadedFile(req.file?.path);
    return next(error);
  }
};

// Deletes a white-label site config by ID
export const deleteSiteConfig = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!isValidId(id)) {
      return res.status(400).json({ status: "error", message: "Invalid site config ID" });
    }
    const deleted = await SiteConfigModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ status: "error", message: "Site config not found" });
    }
    return res.json({ status: "success", message: "Site config deleted", data: deleted });
  } catch (error) {
    return next(error);
  }
};
