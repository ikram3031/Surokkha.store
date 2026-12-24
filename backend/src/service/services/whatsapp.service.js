import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import makeWASocket, {
  Browsers,
  BufferJSON,
  DisconnectReason,
  WAMessageStatus,
  downloadMediaMessage,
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
const RECONNECT_DELAYS_MS = [5_000, 15_000, 30_000, 60_000, 300_000];
const STATUS_RANK = { pending: 0, sent: 1, delivered: 2, read: 3 };
const MIME_TO_EXT = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "application/pdf": "pdf",
};
const baileysLogger = pino({ level: "silent" });

let sock = null;
let connectionStatus = "disconnected";
let currentQrDataUrl = null;
let connectedPhone = null;
let lastError = null;
let reconnectTimer = null;
let isStarting = false;
let sessionGeneration = 0;
let reconnectAttempts = 0;
const labelNameMap = new Map();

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

// Extracts quoted reply text and sender label from Baileys contextInfo
const extractQuotedInfo = (msg) => {
  const content = msg?.message;
  const ctx =
    content?.extendedTextMessage?.contextInfo ||
    content?.imageMessage?.contextInfo ||
    content?.videoMessage?.contextInfo ||
    content?.audioMessage?.contextInfo ||
    content?.documentMessage?.contextInfo;
  if (!ctx?.quotedMessage) return { quotedBody: "", quotedSender: "" };
  const quotedBody = extractPlainText({ message: ctx.quotedMessage }) || "[Message]";
  const quotedSender = ctx.participant ? `+${extractPhoneFromJid(ctx.participant)}` : "Quoted";
  return { quotedBody, quotedSender };
};

// Resolves a Baileys message JID to its canonical phone JID when LID mapping is available
const resolveCanonicalJid = async (msg) => {
  const rawJid = msg?.key?.remoteJid || "";
  if (!rawJid || rawJid === "status@broadcast" || rawJid.endsWith("@g.us")) return "";
  if (rawJid.endsWith("@s.whatsapp.net")) return rawJid;
  const alt = msg?.key?.remoteJidAlt;
  if (alt && alt.endsWith("@s.whatsapp.net")) return alt;
  if (rawJid.endsWith("@lid") && sock?.signalRepository?.lidMapping?.getPNForLID) {
    try {
      const pn = await sock.signalRepository.lidMapping.getPNForLID(rawJid);
      if (pn) return normalizeWhatsAppJid(pn);
    } catch {
      return rawJid;
    }
  }
  return rawJid;
};

// Fetches and caches the WhatsApp profile picture URL for a JID when connected
export const fetchWhatsAppAvatar = async (jid) => {
  if (!sock || connectionStatus !== "connected" || !jid) return "";
  try {
    const url = await sock.profilePictureUrl(jid, "image");
    if (url) {
      await WhatsAppChatModel.updateOne({ jid }, { $set: { avatarUrl: url } });
      return url;
    }
  } catch {
    return "";
  }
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

// Maps Baileys numeric receipt status to inbox delivery status
const mapWaStatus = (code) => {
  if (code === WAMessageStatus.READ || code === WAMessageStatus.PLAYED) return "read";
  if (code === WAMessageStatus.DELIVERY_ACK) return "delivered";
  if (code === WAMessageStatus.SERVER_ACK) return "sent";
  return "pending";
};

// Saves an inbox image buffer under uploads/inbox/<YY><MM> and returns its public URL
const saveInboxImageBuffer = async (buffer, mimeType = "image/jpeg") => {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const folder = `${yy}${mm}`;
  const cleanMime = String(mimeType || "image/jpeg").split(";")[0].trim().toLowerCase();
  const ext = MIME_TO_EXT[cleanMime] || "jpg";
  const dirPath = path.join(process.cwd(), "uploads", "inbox", folder);
  await fs.mkdir(dirPath, { recursive: true });
  const filename = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  await fs.writeFile(path.join(dirPath, filename), buffer);
  return {
    mediaUrl: `/uploads/inbox/${folder}/${filename}`,
    mediaMime: cleanMime,
  };
};

// Persists incoming or outgoing WhatsApp messages and notifies dashboard
const persistMessage = async ({
  jid,
  messageId,
  direction,
  body,
  pushName,
  senderName,
  timestamp,
  messageType = "text",
  mediaUrl = "",
  mediaMime = "",
  status = "sent",
  quotedBody = "",
  quotedSender = "",
  marketingCampaignId = null,
  marketingRecipientKey = "",
  marketingSenderPhone = "",
}) => {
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
          messageType,
          mediaUrl,
          mediaMime,
          status,
          quotedBody,
          quotedSender,
          timestamp: ts,
          ...(marketingCampaignId ? { marketingCampaignId } : {}),
          ...(marketingRecipientKey ? { marketingRecipientKey } : {}),
          ...(marketingSenderPhone ? { marketingSenderPhone } : {}),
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
      lastStatus: status,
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
      messageType,
      mediaUrl,
      mediaMime,
      status,
      quotedBody,
      quotedSender,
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

// Closes any active WhatsApp socket and clears pending reconnect timers
const closeActiveSocket = () => {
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

// Formats a millisecond delay into a short human-readable label
const formatRetryDelay = (ms) => {
  const sec = Math.round(ms / 1000);
  return sec >= 60 ? `${Math.round(sec / 60)}m` : `${sec}s`;
};

// Starts or resumes the Baileys WhatsApp Web socket inside the service backend
export const startWhatsAppSession = async ({ resetRetries = false, fresh = false } = {}) => {
  if (resetRetries || fresh) {
    reconnectAttempts = 0;
  }
  if (!fresh && (isStarting || connectionStatus === "connected")) {
    return getWhatsAppStatus();
  }

  isStarting = true;
  lastError = null;
  currentQrDataUrl = null;
  connectionStatus = "connecting";
  emitStatus();

  const myGen = ++sessionGeneration;

  try {
    closeActiveSocket();

    if (fresh) {
      await WhatsAppAuthModel.deleteMany({});
    }

    const { state, saveCreds } = await useMongoAuthState();

    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest?.version;
    } catch (err) {
      logger.warn({ err: err.message }, "fetchLatestBaileysVersion failed, using Baileys default");
    }

    sock = makeWASocket({
      ...(version ? { version } : {}),
      auth: state,
      logger: baileysLogger,
      printQRInTerminal: false,
      browser: Browsers.ubuntu("Chrome"),
      keepAliveIntervalMs: 25_000,
      connectTimeoutMs: 60_000,
      syncFullHistory: false,
      markOnlineOnConnect: false,
    });

    sock.ev.on("creds.update", async () => {
      if (myGen !== sessionGeneration) return;
      await saveCreds();
    });

    sock.ev.on("connection.update", async (update) => {
      if (myGen !== sessionGeneration) return;
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          reconnectAttempts = 0;
          currentQrDataUrl = await QRCode.toDataURL(qr, {
            width: 512,
            margin: 4,
            errorCorrectionLevel: "M",
          });
          connectionStatus = "qr";
          lastError = null;
          emitStatus();
          logger.info("WhatsApp QR code generated and awaiting scan");
        } catch (err) {
          logger.error({ err: err.message }, "Failed to render WhatsApp QR data URL");
        }
      }

      if (connection === "open") {
        reconnectAttempts = 0;
        currentQrDataUrl = null;
        connectionStatus = "connected";
        connectedPhone = extractPhoneFromJid(sock?.user?.id);
        lastError = null;
        emitStatus();
        logger.info({ phone: connectedPhone }, "WhatsApp Inbox session connected");
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const errMessage = lastDisconnect?.error?.message || "Connection closed";
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        const badSession = statusCode === DisconnectReason.badSession;
        const restartRequired = statusCode === DisconnectReason.restartRequired;
        const isRegistered = Boolean(state?.creds?.registered);

        currentQrDataUrl = null;
        connectedPhone = null;
        sock = null;

        logger.warn(
          { statusCode, errMessage, isRegistered, reconnectAttempts },
          "WhatsApp connection closed"
        );

        if (loggedOut || ((badSession || statusCode === 405) && !isRegistered)) {
          reconnectAttempts = 0;
          connectionStatus = "disconnected";
          lastError = loggedOut
            ? "Logged out from WhatsApp. Scan QR again to reconnect."
            : `WhatsApp rejected session (code ${statusCode || "unknown"}). Click Fresh QR to retry.`;
          await WhatsAppAuthModel.deleteMany({});
          emitStatus();
          logger.warn({ statusCode }, "WhatsApp auth state cleared after fatal disconnect");
        } else if (restartRequired || reconnectAttempts < RECONNECT_DELAYS_MS.length) {
          const delayMs = restartRequired ? 1000 : RECONNECT_DELAYS_MS[reconnectAttempts];
          reconnectAttempts += 1;
          connectionStatus = "connecting";
          lastError = restartRequired
            ? "Completing pairing, reconnecting..."
            : `${errMessage} — retrying in ${formatRetryDelay(delayMs)} (${reconnectAttempts}/${RECONNECT_DELAYS_MS.length})`;
          emitStatus();
          reconnectTimer = setTimeout(() => {
            void startWhatsAppSession();
          }, delayMs);
        } else {
          reconnectAttempts = 0;
          connectionStatus = "disconnected";
          lastError = `Disconnected after ${RECONNECT_DELAYS_MS.length} reconnect attempts (${errMessage}). Click Connect to retry or Fresh QR to re-link.`;
          emitStatus();
          logger.error({ statusCode, errMessage }, "WhatsApp reconnect schedule exhausted");
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (myGen !== sessionGeneration) return;
      if (type !== "notify" && type !== "append") return;
      for (const msg of messages || []) {
        const jid = await resolveCanonicalJid(msg);
        if (!jid) continue;
        const body = extractPlainText(msg);
        if (!body) continue;
        const direction = msg.key.fromMe ? "out" : "in";
        const tsMs = Number(msg.messageTimestamp || 0) * 1000 || Date.now();
        const messageId = msg.key.id || `${tsMs}-${Math.random().toString(36).slice(2, 8)}`;
        const alreadyExists = msg.key?.id
          ? await WhatsAppMessageModel.exists({ jid, messageId })
          : null;
        if (alreadyExists) continue;

        let messageType = "text";
        let mediaUrl = "";
        let mediaMime = "";
        if (msg.message?.imageMessage) {
          messageType = "image";
          try {
            const buffer = await downloadMediaMessage(
              msg,
              "buffer",
              {},
              { logger: baileysLogger, reuploadRequest: sock.updateMediaMessage }
            );
            if (Buffer.isBuffer(buffer) && buffer.length > 0) {
              const saved = await saveInboxImageBuffer(buffer, msg.message.imageMessage.mimetype);
              mediaUrl = saved.mediaUrl;
              mediaMime = saved.mediaMime;
            }
          } catch (err) {
            logger.warn({ err: err.message, messageId }, "Failed to download WhatsApp image media");
          }
        }

        const status = direction === "out" ? mapWaStatus(msg.status ?? WAMessageStatus.SERVER_ACK) : "read";
        const { quotedBody, quotedSender } = extractQuotedInfo(msg);
        await persistMessage({
          jid,
          messageId,
          direction,
          body,
          pushName: direction === "in" ? msg.pushName || "" : "",
          senderName: direction === "in" ? msg.pushName || "" : "You",
          timestamp: tsMs,
          messageType,
          mediaUrl,
          mediaMime,
          status,
          quotedBody,
          quotedSender,
        });
      }
    });

    sock.ev.on("messages.update", async (updates) => {
      if (myGen !== sessionGeneration) return;
      for (const item of updates || []) {
        const rawStatus = item?.update?.status;
        const messageId = item?.key?.id;
        if (rawStatus === undefined || !messageId) continue;
        const nextStatus = mapWaStatus(rawStatus);
        const existing = await WhatsAppMessageModel.findOne({ messageId, direction: "out" }).lean();
        if (!existing) continue;
        const currentRank = STATUS_RANK[existing.status] ?? 0;
        const nextRank = STATUS_RANK[nextStatus] ?? 0;
        if (nextRank <= currentRank) continue;

        await WhatsAppMessageModel.updateOne(
          { _id: existing._id },
          { $set: { status: nextStatus } }
        );
        await WhatsAppChatModel.updateOne(
          { jid: existing.jid, lastDirection: "out" },
          { $set: { lastStatus: nextStatus } }
        );
        broadcastEvent("WHATSAPP_MESSAGE_STATUS", {
          jid: existing.jid,
          messageId,
          status: nextStatus,
        });
      }
    });

    sock.ev.on("call", async (calls) => {
      if (myGen !== sessionGeneration) return;
      for (const call of calls || []) {
        if (call.status !== "offer") continue;
        const jid = normalizeWhatsAppJid(call.from || call.chatId);
        if (!jid) continue;
        const body = call.isVideo ? "Incoming Video Call" : "Incoming Voice Call";
        await persistMessage({
          jid,
          messageId: `call-${call.id || Date.now()}`,
          direction: "in",
          body,
          senderName: "",
          messageType: "call",
          timestamp: Date.now(),
        });
      }
    });

    sock.ev.on("labels.edit", (label) => {
      if (myGen !== sessionGeneration || !label?.id) return;
      if (label.deleted) {
        labelNameMap.delete(label.id);
      } else if (label.name) {
        labelNameMap.set(label.id, label.name);
      }
    });

    sock.ev.on("labels.association", async ({ association, type }) => {
      if (myGen !== sessionGeneration) return;
      if (!association || association.type !== "chat") return;
      const jid = normalizeWhatsAppJid(association.chatId);
      const labelName = labelNameMap.get(association.labelId);
      if (!jid || !labelName) return;
      const op = type === "remove" ? { $pull: { tags: labelName } } : { $addToSet: { tags: labelName } };
      const updated = await WhatsAppChatModel.findOneAndUpdate({ jid }, op, { new: true }).lean();
      if (updated) {
        broadcastEvent("WHATSAPP_CHAT_UPDATED", { chat: updated });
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
export const sendWhatsAppText = async ({
  jidOrPhone,
  text,
  senderName,
  pushName = "",
  quotedBody = "",
  quotedSender = "",
  marketingCampaignId = null,
  marketingRecipientKey = "",
  marketingSenderPhone = "",
}) => {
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
    pushName,
    senderName: senderName || "Staff",
    status: "sent",
    quotedBody,
    quotedSender,
    timestamp: Date.now(),
    marketingCampaignId,
    marketingRecipientKey,
    marketingSenderPhone,
  });

  return { jid, messageId };
};

// Sends an image WhatsApp message, stores it in uploads/inbox/<YY><MM>, and persists it
export const sendWhatsAppImage = async ({
  jidOrPhone,
  buffer,
  mimeType = "image/jpeg",
  caption = "",
  senderName,
  pushName = "",
  quotedBody = "",
  quotedSender = "",
}) => {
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

  const saved = await saveInboxImageBuffer(buffer, mimeType);
  const cleanCaption = String(caption || "").trim();
  const sent = await sock.sendMessage(jid, {
    image: buffer,
    mimetype: saved.mediaMime,
    ...(cleanCaption ? { caption: cleanCaption } : {}),
  });
  const messageId = sent?.key?.id || `out-img-${Date.now()}`;

  await persistMessage({
    jid,
    messageId,
    direction: "out",
    body: cleanCaption || "[Image]",
    pushName,
    senderName: senderName || "Staff",
    messageType: "image",
    mediaUrl: saved.mediaUrl,
    mediaMime: saved.mediaMime,
    status: "sent",
    quotedBody,
    quotedSender,
    timestamp: Date.now(),
    marketingCampaignId,
    marketingRecipientKey,
    marketingSenderPhone,
  });

  return { jid, messageId, mediaUrl: saved.mediaUrl };
};

// Sends a document WhatsApp message, stores it in uploads/inbox/<YY><MM>, and persists it
export const sendWhatsAppDocument = async ({
  jidOrPhone,
  buffer,
  mimeType = "application/pdf",
  fileName = "document.pdf",
  caption = "",
  senderName,
  pushName = "",
  quotedBody = "",
  quotedSender = "",
}) => {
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

  const saved = await saveInboxImageBuffer(buffer, mimeType);
  const cleanCaption = String(caption || "").trim();
  const cleanFileName = String(fileName || "document.pdf").trim() || "document.pdf";
  const sent = await sock.sendMessage(jid, {
    document: buffer,
    mimetype: saved.mediaMime || "application/pdf",
    fileName: cleanFileName,
    ...(cleanCaption ? { caption: cleanCaption } : {}),
  });
  const messageId = sent?.key?.id || `out-doc-${Date.now()}`;

  await persistMessage({
    jid,
    messageId,
    direction: "out",
    body: cleanCaption || `[Document] ${cleanFileName}`,
    pushName,
    senderName: senderName || "Staff",
    messageType: "document",
    mediaUrl: saved.mediaUrl,
    mediaMime: saved.mediaMime,
    status: "sent",
    quotedBody,
    quotedSender,
    timestamp: Date.now(),
    marketingCampaignId,
    marketingRecipientKey,
    marketingSenderPhone,
  });

  return { jid, messageId, mediaUrl: saved.mediaUrl, fileName: cleanFileName };
};

// Checks whether a batch of phone numbers are registered on WhatsApp via active session
export const checkWhatsAppNumbers = async (phones = []) => {
  if (!sock || connectionStatus !== "connected") {
    const err = new Error("WhatsApp is not connected. Connect your WhatsApp session first.");
    err.statusCode = 503;
    throw err;
  }

  const normalizedPairs = [];
  const jidSet = new Set();

  for (const raw of phones.slice(0, 50)) {
    const jid = normalizeWhatsAppJid(raw);
    if (!jid) continue;
    normalizedPairs.push({ raw: String(raw), jid });
    jidSet.add(jid);
  }

  const uniqueJids = Array.from(jidSet);
  const lookupMap = new Map();

  if (uniqueJids.length > 0 && typeof sock.onWhatsApp === "function") {
    const responses = await sock.onWhatsApp(...uniqueJids);
    for (const item of responses || []) {
      const key = extractPhoneFromJid(item?.jid || "");
      if (key) {
        lookupMap.set(key.slice(-10), { exists: Boolean(item?.exists), jid: item?.jid || "" });
      }
    }
  }

  const results = {};
  for (const { raw, jid } of normalizedPairs) {
    const tail = extractPhoneFromJid(jid).slice(-10);
    const matched = lookupMap.get(tail);
    results[raw] = {
      exists: Boolean(matched?.exists),
      jid: matched?.jid || jid,
    };
  }

  return results;
};
