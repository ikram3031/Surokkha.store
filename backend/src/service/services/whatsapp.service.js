import makeWASocket, {
  BufferJSON,
  DisconnectReason,
  fetchLatestBaileysVersion,
  initAuthCreds,
} from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";
import { logger } from "../../common/config/logger.js";
import { broadcastEvent } from "../../common/websocket.js";
import { WhatsAppAuthModel } from "../../common/models/whatsappAuth.model.js";
import { WhatsAppChatModel, WhatsAppMessageModel } from "../../common/models/whatsappMessage.model.js";

const CREDS_KEY = "creds";
const baileysLogger = pino({ level: "silent" });

let sock = null;
let connectionStatus = "disconnected";
let currentQrDataUrl = null;
let connectedPhone = null;
let lastError = null;
let reconnectTimer = null;
let isStarting = false;

// Serializes Baileys auth objects safely using BufferJSON
const serializeAuthData = (value) => JSON.parse(JSON.stringify(value, BufferJSON.replacer));

// Deserializes Baileys auth objects safely using BufferJSON
const deserializeAuthData = (value) => JSON.parse(JSON.stringify(value), BufferJSON.reviver);

// Extracts phone digits from a WhatsApp JID
const extractPhoneFromJid = (jid) => String(jid || "").split("@")[0].split(":")[0].replace(/\D/g, "");

// Normalizes phone or JID into a standard WhatsApp user JID
export const normalizeWhatsAppJid = (input) => {
  const raw = String(input || "").trim();
  if (!raw) return "";
  if (raw.includes("@s.whatsapp.net") || raw.includes("@lid")) return raw;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("01") && digits.length === 11) {
    digits = `88${digits}`;
  }
  return digits.length >= 10 ? `${digits}@s.whatsapp.net` : "";
};

// Extracts plain text safely from an incoming Baileys message payload
const extractPlainText = (msg) => {
  const content = msg?.message;
  if (!content) return "";
  if (typeof content.conversation === "string" && content.conversation.trim()) {
    return content.conversation.trim();
  }
  if (typeof content.extendedTextMessage?.text === "string" && content.extendedTextMessage.text.trim()) {
    return content.extendedTextMessage.text.trim();
  }
  if (typeof content.imageMessage?.caption === "string" && content.imageMessage.caption.trim()) {
    return `[Image] ${content.imageMessage.caption.trim()}`;
  }
  if (typeof content.videoMessage?.caption === "string" && content.videoMessage.caption.trim()) {
    return `[Video] ${content.videoMessage.caption.trim()}`;
  }
  if (content.imageMessage) return "[Image]";
  if (content.videoMessage) return "[Video]";
  if (content.audioMessage) return "[Voice / Audio]";
  if (content.documentMessage) return "[Document]";
  return "";
};

// Broadcasts current WhatsApp connection state to authenticated dashboard WebSocket clients
const emitStatus = () => {
  broadcastEvent("WHATSAPP_STATUS", getWhatsAppStatus());
};

// Provides MongoDB-backed Baileys auth state with zero local credential files
const useMongoAuthState = async () => {
  const readData = async (id) => {
    const doc = await WhatsAppAuthModel.findById(id).lean();
    return doc?.data ? deserializeAuthData(doc.data) : null;
  };

  const writeData = async (id, data) => {
    await WhatsAppAuthModel.findByIdAndUpdate(
      id,
      { $set: { data: serializeAuthData(data) } },
      { upsert: true }
    );
  };

  const removeData = async (id) => {
    await WhatsAppAuthModel.deleteOne({ _id: id });
  };

  const creds = (await readData(CREDS_KEY)) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const result = {};
          const keys = ids.map((id) => `${type}-${id}`);
          const docs = await WhatsAppAuthModel.find({ _id: { $in: keys } }).lean();
          const docMap = new Map(docs.map((d) => [d._id, d.data]));
          for (const id of ids) {
            const raw = docMap.get(`${type}-${id}`);
            if (raw) {
              result[id] = deserializeAuthData(raw);
            }
          }
          return result;
        },
        set: async (data) => {
          const ops = [];
          for (const [category, entries] of Object.entries(data)) {
            for (const [id, value] of Object.entries(entries)) {
              const key = `${category}-${id}`;
              if (value) {
                ops.push({
                  updateOne: {
                    filter: { _id: key },
                    update: { $set: { data: serializeAuthData(value) } },
                    upsert: true,
                  },
                });
              } else {
                ops.push({
                  deleteOne: { filter: { _id: key } },
                });
              }
            }
          }
          if (ops.length > 0) {
            await WhatsAppAuthModel.bulkWrite(ops);
          }
        },
      },
    },
    saveCreds: async () => {
      await writeData(CREDS_KEY, creds);
    },
    clearAll: async () => {
      await WhatsAppAuthModel.deleteMany({});
    },
    removeData,
  };
};

// Persists incoming or outgoing plain-text WhatsApp messages and notifies dashboard
const persistMessage = async ({ jid, messageId, direction, body, pushName, senderName, timestamp }) => {
  const phone = extractPhoneFromJid(jid);
  const ts = timestamp ? new Date(timestamp) : new Date();

  try {
    await WhatsAppMessageModel.updateOne(
      { jid, messageId },
      {
        $setOnInsert: {
          jid,
          messageId,
          direction,
          body,
          senderName: senderName || "",
          timestamp: ts,
        },
      },
      { upsert: true }
    );
  } catch (err) {
    if (err?.code !== 11000) throw err;
  }

  const chatUpdate = {
    $set: {
      phone,
      lastMessage: body,
      lastDirection: direction,
      lastMessageAt: ts,
      ...(pushName ? { pushName } : {}),
    },
  };
  if (direction === "in") {
    chatUpdate.$inc = { unreadCount: 1 };
  }

  const chat = await WhatsAppChatModel.findOneAndUpdate({ jid }, chatUpdate, {
    upsert: true,
    new: true,
  }).lean();

  broadcastEvent("WHATSAPP_MESSAGE", {
    chat,
    message: {
      jid,
      messageId,
      direction,
      body,
      senderName: senderName || "",
      timestamp: ts.toISOString(),
    },
  });
};

// Returns public WhatsApp connection status without exposing session secrets
export const getWhatsAppStatus = () => ({
  status: connectionStatus,
  connectedPhone,
  qrDataUrl: connectionStatus === "qr" ? currentQrDataUrl : null,
  lastError,
});

// Starts or resumes the Baileys WhatsApp Web socket inside the service backend
export const startWhatsAppSession = async () => {
  if (isStarting || connectionStatus === "connected") {
    return getWhatsAppStatus();
  }

  isStarting = true;
  lastError = null;
  connectionStatus = "connecting";
  emitStatus();

  try {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    const { state, saveCreds } = await useMongoAuthState();
    const { version } = await fetchLatestBaileysVersion();

    sock = makeWASocket({
      version,
      auth: state,
      logger: baileysLogger,
      printQRInTerminal: false,
      browser: ["Surokkha Dashboard", "Chrome", "1.0.0"],
      syncFullHistory: false,
      markOnlineOnConnect: false,
    });

    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", async (update) => {
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          currentQrDataUrl = await QRCode.toDataURL(qr, { width: 280, margin: 2 });
          connectionStatus = "qr";
          emitStatus();
        } catch (err) {
          logger.error({ err: err.message }, "Failed to render WhatsApp QR data URL");
        }
      }

      if (connection === "open") {
        currentQrDataUrl = null;
        connectionStatus = "connected";
        connectedPhone = extractPhoneFromJid(sock?.user?.id);
        lastError = null;
        emitStatus();
        logger.info({ phone: connectedPhone }, "WhatsApp Inbox session connected");
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        currentQrDataUrl = null;
        connectedPhone = null;
        sock = null;

        if (loggedOut) {
          connectionStatus = "disconnected";
          lastError = "Logged out from WhatsApp. Scan QR again to reconnect.";
          await WhatsAppAuthModel.deleteMany({});
          emitStatus();
          logger.warn("WhatsApp session logged out; auth state cleared");
        } else {
          connectionStatus = "connecting";
          lastError = lastDisconnect?.error?.message || "Connection closed, reconnecting...";
          emitStatus();
          reconnectTimer = setTimeout(() => {
            void startWhatsAppSession();
          }, 5000);
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (type !== "notify" && type !== "append") return;
      for (const msg of messages || []) {
        const jid = msg?.key?.remoteJid;
        if (!jid || jid === "status@broadcast" || jid.endsWith("@g.us")) continue;
        const body = extractPlainText(msg);
        if (!body) continue;
        const direction = msg.key.fromMe ? "out" : "in";
        const tsMs = Number(msg.messageTimestamp || 0) * 1000 || Date.now();
        await persistMessage({
          jid,
          messageId: msg.key.id || `${tsMs}-${Math.random().toString(36).slice(2, 8)}`,
          direction,
          body,
          pushName: direction === "in" ? msg.pushName || "" : "",
          senderName: direction === "in" ? msg.pushName || "" : "You",
          timestamp: tsMs,
        });
      }
    });

    return getWhatsAppStatus();
  } catch (err) {
    connectionStatus = "disconnected";
    lastError = err.message || "Failed to initialize WhatsApp session";
    emitStatus();
    logger.error({ err: err.message }, "WhatsApp session startup error");
    return getWhatsAppStatus();
  } finally {
    isStarting = false;
  }
};

// Resumes an existing paired WhatsApp session on service startup without generating unsolicited QR
export const resumeWhatsAppIfPaired = async () => {
  try {
    const existing = await WhatsAppAuthModel.findById(CREDS_KEY).lean();
    if (existing?.data) {
      await startWhatsAppSession();
    }
  } catch (err) {
    logger.warn({ err: err.message }, "Skipped WhatsApp auto-resume");
  }
};

// Disconnects and clears stored WhatsApp credentials
export const disconnectWhatsAppSession = async () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }

  try {
    if (sock) {
      await sock.logout().catch(() => {});
      sock.end(undefined);
    }
  } finally {
    sock = null;
    currentQrDataUrl = null;
    connectedPhone = null;
    lastError = null;
    connectionStatus = "disconnected";
    await WhatsAppAuthModel.deleteMany({});
    emitStatus();
  }

  return getWhatsAppStatus();
};

// Gracefully closes the WhatsApp socket during server shutdown without clearing auth
export const stopWhatsAppSession = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (sock) {
    try {
      sock.end(undefined);
    } catch {
      sock = null;
    }
    sock = null;
  }
};

// Sends a plain-text WhatsApp message and persists it to the inbox
export const sendWhatsAppText = async ({ jidOrPhone, text, senderName }) => {
  if (!sock || connectionStatus !== "connected") {
    const err = new Error("WhatsApp is not connected. Pair a session first.");
    err.statusCode = 503;
    throw err;
  }

  const jid = normalizeWhatsAppJid(jidOrPhone);
  if (!jid) {
    const err = new Error("Invalid recipient phone number or JID.");
    err.statusCode = 400;
    throw err;
  }

  const sent = await sock.sendMessage(jid, { text });
  const messageId = sent?.key?.id || `out-${Date.now()}`;

  await persistMessage({
    jid,
    messageId,
    direction: "out",
    body: text,
    senderName: senderName || "Staff",
    timestamp: Date.now(),
  });

  return { jid, messageId };
};
