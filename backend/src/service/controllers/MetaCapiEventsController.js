import {
  listCapiEvents,
  getCapiEventById,
  getCapiEventReport,
  getRecentCapiEvents,
} from "../../common/services/metaCapiLog.service.js";
import {
  getOneTimeDripStatus as readOneTimeDripStatus,
  startOneTimeDrip as triggerOneTimeDrip,
  stopOneTimeDrip as haltOneTimeDrip,
  updateOneTimeDripSettings as saveOneTimeDripSettings,
} from "../../common/services/metaOneTimeDrip.service.js";
import {
  getFakeOrderDripStatus as readFakeOrderDripStatus,
  startFakeOrderDrip as triggerFakeOrderDrip,
  stopFakeOrderDrip as haltFakeOrderDrip,
} from "../../common/services/metaFakeOrderDrip.service.js";
import {
  getCapiSettings as readCapiSettings,
  updateCapiSettings as saveCapiSettings,
} from "../../common/services/capiSettings.service.js";
import { extractClientIp } from "../../common/services/facebookCapi.service.js";
import { rangeOf } from "./ProductAnalyticsController.js";

// Reads and normalizes analytics query filters and date range for CAPI event queries
const readFilters = (query = {}) => {
  const range = rangeOf(query);
  return {
    from: range?.from,
    to: range?.to,
    eventName: query.eventName && query.eventName !== "all" ? query.eventName : undefined,
    status: query.status && query.status !== "all" ? query.status : undefined,
    site: query.site && query.site !== "all" ? query.site : undefined,
    orderNumber: query.orderNumber || undefined,
  };
};

// GET /api/v1/capi-events — one filtered page of events, newest first
export const getCapiEvents = async (req, res, next) => {
  try {
    const data = await listCapiEvents({
      ...readFilters(req.query),
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.status(200).json({ status: "success", ...data });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/capi-events/report — day-by-day counts and when each event last reached Meta
export const getCapiReport = async (req, res, next) => {
  try {
    const data = await getCapiEventReport({ ...readFilters(req.query), timezone: req.query.timezone || "Asia/Dhaka" });
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/capi-events/recent — the newest events, for the overview card
export const getRecentCapi = async (req, res, next) => {
  try {
    const data = await getRecentCapiEvents(req.query.limit);
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/capi-events/:id — one event in full, with the payload sent and Meta's answer
export const getCapiEvent = async (req, res, next) => {
  try {
    const event = await getCapiEventById(req.params.id);
    if (!event) {
      return res.status(404).json({ status: "error", message: "Event not found" });
    }
    return res.status(200).json({ status: "success", data: event });
  } catch (error) {
    next(error);
  }
};

// GET /api/v1/capi-events/one-time-drip/status — live progress for the one-time CAPI drip (shop or store)
export const getOneTimeDripStatus = async (req, res, next) => {
  try {
    const target = req.query?.target || "shop";
    const data = await readOneTimeDripStatus(target);
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// POST /api/v1/capi-events/one-time-drip/start — starts or resumes the one-time CAPI drip
export const startOneTimeDrip = async (req, res, next) => {
  try {
    const data = await triggerOneTimeDrip({
      target: req.body?.target || req.query?.target || "shop",
      scope: req.body?.scope,
      settings: req.body?.settings,
      selectedProductDids: req.body?.selectedProductDids,
    });
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ status: "error", message: error.message });
    }
    next(error);
  }
};

// POST /api/v1/capi-events/one-time-drip/stop — stops an active one-time CAPI drip
export const stopOneTimeDrip = async (req, res, next) => {
  try {
    const target = req.body?.target || req.query?.target || "shop";
    const data = await haltOneTimeDrip(target);
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/v1/capi-events/one-time-drip/settings — updates all drip gap ranges and selected catalog products
export const updateOneTimeDripSettings = async (req, res, next) => {
  try {
    const target = req.body?.target || req.query?.target || "shop";
    const body = req.body || {};
    const payload = body.settings && typeof body.settings === "object"
      ? { ...body, ...body.settings, target }
      : { ...body, target };
    const data = await saveOneTimeDripSettings(payload, target);
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    if (error?.status) {
      return res.status(error.status).json({ status: "error", message: error.message });
    }
    next(error);
  }
};

// Returns live status and counts for the Fake Orders & Spam List Meta CAPI exclusion drip
export const getFakeOrderDripStatus = async (_req, res, next) => {
  try {
    const data = await readFakeOrderDripStatus();
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// Starts dripping deduplicated fake orders and spam list entries to all active Meta pixels
export const startFakeOrderDrip = async (req, res, next) => {
  try {
    const data = await triggerFakeOrderDrip({
      minGapSeconds: req.body?.minGapSeconds,
      maxGapSeconds: req.body?.maxGapSeconds,
    });
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// Stops an active Fake Orders & Spam List Meta CAPI exclusion drip
export const stopFakeOrderDrip = async (_req, res, next) => {
  try {
    const data = await haltFakeOrderDrip();
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// Returns analytics CAPI IP exclusion settings along with the caller IP
export const getCapiSettings = async (req, res, next) => {
  try {
    const data = await readCapiSettings(extractClientIp(req));
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};

// Updates the analytics CAPI excluded IP list
export const updateCapiSettings = async (req, res, next) => {
  try {
    const data = await saveCapiSettings(req.body || {}, extractClientIp(req));
    return res.status(200).json({ status: "success", data });
  } catch (error) {
    next(error);
  }
};
