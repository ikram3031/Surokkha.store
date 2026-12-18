import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const whatsappChatSchema = new Schema(
  {
    jid: {
      type: String,
      required: true,
      unique: true,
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
      enum: ["text", "image", "call"],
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
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

whatsappMessageSchema.index({ jid: 1, messageId: 1 }, { unique: true });

export const WhatsAppChatModel = models.WhatsAppChat || model("WhatsAppChat", whatsappChatSchema);
export const WhatsAppMessageModel = models.WhatsAppMessage || model("WhatsAppMessage", whatsappMessageSchema);
