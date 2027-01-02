import { Router } from "express";
import productsRouter from "./routes/ProductsRoute.js";
import itemsRouter from "./routes/ItemsRoute.js";
import reviewRouter from "./routes/ReviewRoute.js";
import imagesRouter from "./routes/ImagesRoute.js";
import assetsRouter from "./routes/AssetsRoute.js";
import ordersRouter from "./routes/OrdersRoute.js";
import paymentsRouter from "./routes/PaymentsRoute.js";
import categoriesRouter from "./routes/CategoryRoute.js";
import brandRouter from "./routes/BrandRoute.js";
import couponRouter from "./routes/CouponRoute.js";
// Group Offers are read-only and identical for both storefronts, so SurokkhaShop reuses the storeWeb router
import groupOfferRouter from "../storeWeb/routes/GroupOfferRoute.js";
import searchRouter from "./routes/SearchRoute.js";
import subscriberRouter from "./routes/SubscriberRoute.js";
import contactRouter from "./routes/ContactRoute.js";
import storeUtilsRouter from "./routes/StoreUtilsRoute.js";
import sizeChartRouter from "./routes/SizeChartRoute.js";
import cmsContentRouter from "./routes/CmsContentRoute.js";
import pixelEventsRouter from "./routes/PixelEventsRoute.js";
import locationsRouter from "./routes/LocationsRoute.js";
import checkoutLeadRouter from "./routes/CheckoutLeadRoute.js";
import productEventRouter from "./routes/ProductEventRoute.js";
import pageViewRouter from "./routes/PageViewRoute.js";
// Same customer accounts (members collection, same token) as the StoreWeb API
import promoRouter from "../storeWeb/routes/PromoRoute.js";
import customerAuthRouter from "../storeWeb/routes/CustomerAuthRoute.js";
import siteConfigRouter from "./routes/SiteConfigRoute.js";
import landingPagesRouter from "./routes/LandingPagesRoute.js";
import { searchProducts } from "./controllers/SearchController.js";

// Binds a specific MongoDB product collection name onto the request for shared product routes
const bindProductCollection = (collectionName) => (req, _res, next) => {
  req.productCollection = collectionName;
  next();
};

const storefrontRouter = Router();

storefrontRouter.use("/products", productsRouter);
storefrontRouter.use("/kawaii-products", bindProductCollection("kawaii_products"), productsRouter);
storefrontRouter.use("/items", itemsRouter);
storefrontRouter.use("/reviews", reviewRouter);
storefrontRouter.use("/images", imagesRouter);
storefrontRouter.use("/assets", assetsRouter);
storefrontRouter.use("/orders", ordersRouter);
storefrontRouter.use("/payments", paymentsRouter);
storefrontRouter.use("/categories", categoriesRouter);
storefrontRouter.use("/brands", brandRouter);
storefrontRouter.use("/coupons", couponRouter);
storefrontRouter.use("/group-offers", groupOfferRouter);
storefrontRouter.use("/size-charts", sizeChartRouter);
storefrontRouter.use("/cms-content", cmsContentRouter);
storefrontRouter.use("/subscribers", subscriberRouter);
storefrontRouter.use("/contact", contactRouter);
storefrontRouter.use("/store-utils", storeUtilsRouter);
storefrontRouter.use("/search", searchRouter);
storefrontRouter.use("/events", pixelEventsRouter);
storefrontRouter.use("/locations", locationsRouter);
storefrontRouter.use("/checkout-leads", checkoutLeadRouter);
storefrontRouter.use("/product-events", productEventRouter);
storefrontRouter.use("/page-views", pageViewRouter);
storefrontRouter.use("/customer-auth", customerAuthRouter);
storefrontRouter.use("/promo", promoRouter);
storefrontRouter.use("/site-config", siteConfigRouter);
storefrontRouter.use("/landing-pages", landingPagesRouter);
storefrontRouter.get("/search-products", searchProducts);

// Resolves client IP from request headers or socket
storefrontRouter.get("/client-ip", (req, res) => {
  const ip =
    req.headers["cf-connecting-ip"] ||
    req.headers["x-real-ip"] ||
    req.headers["x-forwarded-for"]?.split(",")?.[0]?.trim() ||
    req.socket?.remoteAddress ||
    "";
  res.json({ status: "success", ip });
});

export default storefrontRouter;
