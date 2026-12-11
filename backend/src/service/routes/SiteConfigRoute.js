import { Router } from "express";
import {
  listSiteConfigs,
  getSiteConfigById,
  createSiteConfig,
  updateSiteConfig,
  updateSiteConfigStatus,
  uploadSiteConfigAssetMiddleware,
  uploadSiteConfigAsset,
  deleteSiteConfig,
} from "../controllers/SiteConfigAdminController.js";
import { authenticateToken, authorizeRoles, ADMINS } from "../../common/middlewares/auth.middleware.js";

const siteConfigRouter = Router();

siteConfigRouter.use(authenticateToken, authorizeRoles(ADMINS));

siteConfigRouter.get("/", listSiteConfigs);
siteConfigRouter.get("/:id", getSiteConfigById);
siteConfigRouter.post("/", createSiteConfig);
siteConfigRouter.put("/:id", updateSiteConfig);
siteConfigRouter.patch("/:id/status", updateSiteConfigStatus);
siteConfigRouter.post("/:id/upload", uploadSiteConfigAssetMiddleware, uploadSiteConfigAsset);
siteConfigRouter.delete("/:id", deleteSiteConfig);

export default siteConfigRouter;
