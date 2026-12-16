import {
  getLandingPagesConfig,
  getPublicLandingPageBySlug,
  updateLandingPageConfig,
} from "../../common/services/landingPages.service.js";

// Lists all configurable landing pages for the dashboard settings workspace
export const listLandingPagesSettings = async (_req, res, next) => {
  try {
    const landingPages = await getLandingPagesConfig();
    return res.json({ status: "success", data: { landingPages } });
  } catch (error) {
    next(error);
  }
};

// Saves updated settings and discount thresholds for a single landing page
export const saveLandingPageSettings = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const result = await updateLandingPageConfig(slug, req.body || {}, req.user?.userId || null);
    if (!result) {
      return res.status(404).json({ status: "error", message: "Landing page not found." });
    }
    return res.json({
      status: "success",
      message: "Landing page settings saved.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

// Public read endpoint returning all landing page configurations
export const getPublicLandingPages = async (_req, res, next) => {
  try {
    const landingPages = await getLandingPagesConfig();
    return res.json({ status: "success", data: landingPages });
  } catch (error) {
    next(error);
  }
};

// Public read endpoint returning a single landing page configuration by slug
export const getPublicLandingPage = async (req, res, next) => {
  try {
    const item = await getPublicLandingPageBySlug(req.params.slug);
    if (!item) {
      return res.status(404).json({ status: "error", message: "Landing page not found." });
    }
    return res.json({ status: "success", data: item });
  } catch (error) {
    next(error);
  }
};
