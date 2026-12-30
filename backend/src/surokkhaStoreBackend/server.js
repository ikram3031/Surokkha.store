// Entrypoint for the Surokkha Journal (str) storefront and blog backend instance
process.env.APP_SITE = process.env.APP_SITE || "str";
process.env.PORT = process.env.PORT || "5095";
await import("../storeWeb/server.js");
