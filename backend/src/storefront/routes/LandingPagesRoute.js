import { Router } from "express";
import { getPublicLandingPage, getPublicLandingPages } from "../../service/controllers/LandingPagesController.js";

const landingPagesRouter = Router();

landingPagesRouter.get("/", getPublicLandingPages);
landingPagesRouter.get("/:slug", getPublicLandingPage);

export default landingPagesRouter;
