import mongoose, { Schema, model } from "mongoose";
import { generateDid } from "../utils/generateDid.js";

const productSchema = new Schema(
  {
    // Basic Details
    name: { type: String, required: true, trim: true, index: true },
    slug: { type: String, required: true, trim: true, unique: true, index: true },
    did: { type: String, default: () => generateDid(), unique: true, index: true },
    description: { type: String, required: true, trim: true },
    longDescription: { type: String, trim: true },

    isActive: { type: Boolean, default: true, index: true },
    excludeFromMetaCatalog: { type: Boolean, default: false, index: true },
    metaData: {
      metaTitle: { type: String, trim: true, default: "" },
      metaDescription: { type: String, trim: true, default: "" },
      keywords: [{ type: String, trim: true }],
      ogImage: { type: String, trim: true, default: "" },
    },

    // Product Type (Simple or Variant)
    type: {
      type: String,
      enum: ["simple", "variant"],
      default: "simple",
      required: true,
      index: true
    },

    // Simple Product Fields (Type = "simple" hole eiti babohar hobe)
    price: {
      type: Number,
      min: 0,
      required: function () {
        return this.type === "simple"; // Simple product hole price mandatory
      },
    },
    offerPrice: {
      type: Number,
      min: 0,
      default: null
    },
    sku: { type: String, trim: true },

    // Variant Product Fields (Type = "variant" hole eiti babohar hobe)
    variants: [
      {
        _id: false,
        size: { type: String, required: true, trim: true },
        price: { type: Number, required: true, min: 0 },
        offerPrice: { type: Number, min: 0, default: null },
        sku: { type: String, trim: true },
        sortOrder: { type: Number, default: 0 },
        imageUrl: { type: String, default: null, trim: true },
        // Inventory piece this variant sells; no link means no stock is tracked for it
        stockItem: { type: Schema.Types.ObjectId, ref: "StockItem", default: null },
        // Pieces of the linked inventory item one sale of this variant takes (a packet of 10 = 10)
        stockQty: { type: Number, min: 1, default: 1 },
        // More inventory pieces one sale also takes (a product made of several inventory items)
        extraStock: [
          {
            _id: false,
            stockItem: { type: Schema.Types.ObjectId, ref: "StockItem", required: true },
            stockQty: { type: Number, min: 1, default: 1 },
          },
        ],
        stockStatus: {
          type: String,
          enum: ["instock", "outofstock", "preorder"],
          default: "instock",
        },
      },
    ],

    tags: [{ type: String, trim: true, lowercase: true }],

    // SEO Meta Data
    metaData: {
      _id: false,
      metaTitle: { type: String, trim: true },
      metaDescription: { type: String, trim: true },
      keywords: [{ type: String, trim: true }],
      ogImage: { type: String, trim: true },
    },

    // Brand & Categories (Reference)
    // brand: array of `did` strings — [sub-brand-did, parent-brand-did]
    brand: [{ type: String, trim: true }],
    categories: [
      {
        type: Schema.Types.ObjectId,
        ref: "Category"
      }
    ],

    // Images
    imageUrl: { type: String, required: true, trim: true },
    thumbnailUrl: { type: String, trim: true }, // Product thumbnail image
    gallery: [{ type: String, trim: true }],

    stockStatus: {
      type: String,
      enum: ["instock", "outofstock", "preorder"],
      default: "instock",
      index: true
    },

    stockAmount: {
      type: Number,
      min: 0,
      default: 0,
      index: true
    },

    // Inventory piece this product sells (simple products); no link means no stock is tracked for it
    stockItem: { type: Schema.Types.ObjectId, ref: "StockItem", default: null, index: true },
    // Pieces of the linked inventory item one sale takes (a packet of 10 = 10)
    stockQty: { type: Number, min: 1, default: 1 },
    // More inventory pieces one sale also takes (a product made of several inventory items)
    extraStock: [
      {
        _id: false,
        stockItem: { type: Schema.Types.ObjectId, ref: "StockItem", required: true },
        stockQty: { type: Number, min: 1, default: 1 },
      },
    ],

    // Rich Specifications & Details
    origin: { type: String, default: "China Imported", trim: true },
    expiryDate: { type: String, default: "2030", trim: true },
    packSize: { type: String, default: "", trim: true },
    specifications: { type: Schema.Types.Mixed, default: {} },
    benefits: { type: [Schema.Types.Mixed], default: [] },
    sections: { type: [Schema.Types.Mixed], default: [] },
    packageContents: { type: String, default: "", trim: true },

    // Bengali / Multi-language Localization Payload
    bn: { type: Schema.Types.Mixed, default: {} },

    // Audit Fields
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        ret.id = ret._id?.toString();
        delete ret._id;
        return ret;
      },
    },
  }
);

// An offer price must be lower than the regular price, or the store charges more than the listed price
function rejectOfferAbovePrice(next) {
  const check = (price, offer, path) => {
    if (offer != null && price != null && Number(offer) >= Number(price)) {
      this.invalidate(path, `Offer price (${offer}) must be lower than the price (${price})`, offer);
    }
  };
  check(this.price, this.offerPrice, "offerPrice");
  (this.variants || []).forEach((v, i) => check(v.price, v.offerPrice, `variants.${i}.offerPrice`));
  next();
}
productSchema.pre("validate", rejectOfferAbovePrice);

// Price Filtering index (Duto price ebong offerPrice index kora, jeno fast query kora jay)
productSchema.index({ price: 1, offerPrice: 1 });
productSchema.index({ "variants.price": 1, "variants.offerPrice": 1 });
productSchema.index({ categories: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ tags: 1 });
productSchema.index({ name: "text", description: "text", tags: "text" });

export const ProductModel = mongoose.models.Product || model("Product", productSchema);

const kawaiiProductSchema = productSchema.clone();
export const KawaiiProductModel =
  mongoose.models.KawaiiProduct || model("KawaiiProduct", kawaiiProductSchema, "kawaii_products");

const storeProductSchema = productSchema.clone();
export const StoreProductModel =
  mongoose.models.StoreProduct || model("StoreProduct", storeProductSchema, "store_products");

export const PRODUCT_COLLECTION_MODELS = {
  products: ProductModel,
  kawaii_products: KawaiiProductModel,
  store_products: StoreProductModel,
};

// Resolves the Mongoose product model for a given MongoDB catalog collection name
export const getProductModelByCollection = (collectionName = "products") => {
  const normalized = String(collectionName || "").trim().toLowerCase();
  return PRODUCT_COLLECTION_MODELS[normalized] || ProductModel;
};