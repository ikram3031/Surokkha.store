import mongoose, { Schema, model } from "mongoose";
import { normalizeDomain } from "./siteConfig.model.js";

export { normalizeDomain };

const slideSchema = new Schema(
  {
    title: { type: String, default: "", trim: true },
    subtitle: { type: String, default: "", trim: true },
    badge: { type: String, default: "", trim: true },
    image: { type: String, default: "", trim: true },
    ctaText: { type: String, default: "", trim: true },
    ctaLink: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const headerPromoSchema = new Schema(
  {
    text: { type: String, default: "", trim: true },
    link: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const storefrontSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    domain: {
      type: String,
      required: true,
      unique: true,
      index: true,
      lowercase: true,
      trim: true,
      set: normalizeDomain,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    sourceType: {
      type: String,
      enum: ["White Label", "Converted Store"],
      default: "White Label",
    },
    catalogCollection: {
      type: String,
      trim: true,
      lowercase: true,
      default: "items",
      match: /^[a-z][a-z0-9_-]{1,48}$/,
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },
    orderPrefix: { type: String, default: "", trim: true },
    branding: {
      primaryLogo: { type: String, default: "", trim: true },
      darkLogo: { type: String, default: "", trim: true },
      invoiceLogo: { type: String, default: "", trim: true },
      favicon: { type: String, default: "", trim: true },
    },
    contact: {
      email: { type: String, default: "", trim: true },
      phone: { type: String, default: "", trim: true },
      whatsappNumber: { type: String, default: "", trim: true },
      whatsappDefaultMessage: { type: String, default: "", trim: true },
      address: { type: String, default: "", trim: true },
      facebookUrl: { type: String, default: "", trim: true },
      instagramUrl: { type: String, default: "", trim: true },
    },
    theme: {
      colors: {
        bgDark: { type: String, default: "", trim: true },
        surface: { type: String, default: "", trim: true },
        card: { type: String, default: "", trim: true },
        border: { type: String, default: "", trim: true },
        borderLight: { type: String, default: "", trim: true },
        primary: { type: String, default: "", trim: true },
        accent: { type: String, default: "", trim: true },
        text: { type: String, default: "", trim: true },
        muted: { type: String, default: "", trim: true },
      },
      fontSans: { type: String, default: "", trim: true },
      fontDisplay: { type: String, default: "", trim: true },
      themeColor: { type: String, default: "", trim: true },
    },
    cms: {
      announcement: { type: String, default: "", trim: true },
      promoMessages: { type: [String], default: [] },
      headerPromos: { type: [headerPromoSchema], default: [] },
      copyright: { type: String, default: "", trim: true },
      copyrightBn: { type: String, default: "", trim: true },
      about: { type: String, default: "", trim: true },
      aboutBn: { type: String, default: "", trim: true },
      journal: { type: Schema.Types.Mixed, default: () => ({}) },
    },
    slides: { type: [slideSchema], default: [] },
    seo: {
      title: { type: String, default: "", trim: true },
      keywords: { type: String, default: "", trim: true },
      description: { type: String, default: "", trim: true },
      ogTitle: { type: String, default: "", trim: true },
      ogDescription: { type: String, default: "", trim: true },
      ogImage: { type: String, default: "", trim: true },
      canonicalBaseUrl: { type: String, default: "", trim: true },
      robotsDirective: { type: String, default: "index, follow", trim: true },
      robotsTxt: { type: String, default: "", trim: true },
      gscVerificationCode: { type: String, default: "", trim: true },
    },
    pixel: {
      pixelId: { type: String, default: "", trim: true },
      oldPixelId: { type: String, default: "", trim: true },
      accessToken: { type: String, default: "", trim: true },
      testEventCode: { type: String, default: "", trim: true },
      tiktokPixelId: { type: String, default: "", trim: true },
      enabled: { type: Boolean, default: false },
      enableBrowserPixel: { type: Boolean, default: true },
      enableCapi: { type: Boolean, default: true },
      advancedMatching: { type: Boolean, default: true },
      lastVerifiedAt: { type: Date, default: null },
      lastTestStatus: {
        type: String,
        enum: ["connected", "failed", "untested"],
        default: "untested",
      },
      lastTestMessage: { type: String, default: "" },
    },
    instance: {
      apiBaseUrl: { type: String, default: "", trim: true },
      dbName: { type: String, default: "", trim: true },
      accountingSync: {
        type: String,
        enum: ["realtime", "hourly", "manual"],
        default: "realtime",
      },
      catalogRef: { type: String, default: "", trim: true },
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true, collection: "storefronts" }
);

export const StorefrontModel =
  mongoose.models.Storefront || model("Storefront", storefrontSchema, "storefronts");
