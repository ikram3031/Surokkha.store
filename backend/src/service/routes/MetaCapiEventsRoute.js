import { Router } from "express";
import { getCapiEvents, getCapiReport, getRecentCapi, getCapiEvent } from "../controllers/MetaCapiEventsController.js";
import { authenticateToken, authorizeRoles, OPERATORS } from "../../common/middlewares/auth.middleware.js";

const router = Router();

// Dashboard only (Owner, Admin, Manager, Super Admin)
const adminAuth = [authenticateToken, authorizeRoles(OPERATORS)];

router.get("/", ...adminAuth, getCapiEvents);
router.get("/report", ...adminAuth, getCapiReport);
router.get("/recent", ...adminAuth, getRecentCapi);
// Last, so it never swallows the named routes above
router.get("/:id", ...adminAuth, getCapiEvent);

export default router;
