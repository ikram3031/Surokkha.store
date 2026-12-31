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
import { WhatsAppAuthModel, WhatsAppAccountModel } from "../../common/models/whatsappAuth.model.js";
import { WhatsAppChatModel, WhatsAppMessageModel } from "../../common/models/whatsappMessage.model.js";

const DEFAULT_ACCOUNT_ID = "default";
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

const sessions = new Map();
let indexesMigrated = false;

// Normalizes an accountId string with fallback to default
export const resolveAccountId = (accountId) => {
  const clean = String(accountId || "").trim();
  return clean || DEFAULT_ACCOUNT_ID;
};

// Returns or initializes the in-memory session state object for an account
const getSessionState = (accountId) => {
  const id = resolveAccountId(accountId);
  let state = sessions.get(id);
  if (!state) {
    state = {
      accountId: id,
      sock: null,
      connectionStatus: "disconnected",
      currentQrDataUrl: null,
      connectedPhone: null,
      lastError: null,
      reconnectTimer: null,
      isStarting: false,
      sessionGeneration: 0,
      reconnectAttempts: 0,
      labelNameMap: new Map(),
    };
    sessions.set(id, state);
  }
  return state;
};

// Builds the MongoDB auth document key for a given account and Baileys key
const authDocKey = (accountId, key) => {
  const id = resolveAccountId(accountId);
  return id === DEFAULT_ACCOUNT_ID ? key : `${id}:${key}`;
};

// Deletes all stored Baileys auth keys belonging to a specific account
const clearAccountAuth = async (accountId) => {
  const id = resolveAccountId(accountId);
  if (id === DEFAULT_ACCOUNT_ID) {
    await WhatsAppAuthModel.deleteMany({ _id: { $not: /:/ } });
    return;
  }
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await WhatsAppAuthModel.deleteMany({ _id: new RegExp(`^${escaped}:`) });
};

// Ensures the default account record exists and drops legacy single-account unique indexes once
const ensureAccountsAndIndexes = async () => {
  const existingDefault = await WhatsAppAccountModel.findOne({ accountId: DEFAULT_ACCOUNT_ID }).lean();
  if (!existingDefault) {
    await WhatsAppAccountModel.create({
      accountId: DEFAULT_ACCOUNT_ID,
      name: "Main Inbox",
      isDefault: true,
      sortOrder: 0,
    }).catch(() => {});
  }
  if (indexesMigrated) return;
  indexesMigrated = true;
  try {
    await WhatsAppChatModel.collection.dropIndex("jid_1").catch(() => {});
    await WhatsAppMessageModel.collection.dropIndex("jid_1_messageId_1").catch(() => {});
    await WhatsAppChatModel.syncIndexes().catch(() => {});
    await WhatsAppMessageModel.syncIndexes().catch(() => {});
  } catch {
    indexesMigrated = true;
  }
};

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
const resolveCanonicalJid = async (session, msg) => {
  const rawJid = msg?.key?.remoteJid || "";
  if (!rawJid || rawJid === "status@broadcast" || rawJid.endsWith("@g.us")) return "";
  if (rawJid.endsWith("@s.whatsapp.net")) return rawJid;
  const alt = msg?.key?.remoteJidAlt;
  if (alt && alt.endsWith("@s.whatsapp.net")) return alt;
  if (rawJid.endsWith("@lid") && session?.sock?.signalRepository?.lidMapping?.getPNForLID) {
    try {
      const pn = await session.sock.signalRepository.lidMapping.getPNForLID(rawJid);
      if (pn) return normalizeWhatsAppJid(pn);
    } catch {
      return rawJid;
    }
  }
  return rawJid;
};

// Fetches and caches the WhatsApp profile picture URL for a JID when connected
export const fetchWhatsAppAvatar = async (jid, accountId = DEFAULT_ACCOUNT_ID) => {
  const id = resolveAccountId(accountId);
  const session = getSessionState(id);
  if (!session.sock || session.connectionStatus !== "connected" || !jid) return "";
  try {
    const url = await session.sock.profilePictureUrl(jid, "image");
    if (url) {
      await WhatsAppChatModel.updateOne({ accountId: id, jid }, { $set: { avatarUrl: url } });
      return url;
    }
  } catch {
    return "";
  }
  return "";
};

// Returns public WhatsApp connection status without exposing session secrets
export const getWhatsAppStatus = (accountId = DEFAULT_ACCOUNT_ID) => {
  const id = resolveAccountId(accountId);
  const session = getSessionState(id);
  return {
    accountId: id,
    status: session.connectionStatus,
    connectedPhone: session.connectedPhone,
    qrDataUrl: session.connectionStatus === "qr" ? session.currentQrDataUrl : null,
    lastError: session.lastError,
  };
};

// Broadcasts current WhatsApp connection state to authenticated dashboard WebSocket clients
const emitStatus = (accountId) => {
  broadcastEvent("WHATSAPP_STATUS", getWhatsAppStatus(accountId));
};

// Lists all configured WhatsApp inbox accounts merged with live session status and unread counts
export const listWhatsAppAccounts = async () => {
  await ensureAccountsAndIndexes();
  const [accounts, unreadAgg] = await Promise.all([
    WhatsAppAccountModel.find({}).sort({ sortOrder: 1, createdAt: 1 }).lean(),
    WhatsAppChatModel.aggregate([
      { $match: { unreadCount: { $gt: 0 } } },
      { $group: { _id: { $ifNull: ["$accountId", DEFAULT_ACCOUNT_ID] }, unreadCount: { $sum: "$unreadCount" } } },
    ]),
  ]);
  const unreadMap = new Map(unreadAgg.map((r) => [String(r._id || DEFAULT_ACCOUNT_ID), Number(r.unreadCount || 0)]));
  return accounts.map((acc) => {
    const live = getWhatsAppStatus(acc.accountId);
    return {
      accountId: acc.accountId,
      name: acc.name,
      isDefault: Boolean(acc.isDefault),
      status: live.status,
      connectedPhone: live.connectedPhone || acc.phone || null,
      qrDataUrl: live.qrDataUrl,
      lastError: live.lastError,
      unreadCount: unreadMap.get(acc.accountId) || 0,
    };
  });
};

// Creates a new WhatsApp inbox account profile
export const createWhatsAppAccount = async ({ name }) => {
  await ensureAccountsAndIndexes();
  const cleanName = String(name || "").trim();
  if (!cleanName) {
    const err = new Error("Inbox name is required.");
    err.statusCode = 400;
    throw err;
  }
  const accountId = `wa-${Date.now().toString(36)}-${crypto.randomBytes(2).toString("hex")}`;
  const count = await WhatsAppAccountModel.countDocuments();
  const created = await WhatsAppAccountModel.create({
    accountId,
    name: cleanName,
    isDefault: false,
    sortOrder: count,
  });
  return {
    accountId: created.accountId,
    name: created.name,
    isDefault: false,
    status: "disconnected",
    connectedPhone: null,
    qrDataUrl: null,
    lastError: null,
    unreadCount: 0,
  };
};

// Renames an existing WhatsApp inbox account profile
export const renameWhatsAppAccount = async (accountId, name) => {
  const id = resolveAccountId(accountId);
  const cleanName = String(name || "").trim();
  if (!cleanName) {
    const err = new Error("Inbox name is required.");
    err.statusCode = 400;
    throw err;
  }
  const updated = await WhatsAppAccountModel.findOneAndUpdate(
    { accountId: id },
    { $set: { name: cleanName } },
    { new: true }
  ).lean();
  if (!updated) {
    const err = new Error("Inbox account not found.");
    err.statusCode = 404;
    throw err;
  }
  return updated;
};

// Disconnects and removes a non-default WhatsApp inbox account and its auth credentials
export const deleteWhatsAppAccount = async (accountId) => {
  const id = resolveAccountId(accountId);
  if (id === DEFAULT_ACCOUNT_ID) {
    const err = new Error("The default Main Inbox cannot be deleted.");
    err.statusCode = 400;
    throw err;
  }
  await disconnectWhatsAppSession(id);
  sessions.delete(id);
  await WhatsAppAccountModel.deleteOne({ accountId: id });
  await WhatsAppChatModel.deleteMany({ accountId: id });
  await WhatsAppMessageModel.deleteMany({ accountId: id });
  return { deleted: true, accountId: id };
};

// Provides MongoDB-backed Baileys auth state scoped to a specific accountId
const useMongoAuthState = async (accountId) => {
  const id = resolveAccountId(accountId);
  const credsDocKey = authDocKey(id, CREDS_KEY);

  const readData = async (docKey) => {
    const doc = await WhatsAppAuthModel.findById(docKey).lean();
    return doc?.data ? deserializeAuthData(doc.data) : null;
  };

  const writeData = async (docKey, data) => {
    await WhatsAppAuthModel.findByIdAndUpdate(
      docKey,
      { $set: { data: serializeAuthData(data) } },
      { upsert: true }
    );
  };

  const creds = (await readData(credsDocKey)) || initAuthCreds();

  return {
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const result = {};
          const keys = ids.map((itemId) => authDocKey(id, `${type}-${itemId}`));
          const docs = await WhatsAppAuthModel.find({ _id: { $in: keys } }).lean();
          const docMap = new Map(docs.map((d) => [d._id, d.data]));
          for (const itemId of ids) {
            const raw = docMap.get(authDocKey(id, `${type}-${itemId}`));
            if (raw) {
              result[itemId] = deserializeAuthData(raw);
            }
          }
          return result;
        },
        set: async (data) => {
          const ops = [];
          for (const [category, entries] of Object.entries(data)) {
            for (const [itemId, value] of Object.entries(entries)) {
              const key = authDocKey(id, `${category}-${itemId}`);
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
      await writeData(credsDocKey, creds);
    },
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
  accountId = DEFAULT_ACCOUNT_ID,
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
  const id = resolveAccountId(accountId);
  const phone = extractPhoneFromJid(jid);
  const ts = timestamp ? new Date(timestamp) : new Date();

  try {
    await WhatsAppMessageModel.updateOne(
      { accountId: id, jid, messageId },
      {
        $setOnInsert: {
          accountId: id,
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
      accountId: id,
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

  const [chat, accountDoc] = await Promise.all([
    WhatsAppChatModel.findOneAndUpdate({ accountId: id, jid }, chatUpdate, {
      upsert: true,
      new: true,
    }).lean(),
    WhatsAppAccountModel.findOne({ accountId: id }).select("name").lean(),
  ]);

  broadcastEvent("WHATSAPP_MESSAGE", {
    accountId: id,
    accountName: accountDoc?.name || "Main Inbox",
    chat,
    message: {
      accountId: id,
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

// Closes any active WhatsApp socket and clears pending reconnect timers for an account
const closeActiveSocket = (session) => {
  if (session.reconnectTimer) {
    clearTimeout(session.reconnectTimer);
    session.reconnectTimer = null;
  }
  if (session.sock) {
    try {
      session.sock.end(undefined);
    } catch {
      session.sock = null;
    }
    session.sock = null;
  }
};

// Formats a millisecond delay into a short human-readable label
const formatRetryDelay = (ms) => {
  const sec = Math.round(ms / 1000);
  return sec >= 60 ? `${Math.round(sec / 60)}m` : `${sec}s`;
};

// Starts or resumes a Baileys WhatsApp Web socket for the specified account
export const startWhatsAppSession = async ({ accountId = DEFAULT_ACCOUNT_ID, resetRetries = false, fresh = false } = {}) => {
  const id = resolveAccountId(accountId);
  await ensureAccountsAndIndexes();
  const session = getSessionState(id);

  if (resetRetries || fresh) {
    session.reconnectAttempts = 0;
  }
  if (!fresh && (session.isStarting || session.connectionStatus === "connected")) {
    return getWhatsAppStatus(id);
  }

  session.isStarting = true;
  session.lastError = null;
  session.currentQrDataUrl = null;
  session.connectionStatus = "connecting";
  emitStatus(id);

  const myGen = ++session.sessionGeneration;

  try {
    closeActiveSocket(session);

    if (fresh) {
      await clearAccountAuth(id);
    }

    const { state, saveCreds } = await useMongoAuthState(id);

    let version;
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest?.version;
    } catch (err) {
      logger.warn({ err: err.message, accountId: id }, "fetchLatestBaileysVersion failed, using Baileys default");
    }

    const sock = makeWASocket({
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
    session.sock = sock;

    sock.ev.on("creds.update", async () => {
      if (myGen !== session.sessionGeneration) return;
      await saveCreds();
    });

    sock.ev.on("connection.update", async (update) => {
      if (myGen !== session.sessionGeneration) return;
      const { connection, lastDisconnect, qr } = update;

      if (qr) {
        try {
          session.reconnectAttempts = 0;
          session.currentQrDataUrl = await QRCode.toDataURL(qr, {
            width: 512,
            margin: 4,
            errorCorrectionLevel: "M",
          });
          session.connectionStatus = "qr";
          session.lastError = null;
          emitStatus(id);
          logger.info({ accountId: id }, "WhatsApp QR code generated and awaiting scan");
        } catch (err) {
          logger.error({ err: err.message, accountId: id }, "Failed to render WhatsApp QR data URL");
        }
      }

      if (connection === "open") {
        session.reconnectAttempts = 0;
        session.currentQrDataUrl = null;
        session.connectionStatus = "connected";
        session.connectedPhone = extractPhoneFromJid(sock?.user?.id);
        session.lastError = null;
        await WhatsAppAccountModel.updateOne(
          { accountId: id },
          { $set: { phone: session.connectedPhone || "", status: "connected" } }
        ).catch(() => {});
        emitStatus(id);
        logger.info({ accountId: id, phone: session.connectedPhone }, "WhatsApp Inbox session connected");
      }

      if (connection === "close") {
        const statusCode = lastDisconnect?.error?.output?.statusCode;
        const errMessage = lastDisconnect?.error?.message || "Connection closed";
        const loggedOut = statusCode === DisconnectReason.loggedOut;
        const badSession = statusCode === DisconnectReason.badSession;
        const restartRequired = statusCode === DisconnectReason.restartRequired;
        const isRegistered = Boolean(state?.creds?.registered);

        session.currentQrDataUrl = null;
        session.connectedPhone = null;
        session.sock = null;

        logger.warn(
          { accountId: id, statusCode, errMessage, isRegistered, reconnectAttempts: session.reconnectAttempts },
          "WhatsApp connection closed"
        );

        if (loggedOut || ((badSession || statusCode === 405) && !isRegistered)) {
          session.reconnectAttempts = 0;
          session.connectionStatus = "disconnected";
          session.lastError = loggedOut
            ? "Logged out from WhatsApp. Scan QR again to reconnect."
            : `WhatsApp rejected session (code ${statusCode || "unknown"}). Click Fresh QR to retry.`;
          await clearAccountAuth(id);
          await WhatsAppAccountModel.updateOne(
            { accountId: id },
            { $set: { phone: "", status: "disconnected" } }
          ).catch(() => {});
          emitStatus(id);
          logger.warn({ accountId: id, statusCode }, "WhatsApp auth state cleared after fatal disconnect");
        } else if (restartRequired || session.reconnectAttempts < RECONNECT_DELAYS_MS.length) {
          const delayMs = restartRequired ? 1000 : RECONNECT_DELAYS_MS[session.reconnectAttempts];
          session.reconnectAttempts += 1;
          session.connectionStatus = "connecting";
          session.lastError = restartRequired
            ? "Completing pairing, reconnecting..."
            : `${errMessage} — retrying in ${formatRetryDelay(delayMs)} (${session.reconnectAttempts}/${RECONNECT_DELAYS_MS.length})`;
          emitStatus(id);
          session.reconnectTimer = setTimeout(() => {
            void startWhatsAppSession({ accountId: id });
          }, delayMs);
        } else {
          session.reconnectAttempts = 0;
          session.connectionStatus = "disconnected";
          session.lastError = `Disconnected after ${RECONNECT_DELAYS_MS.length} reconnect attempts (${errMessage}). Click Connect to retry or Fresh QR to re-link.`;
          emitStatus(id);
          logger.error({ accountId: id, statusCode, errMessage }, "WhatsApp reconnect schedule exhausted");
        }
      }
    });

    sock.ev.on("messages.upsert", async ({ messages, type }) => {
      if (myGen !== session.sessionGeneration) return;
      if (type !== "notify" && type !== "append") return;
      for (const msg of messages || []) {
        const jid = await resolveCanonicalJid(session, msg);
        if (!jid) continue;
        const body = extractPlainText(msg);
        if (!body) continue;
        const direction = msg.key.fromMe ? "out" : "in";
        const tsMs = Number(msg.messageTimestamp || 0) * 1000 || Date.now();
        const messageId = msg.key.id || `${tsMs}-${Math.random().toString(36).slice(2, 8)}`;
        const alreadyExists = msg.key?.id
          ? await WhatsAppMessageModel.exists({ accountId: id, jid, messageId })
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
            logger.warn({ err: err.message, messageId, accountId: id }, "Failed to download WhatsApp image media");
          }
        }

        const status = direction === "out" ? mapWaStatus(msg.status ?? WAMessageStatus.SERVER_ACK) : "read";
        const { quotedBody, quotedSender } = extractQuotedInfo(msg);
        await persistMessage({
          accountId: id,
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
      if (myGen !== session.sessionGeneration) return;
      for (const item of updates || []) {
        const rawStatus = item?.update?.status;
        const messageId = item?.key?.id;
        if (rawStatus === undefined || !messageId) continue;
        const nextStatus = mapWaStatus(rawStatus);
        const existing = await WhatsAppMessageModel.findOne({ accountId: id, messageId, direction: "out" }).lean();
        if (!existing) continue;
        const currentRank = STATUS_RANK[existing.status] ?? 0;
        const nextRank = STATUS_RANK[nextStatus] ?? 0;
        if (nextRank <= currentRank) continue;

        await WhatsAppMessageModel.updateOne(
          { _id: existing._id },
          { $set: { status: nextStatus } }
        );
        await WhatsAppChatModel.updateOne(
          { accountId: id, jid: existing.jid, lastDirection: "out" },
          { $set: { lastStatus: nextStatus } }
        );
        broadcastEvent("WHATSAPP_MESSAGE_STATUS", {
          accountId: id,
          jid: existing.jid,
          messageId,
          status: nextStatus,
        });
      }
    });

    sock.ev.on("call", async (calls) => {
      if (myGen !== session.sessionGeneration) return;
      for (const call of calls || []) {
        if (call.status !== "offer") continue;
        const jid = normalizeWhatsAppJid(call.from || call.chatId);
        if (!jid) continue;
        const body = call.isVideo ? "Incoming Video Call" : "Incoming Voice Call";
        await persistMessage({
          accountId: id,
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
      if (myGen !== session.sessionGeneration || !label?.id) return;
      if (label.deleted) {
        session.labelNameMap.delete(label.id);
      } else if (label.name) {
        session.labelNameMap.set(label.id, label.name);
      }
    });

    sock.ev.on("labels.association", async ({ association, type }) => {
      if (myGen !== session.sessionGeneration) return;
      if (!association || association.type !== "chat") return;
      const jid = normalizeWhatsAppJid(association.chatId);
      const labelName = session.labelNameMap.get(association.labelId);
      if (!jid || !labelName) return;
      const op = type === "remove" ? { $pull: { tags: labelName } } : { $addToSet: { tags: labelName } };
      const updated = await WhatsAppChatModel.findOneAndUpdate({ accountId: id, jid }, op, { new: true }).lean();
      if (updated) {
        broadcastEvent("WHATSAPP_CHAT_UPDATED", { accountId: id, chat: updated });
      }
    });

    return getWhatsAppStatus(id);
  } catch (err) {
    session.connectionStatus = "disconnected";
    session.lastError = err.message || "Failed to initialize WhatsApp session";
    emitStatus(id);
    logger.error({ err: err.message, accountId: id }, "WhatsApp session startup error");
    return getWhatsAppStatus(id);
  } finally {
    session.isStarting = false;
  }
};

// Resumes all previously paired WhatsApp sessions on service startup without generating unsolicited QR
export const resumeWhatsAppIfPaired = async () => {
  try {
    await ensureAccountsAndIndexes();
    const accounts = await WhatsAppAccountModel.find({}).lean();
    for (const acc of accounts) {
      const existing = await WhatsAppAuthModel.findById(authDocKey(acc.accountId, CREDS_KEY)).lean();
      if (existing?.data) {
        await startWhatsAppSession({ accountId: acc.accountId });
      }
    }
  } catch (err) {
    logger.warn({ err: err.message }, "Skipped WhatsApp auto-resume");
  }
};

// Disconnects and clears stored WhatsApp credentials for a specific account
export const disconnectWhatsAppSession = async (accountId = DEFAULT_ACCOUNT_ID) => {
  const id = resolveAccountId(accountId);
  const session = getSessionState(id);
  if (session.reconnectTimer) {
    clearTimeout(session.reconnectTimer);
    session.reconnectTimer = null;
  }

  try {
    if (session.sock) {
      await session.sock.logout().catch(() => {});
      session.sock.end(undefined);
    }
  } finally {
    session.sock = null;
    session.currentQrDataUrl = null;
    session.connectedPhone = null;
    session.lastError = null;
    session.connectionStatus = "disconnected";
    await clearAccountAuth(id);
    await WhatsAppAccountModel.updateOne(
      { accountId: id },
      { $set: { phone: "", status: "disconnected" } }
    ).catch(() => {});
    emitStatus(id);
  }

  return getWhatsAppStatus(id);
};

// Gracefully closes one or all WhatsApp sockets during server shutdown without clearing auth
export const stopWhatsAppSession = (accountId = null) => {
  if (accountId) {
    const session = sessions.get(resolveAccountId(accountId));
    if (session) closeActiveSocket(session);
    return;
  }
  for (const session of sessions.values()) {
    closeActiveSocket(session);
  }
};

// Returns an active connected session or throws a 503 error
const requireConnectedSession = (accountId) => {
  const id = resolveAccountId(accountId);
  const session = getSessionState(id);
  if (!session.sock || session.connectionStatus !== "connected") {
    const err = new Error("WhatsApp is not connected. Pair a session first.");
    err.statusCode = 503;
    throw err;
  }
  return { id, session };
};

// Sends a plain-text WhatsApp message and persists it to the inbox
export const sendWhatsAppText = async ({
  accountId = DEFAULT_ACCOUNT_ID,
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
  const { id, session } = requireConnectedSession(accountId);
  const jid = normalizeWhatsAppJid(jidOrPhone);
  if (!jid) {
    const err = new Error("Invalid recipient phone number or JID.");
    err.statusCode = 400;
    throw err;
  }

  const sent = await session.sock.sendMessage(jid, { text });
  const messageId = sent?.key?.id || `out-${Date.now()}`;

  await persistMessage({
    accountId: id,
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

  return { accountId: id, jid, messageId };
};

// Sends an image WhatsApp message, stores it in uploads/inbox/<YY><MM>, and persists it
export const sendWhatsAppImage = async ({
  accountId = DEFAULT_ACCOUNT_ID,
  jidOrPhone,
  buffer,
  mimeType = "image/jpeg",
  caption = "",
  senderName,
  pushName = "",
  quotedBody = "",
  quotedSender = "",
  marketingCampaignId = null,
  marketingRecipientKey = "",
  marketingSenderPhone = "",
}) => {
  const { id, session } = requireConnectedSession(accountId);
  const jid = normalizeWhatsAppJid(jidOrPhone);
  if (!jid) {
    const err = new Error("Invalid recipient phone number or JID.");
    err.statusCode = 400;
    throw err;
  }

  const saved = await saveInboxImageBuffer(buffer, mimeType);
  const cleanCaption = String(caption || "").trim();
  const sent = await session.sock.sendMessage(jid, {
    image: buffer,
    mimetype: saved.mediaMime,
    ...(cleanCaption ? { caption: cleanCaption } : {}),
  });
  const messageId = sent?.key?.id || `out-img-${Date.now()}`;

  await persistMessage({
    accountId: id,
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

  return { accountId: id, jid, messageId, mediaUrl: saved.mediaUrl };
};

// Sends a document WhatsApp message, stores it in uploads/inbox/<YY><MM>, and persists it
export const sendWhatsAppDocument = async ({
  accountId = DEFAULT_ACCOUNT_ID,
  jidOrPhone,
  buffer,
  mimeType = "application/pdf",
  fileName = "document.pdf",
  caption = "",
  senderName,
  pushName = "",
  quotedBody = "",
  quotedSender = "",
  marketingCampaignId = null,
  marketingRecipientKey = "",
  marketingSenderPhone = "",
}) => {
  const { id, session } = requireConnectedSession(accountId);
  const jid = normalizeWhatsAppJid(jidOrPhone);
  if (!jid) {
    const err = new Error("Invalid recipient phone number or JID.");
    err.statusCode = 400;
    throw err;
  }

  const saved = await saveInboxImageBuffer(buffer, mimeType);
  const cleanCaption = String(caption || "").trim();
  const cleanFileName = String(fileName || "document.pdf").trim() || "document.pdf";
  const sent = await session.sock.sendMessage(jid, {
    document: buffer,
    mimetype: saved.mediaMime || "application/pdf",
    fileName: cleanFileName,
    ...(cleanCaption ? { caption: cleanCaption } : {}),
  });
  const messageId = sent?.key?.id || `out-doc-${Date.now()}`;

  await persistMessage({
    accountId: id,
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

  return { accountId: id, jid, messageId, mediaUrl: saved.mediaUrl, fileName: cleanFileName };
};

// Checks whether a batch of phone numbers are registered on WhatsApp via active session
export const checkWhatsAppNumbers = async (phones = [], accountId = DEFAULT_ACCOUNT_ID) => {
  const { session } = requireConnectedSession(accountId);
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

  if (uniqueJids.length > 0 && typeof session.sock.onWhatsApp === "function") {
    const responses = await session.sock.onWhatsApp(...uniqueJids);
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
