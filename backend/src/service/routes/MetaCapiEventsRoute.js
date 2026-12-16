import { Router } from "express";
import {
  getCapiEvents,
  getCapiReport,
  getRecentCapi,
  getCapiEvent,
  getOneTimeDripStatus,
  startOneTimeDrip,
  stopOneTimeDrip,
} from "../controllers/MetaCapiEventsController.js";
import { authenticateToken, authorizeRoles, OPERATORS } from "../../common/middlewares/auth.middleware.js";

const router = Router();

// Dashboard only (Owner, Admin, Manager, Super Admin)
const adminAuth = [authenticateToken, authorizeRoles(OPERATORS)];

router.get("/", ...adminAuth, getCapiEvents);
router.get("/report", ...adminAuth, getCapiReport);
router.get("/recent", ...adminAuth, getRecentCapi);
router.get("/one-time-drip/status", ...adminAuth, getOneTimeDripStatus);
router.post("/one-time-drip/start", ...adminAuth, startOneTimeDrip);
router.post("/one-time-drip/stop", ...adminAuth, stopOneTimeDrip);
// Last, so it never swallows the named routes above
router.get("/:id", ...adminAuth, getCapiEvent);

export default router;
