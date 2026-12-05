import { z } from "zod";
import { WhatsAppChatModel, WhatsAppMessageModel } from "../../common/models/whatsappMessage.model.js";
import {
  disconnectWhatsAppSession,
  getWhatsAppStatus,
  normalizeWhatsAppJid,
  sendWhatsAppText,
  startWhatsAppSession,
} from "../services/whatsapp.service.js";

const sendMessageSchema = z.object({
  jidOrPhone: z.string().trim().min(7).max(80),
  text: z.string().trim().min(1).max(4096),
});

// Returns current WhatsApp session connection status and QR code if awaiting scan
export const getStatus = (req, res) => {
  return res.json({ status: "success", data: getWhatsAppStatus() });
};

// Initiates a WhatsApp Web session and returns current status or QR data URL
export const connectSession = async (req, res, next) => {
  try {
    const status = await startWhatsAppSession({ resetRetries: true });
    return res.json({ status: "success", data: status });
  } catch (err) {
    return next(err);
  }
};

// Disconnects WhatsApp Web session and wipes stored credentials
export const disconnectSession = async (req, res, next) => {
  try {
    const status = await disconnectWhatsAppSession();
    return res.json({ status: "success", message: "WhatsApp disconnected.", data: status });
  } catch (err) {
    return next(err);
  }
};

// Lists WhatsApp inbox conversations ordered by latest activity
export const listChats = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "50", 10), 1), 100);

    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { phone: { $regex: escaped, $options: "i" } },
        { pushName: { $regex: escaped, $options: "i" } },
        { lastMessage: { $regex: escaped, $options: "i" } },
      ];
    }

    const chats = await WhatsAppChatModel.find(filter)
      .sort({ lastMessageAt: -1 })
      .limit(limit)
      .lean();

    const unreadTotal = await WhatsAppChatModel.aggregate([
      { $group: { _id: null, total: { $sum: "$unreadCount" } } },
    ]);

    return res.json({
      status: "success",
      data: {
        chats,
        unreadTotal: unreadTotal[0]?.total || 0,
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Returns messages for a specific WhatsApp chat and clears its unread counter
export const getChatMessages = async (req, res, next) => {
  try {
    const jid = normalizeWhatsAppJid(decodeURIComponent(req.params.jid || ""));
    if (!jid) {
      return res.status(400).json({ status: "error", message: "Invalid chat JID." });
    }

    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "100", 10), 1), 200);

    const [messages] = await Promise.all([
      WhatsAppMessageModel.find({ jid }).sort({ timestamp: -1 }).limit(limit).lean(),
      WhatsAppChatModel.updateOne({ jid }, { $set: { unreadCount: 0 } }),
    ]);

    return res.json({
      status: "success",
      data: {
        jid,
        messages: messages.reverse(),
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Validates and sends a plain-text WhatsApp message to a customer
export const sendMessage = async (req, res, next) => {
  try {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        status: "error",
        message: "Valid recipient and message text (1-4096 chars) are required.",
      });
    }

    const senderName = req.user?.name || req.user?.email || "Staff";
    const result = await sendWhatsAppText({
      jidOrPhone: parsed.data.jidOrPhone,
      text: parsed.data.text,
      senderName,
    });

    return res.json({ status: "success", data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};
