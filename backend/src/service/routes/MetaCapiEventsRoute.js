import { Router } from "express";
import {
  getCapiEvents,
  getCapiReport,
  getRecentCapi,
  getCapiEvent,
  getOneTimeDripStatus,
  startOneTimeDrip,
  stopOneTimeDrip,
  updateOneTimeDripSettings,
} from "../controllers/MetaCapiEventsController.js";
import { authenticateToken, authorizeRoles, OPERATORS } from "../../common/middlewares/auth.middleware.js";

const router = Router();

const adminAuth = [authenticateToken, authorizeRoles(OPERATORS)];

router.get("/", ...adminAuth, getCapiEvents);
router.get("/report", ...adminAuth, getCapiReport);
router.get("/recent", ...adminAuth, getRecentCapi);
router.get("/one-time-drip/status", ...adminAuth, getOneTimeDripStatus);
router.post("/one-time-drip/start", ...adminAuth, startOneTimeDrip);
router.post("/one-time-drip/stop", ...adminAuth, stopOneTimeDrip);
router.patch("/one-time-drip/settings", ...adminAuth, updateOneTimeDripSettings);
router.get("/:id", ...adminAuth, getCapiEvent);

export default router;
