import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const pushSubscriptionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true, default: null },
    endpoint: { type: String, required: true, unique: true, trim: true },
    keys: {
      p256dh: { type: String, required: true, trim: true },
      auth: { type: String, required: true, trim: true },
    },
    userAgent: { type: String, default: "", trim: true },
    enabled: { type: Boolean, default: true, index: true },
    lastUsedAt: { type: Date, default: null },
  },
  {
    collection: "push_subscriptions",
    timestamps: true,
    versionKey: false,
  }
);

export const PushSubscriptionModel =
  models.PushSubscription || model("PushSubscription", pushSubscriptionSchema);
