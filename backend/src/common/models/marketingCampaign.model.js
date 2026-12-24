import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const marketingCampaignSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 160 },
    siteKey: { type: String, trim: true, lowercase: true, default: "all", index: true },
    messageTemplate: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["draft", "running", "paused", "completed"],
      default: "draft",
      index: true,
    },
    minGapSec: { type: Number, default: 25, min: 5, max: 3600 },
    maxGapSec: { type: Number, default: 55, min: 5, max: 3600 },
    activeSenderPhone: { type: String, trim: true, default: "" },
    lastSentAt: { type: Date, default: null },
    lastRecipientName: { type: String, trim: true, default: "" },
    lastRecipientPhone: { type: String, trim: true, default: "" },
    nextSendAt: { type: Date, default: null },
    totalRecipients: { type: Number, default: 0, min: 0 },
    sentCount: { type: Number, default: 0, min: 0 },
    failedCount: { type: Number, default: 0, min: 0 },
    pendingCount: { type: Number, default: 0, min: 0 },
    lastError: { type: String, trim: true, default: "" },
    workerLockId: { type: String, trim: true, default: "" },
    workerLockUntil: { type: Date, default: null },
    runGeneration: { type: Number, default: 0, min: 0 },
    startedAt: { type: Date, default: null },
    pausedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
  },
  {
    collection: "marketing_campaigns",
    timestamps: true,
    versionKey: false,
  }
);

export const MarketingCampaignModel =
  models.MarketingCampaign || model("MarketingCampaign", marketingCampaignSchema);
