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

export const WhatsAppAuthModel = models.WhatsAppAuth || model("WhatsAppAuth", whatsappAuthSchema);
