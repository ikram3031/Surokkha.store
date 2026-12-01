import { Router } from "express";
import { getPromo, publicPromo } from "../../common/utils/promo.js";
import { getSiteWideDirectOffers } from "../../common/utils/directOffer.js";

const router = Router();

// GET /promo — the active promo banner, header promos, preset offers, and site-wide direct offers for both storefronts
router.get("/", async (_req, res) => {
  try {
    const [promo, siteWideOffers] = await Promise.all([getPromo(), getSiteWideDirectOffers()]);
    res.json({ status: "success", data: { ...publicPromo(promo), siteWideOffers } });
  } catch {
    res.status(500).json({ status: "error", message: "Unable to load promo" });
  }
});

export default router;
