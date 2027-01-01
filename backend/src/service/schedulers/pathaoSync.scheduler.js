import { syncPathaoOrders } from "../services/pathaoOrderSync.service.js";
import { syncRedxOrders } from "../services/redxOrderSync.service.js";
import { logger } from "../../common/config/logger.js";
import { DistrictModel } from "../../common/models/district.model.js";
import { getPathaoConfig } from "../../common/services/pathao.service.js";
import {
  syncLocationsFromPathaoAPI,
  seedBaselineDistrictsAndThanas,
} from "../../common/services/pathaoLocationSync.service.js";

const SYNC_INTERVAL_MS = 30 * 60 * 1000;
const LOCATION_SYNC_INTERVAL_MS = 60 * 60 * 1000;
let startTimeout = null;
let syncTimer = null;
let locationStartTimeout = null;
let locationSyncTimer = null;

// Every courier with parcels is synced, whether or not it is still enabled for new dispatches
const runSync = async () => {
  await syncPathaoOrders("SCHEDULER").catch((err) => {
    logger.error({ err: err.message }, "[PathaoSync] Scheduled order sync failed");
  });
  await syncRedxOrders("SCHEDULER").catch((err) => {
    logger.error({ err: err.message }, "[RedxSync] Scheduled order sync failed");
  });
};

// Syncs Pathao cities and zones from API or seeds baseline locations if DB is empty
const runLocationSync = async () => {
  try {
    const existingCount = await DistrictModel.countDocuments({ isActive: true });
    const cfg = await getPathaoConfig();
    const hasCreds = Boolean(cfg.clientId && cfg.clientSecret && cfg.username && cfg.password);

    if (hasCreds) {
      try {
        await syncLocationsFromPathaoAPI();
      } catch (err) {
        logger.warn({ err: err.message }, "[PathaoLocationSync] Scheduled location sync failed");
        if (existingCount === 0) {
          await seedBaselineDistrictsAndThanas();
        }
      }
    } else if (existingCount === 0) {
      await seedBaselineDistrictsAndThanas();
    }
  } catch (err) {
    logger.error({ err: err.message }, "[PathaoLocationSync] Unexpected error during location sync");
  }
};

// Starts the recurring Pathao order status/payment sync and 1-hour location sync
export const initPathaoSyncScheduler = () => {
  logger.info("[PathaoSync] Scheduler started (orders every 30m, locations every 60m)");
  startTimeout = setTimeout(runSync, 60 * 1000);
  syncTimer = setInterval(runSync, SYNC_INTERVAL_MS);
  locationStartTimeout = setTimeout(runLocationSync, 90 * 1000);
  locationSyncTimer = setInterval(runLocationSync, LOCATION_SYNC_INTERVAL_MS);
};

// Stops all scheduled Pathao sync timers
export const stopPathaoSyncScheduler = () => {
  if (startTimeout) clearTimeout(startTimeout);
  if (syncTimer) clearInterval(syncTimer);
  if (locationStartTimeout) clearTimeout(locationStartTimeout);
  if (locationSyncTimer) clearInterval(locationSyncTimer);
  startTimeout = null;
  syncTimer = null;
  locationStartTimeout = null;
  locationSyncTimer = null;
};
