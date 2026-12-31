import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const whatsappChatSchema = new Schema(
  {
    accountId: {
      type: String,
      default: "default",
      index: true,
      trim: true,
    },
    jid: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    pushName: {
      type: String,
      default: "",
      trim: true,
    },
    lastMessage: {
      type: String,
      default: "",
      trim: true,
    },
    lastDirection: {
      type: String,
      enum: ["in", "out"],
      default: "in",
    },
    lastStatus: {
      type: String,
      enum: ["pending", "sent", "delivered", "read"],
      default: "sent",
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    unreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    avatarUrl: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const whatsappMessageSchema = new Schema(
  {
    accountId: {
      type: String,
      default: "default",
      index: true,
      trim: true,
    },
    jid: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    messageId: {
      type: String,
      required: true,
      trim: true,
    },
    direction: {
      type: String,
      enum: ["in", "out"],
      required: true,
    },
    body: {
      type: String,
      required: true,
      trim: true,
    },
    senderName: {
      type: String,
      default: "",
      trim: true,
    },
    messageType: {
      type: String,
      enum: ["text", "image", "document", "call"],
      default: "text",
    },
    mediaUrl: {
      type: String,
      default: "",
      trim: true,
    },
    mediaMime: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      enum: ["pending", "sent", "delivered", "read"],
      default: "sent",
    },
    quotedBody: {
      type: String,
      default: "",
      trim: true,
    },
    quotedSender: {
      type: String,
      default: "",
      trim: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
    marketingCampaignId: {
      type: Schema.Types.ObjectId,
      ref: "MarketingCampaign",
      default: null,
    },
    marketingRecipientKey: {
      type: String,
      default: "",
      trim: true,
    },
    marketingSenderPhone: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

whatsappChatSchema.index({ accountId: 1, jid: 1 }, { unique: true });
whatsappChatSchema.index({ accountId: 1, lastMessageAt: -1 });

whatsappMessageSchema.index({ accountId: 1, jid: 1, messageId: 1 }, { unique: true });
whatsappMessageSchema.index({ accountId: 1, jid: 1, direction: 1, timestamp: 1 });
whatsappMessageSchema.index({ marketingCampaignId: 1, marketingRecipientKey: 1 });

export const WhatsAppChatModel = models.WhatsAppChat || model("WhatsAppChat", whatsappChatSchema);
export const WhatsAppMessageModel = models.WhatsAppMessage || model("WhatsAppMessage", whatsappMessageSchema);
