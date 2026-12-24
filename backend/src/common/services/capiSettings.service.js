import { StoreSettingsModel } from "../models/storeSettings.model.js";

const CAPI_SETTINGS_KEY = "analytics-capi-settings";
const CACHE_TTL_MS = 30 * 1000;

let excludedCache = { list: [], set: new Set(), loadedAt: 0 };

// Normalizes an IPv4 or IPv6 address string for consistent comparison
export const normalizeIp = (raw = "") => {
  const first = String(raw || "").split(",")[0].trim();
  if (!first) return "";
  return first.replace(/^::ffff:/i, "").toLowerCase();
};

// Clears the in-memory excluded IPs cache after settings updates
export const clearExcludedIpsCache = () => {
  excludedCache = { list: [], set: new Set(), loadedAt: 0 };
};

// Loads the normalized excluded IP entries from StoreSettingsModel with short caching
export const getExcludedIpEntries = async () => {
  if (Date.now() - excludedCache.loadedAt < CACHE_TTL_MS) {
    return excludedCache.list;
  }
  const doc = await StoreSettingsModel.findOne({ key: CAPI_SETTINGS_KEY }).lean().catch(() => null);
  const rawList = Array.isArray(doc?.analyticsCapi?.excludedIps) ? doc.analyticsCapi.excludedIps : [];
  const seen = new Set();
  const list = [];
  rawList.forEach((entry) => {
    const ip = normalizeIp(typeof entry === "string" ? entry : entry?.ip);
    if (!ip || seen.has(ip)) return;
    seen.add(ip);
    list.push({
      ip,
      note: typeof entry === "object" && entry?.note ? String(entry.note).trim().slice(0, 80) : "",
      addedAt: typeof entry === "object" && entry?.addedAt ? entry.addedAt : null,
    });
  });
  excludedCache = { list, set: seen, loadedAt: Date.now() };
  return list;
};

// Checks whether a given IP address is in the excluded Meta events list
export const isIpExcluded = async (rawIp = "") => {
  const ip = normalizeIp(rawIp);
  if (!ip) return false;
  await getExcludedIpEntries();
  return excludedCache.set.has(ip);
};

// Returns analytics CAPI settings including excluded IPs and the caller IP
export const getCapiSettings = async (callerIp = "") => {
  const excludedIps = await getExcludedIpEntries();
  return {
    excludedIps,
    callerIp: normalizeIp(callerIp),
  };
};

// Validates and persists updated excluded IPs for Meta CAPI and browser Pixel blocking
export const updateCapiSettings = async ({ excludedIps = [] } = {}, callerIp = "") => {
  const raw = Array.isArray(excludedIps) ? excludedIps : [];
  const seen = new Set();
  const cleaned = [];
  const nowIso = new Date().toISOString();
  raw.forEach((entry) => {
    const ip = normalizeIp(typeof entry === "string" ? entry : entry?.ip);
    if (!ip || seen.has(ip)) return;
    seen.add(ip);
    cleaned.push({
      ip,
      note: typeof entry === "object" && entry?.note ? String(entry.note).trim().slice(0, 80) : "",
      addedAt: typeof entry === "object" && entry?.addedAt ? entry.addedAt : nowIso,
    });
  });

  await StoreSettingsModel.findOneAndUpdate(
    { key: CAPI_SETTINGS_KEY },
    { $set: { key: CAPI_SETTINGS_KEY, analyticsCapi: { excludedIps: cleaned } } },
    { upsert: true, new: true },
  );
  clearExcludedIpsCache();
  return getCapiSettings(callerIp);
};
