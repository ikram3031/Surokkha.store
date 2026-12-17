import { Router } from "express";
import {
  listStorefronts,
  getStorefrontByIdOrSlug,
  createStorefront,
  updateStorefront,
  updateStorefrontStatus,
  uploadStorefrontAssetMiddleware,
  uploadStorefrontAsset,
  testStorefrontMetaPixel,
  deleteStorefront,
} from "../controllers/StorefrontAdminController.js";
import { authenticateToken, authorizeRoles, ADMINS, OWNER_ONLY } from "../../common/middlewares/auth.middleware.js";

const storefrontAdminRouter = Router();

storefrontAdminRouter.use(authenticateToken, authorizeRoles(ADMINS));

storefrontAdminRouter.get("/", listStorefronts);
storefrontAdminRouter.get("/:idOrSlug", getStorefrontByIdOrSlug);
storefrontAdminRouter.post("/", createStorefront);
storefrontAdminRouter.put("/:id", updateStorefront);
storefrontAdminRouter.patch("/:id/status", updateStorefrontStatus);
storefrontAdminRouter.post("/:id/upload", uploadStorefrontAssetMiddleware, uploadStorefrontAsset);
storefrontAdminRouter.post("/:id/pixel/test", testStorefrontMetaPixel);
storefrontAdminRouter.delete("/:id", authorizeRoles(OWNER_ONLY), deleteStorefront);

export default storefrontAdminRouter;
