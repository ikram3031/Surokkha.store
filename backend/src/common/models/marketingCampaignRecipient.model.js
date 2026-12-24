import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const marketingCampaignRecipientSchema = new Schema(
  {
    campaignId: { type: Schema.Types.ObjectId, ref: "MarketingCampaign", required: true, index: true },
    recipientKey: { type: String, required: true, trim: true },
    name: { type: String, trim: true, default: "Customer" },
    phone: { type: String, required: true, trim: true },
    jid: { type: String, required: true, trim: true },
    source: { type: String, enum: ["customers", "completed", "orders", "members", "manual"], default: "customers" },
    siteKey: { type: String, trim: true, lowercase: true, default: "" },
    lastOrderAt: { type: Date, default: null },
    status: {
      type: String,
      enum: ["pending", "processing", "sent", "reconcile_needed", "failed", "skipped"],
      default: "pending",
      index: true,
    },
    attempts: { type: Number, default: 0, min: 0 },
    claimToken: { type: String, trim: true, default: "" },
    claimedAt: { type: Date, default: null },
    sentAt: { type: Date, default: null },
    senderPhone: { type: String, trim: true, default: "" },
    providerMessageId: { type: String, trim: true, default: "" },
    lastError: { type: String, trim: true, default: "" },
  },
  {
    collection: "marketing_campaign_recipients",
    timestamps: true,
    versionKey: false,
  }
);

marketingCampaignRecipientSchema.index({ campaignId: 1, recipientKey: 1 }, { unique: true });
marketingCampaignRecipientSchema.index({ campaignId: 1, status: 1, _id: 1 });

export const MarketingCampaignRecipientModel =
  models.MarketingCampaignRecipient || model("MarketingCampaignRecipient", marketingCampaignRecipientSchema);
