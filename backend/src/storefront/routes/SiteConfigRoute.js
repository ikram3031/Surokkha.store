import { Router } from "express";
import { getPublicSiteConfig } from "../controllers/SiteConfigController.js";

const siteConfigRouter = Router();

siteConfigRouter.get("/", getPublicSiteConfig);
siteConfigRouter.get("/:domain", getPublicSiteConfig);

export default siteConfigRouter;
