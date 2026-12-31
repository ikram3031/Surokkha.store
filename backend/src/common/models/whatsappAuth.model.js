import mongoose, { Schema, model } from "mongoose";

const { models } = mongoose;

const whatsappAuthSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },
    data: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const whatsappAccountSchema = new Schema(
  {
    accountId: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    status: {
      type: String,
      default: "disconnected",
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

export const WhatsAppAuthModel = models.WhatsAppAuth || model("WhatsAppAuth", whatsappAuthSchema);
export const WhatsAppAccountModel = models.WhatsAppAccount || model("WhatsAppAccount", whatsappAccountSchema);
