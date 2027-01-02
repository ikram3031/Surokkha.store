// Entrypoint for the KawaiiKutir (kkt) storefront backend instance
process.env.APP_SITE = process.env.APP_SITE || "kkt";
process.env.PORT = process.env.PORT || "5092";
await import("../storefront/server.js");
