// Entrypoint for the Surokkha Store (sst) storefront backend instance
process.env.APP_SITE = process.env.APP_SITE || "sst";
process.env.PORT = process.env.PORT || "5093";
await import("../storefront/server.js");
