import { Router } from "express";
import { getSiteConfig } from "../controllers/SiteConfigController.js";

const router = Router();

router.get("/", getSiteConfig);
router.get("/:domain", getSiteConfig);

export default router;
