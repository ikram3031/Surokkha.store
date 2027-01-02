import mongoose, { Schema, model } from "mongoose";

// Normalizes a raw domain, host, origin, or URL into a bare lowercase hostname
export const normalizeDomain = (raw) => {
  if (typeof raw !== "string") return "";
  return raw
    .split(",")[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^www\./, "")
    .replace(/\.+$/, "");
};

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

const siteConfigSchema = new Schema(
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
      enum: ["items", "products", "kawaii_products", "store_products"],
      default: "items",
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
      copyright: { type: String, default: "", trim: true },
      about: { type: String, default: "", trim: true },
    },
    slides: { type: [slideSchema], default: [] },
    seo: {
      title: { type: String, default: "", trim: true },
      keywords: { type: String, default: "", trim: true },
      description: { type: String, default: "", trim: true },
      canonicalBaseUrl: { type: String, default: "", trim: true },
      robotsDirective: { type: String, default: "index, follow", trim: true },
      ogTitle: { type: String, default: "", trim: true },
      ogDescription: { type: String, default: "", trim: true },
      ogImage: { type: String, default: "", trim: true },
    },
    pixel: {
      pixelId: { type: String, default: "", trim: true },
      accessToken: { type: String, default: "", trim: true },
      testEventCode: { type: String, default: "", trim: true },
      enabled: { type: Boolean, default: false },
    },
  },
  { timestamps: true }
);

export const SiteConfigModel = mongoose.models.SiteConfig || model("SiteConfig", siteConfigSchema);
