// Entrypoint for the Plexivia Store (plx) storefront backend instance
process.env.APP_SITE = process.env.APP_SITE || "plx";
process.env.PORT = process.env.PORT || "5092";
await import("../storefront/server.js");
