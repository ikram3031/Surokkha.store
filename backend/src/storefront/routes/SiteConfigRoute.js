import { Router } from "express";
import { getPublicSiteConfig } from "../controllers/SiteConfigController.js";

const siteConfigRouter = Router();

siteConfigRouter.get("/", getPublicSiteConfig);

export default siteConfigRouter;
