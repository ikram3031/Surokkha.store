import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const marketingDeliveryHistorySchema = new Schema(
  {
    campaignId: { type: Schema.Types.ObjectId, ref: "MarketingCampaign", required: true, index: true },
    campaignName: { type: String, trim: true, default: "" },
    recipientKey: { type: String, required: true, trim: true, index: true },
    name: { type: String, trim: true, default: "" },
    phone: { type: String, trim: true, default: "" },
    jid: { type: String, trim: true, default: "" },
    senderPhone: { type: String, trim: true, default: "" },
    providerMessageId: { type: String, trim: true, default: "" },
    status: { type: String, enum: ["sent", "failed"], default: "sent", index: true },
    error: { type: String, trim: true, default: "" },
    sentAt: { type: Date, default: Date.now, index: true },
    campaignDeletedAt: { type: Date, default: null },
  },
  {
    collection: "marketing_delivery_history",
    timestamps: true,
    versionKey: false,
  }
);

marketingDeliveryHistorySchema.index({ campaignId: 1, recipientKey: 1 }, { unique: true });

export const MarketingDeliveryHistoryModel =
  models.MarketingDeliveryHistory || model("MarketingDeliveryHistory", marketingDeliveryHistorySchema);
