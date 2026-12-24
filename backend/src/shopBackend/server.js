// Entrypoint for the Surokkha Shop (ssh) storefront backend instance
process.env.APP_SITE = process.env.APP_SITE || "ssh";
process.env.PORT = process.env.PORT || "5094";
await import("../storefront/server.js");
