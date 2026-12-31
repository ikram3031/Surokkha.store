import { z } from "zod";
import { CustomerModel } from "../../common/models/customer.model.js";
import { OrderModel } from "../../common/models/order.model.js";
import { MemberModel } from "../../common/models/member.model.js";
import { MarketingDeliveryHistoryModel } from "../../common/models/marketingDeliveryHistory.model.js";
import { WhatsAppChatModel, WhatsAppMessageModel } from "../../common/models/whatsappMessage.model.js";
import { broadcastEvent } from "../../common/websocket.js";
import {
  createCampaign as createWaCampaign,
  deleteCampaign as deleteWaCampaign,
  getCampaignDetail as getWaCampaignDetail,
  listCampaigns as listWaCampaigns,
  pauseCampaign as pauseWaCampaign,
  retryFailedRecipients as retryWaFailedRecipients,
  startCampaign as startWaCampaign,
  updateCampaign as updateWaCampaign,
} from "../services/whatsappCampaign.service.js";
import {
  checkWhatsAppNumbers,
  createWhatsAppAccount,
  deleteWhatsAppAccount,
  disconnectWhatsAppSession,
  fetchWhatsAppAvatar,
  getWhatsAppStatus,
  listWhatsAppAccounts,
  normalizeWhatsAppJid,
  renameWhatsAppAccount,
  resolveAccountId,
  sendWhatsAppDocument,
  sendWhatsAppImage,
  sendWhatsAppText,
  startWhatsAppSession,
} from "../services/whatsapp.service.js";

// Extracts the requested WhatsApp inbox accountId from query, body, or params
const getReqAccountId = (req) =>
  resolveAccountId(req.query?.accountId || req.body?.accountId || req.params?.accountId);

// Builds a MongoDB accountId filter that includes legacy un-scoped docs under default
const buildAccountFilter = (accountId) =>
  accountId === "default"
    ? { $or: [{ accountId: "default" }, { accountId: { $exists: false } }, { accountId: null }] }
    : { accountId };

const DEFAULT_TAGS = ["New Customer", "New Order", "Paid", "Follow Up"];

// Extracts the canonical last 10 BD phone digits for cross-format matching
const normalizeBdPhoneKey = (raw) => {
  const digits = String(raw || "").split("@")[0].split(":")[0].replace(/\D/g, "");
  if (digits.length < 10) return "";
  return digits.slice(-10);
};

// Builds common Bangladeshi phone format variants for reliable customer and order matching
const buildPhoneVariants = (raw) => {
  const digits = String(raw || "").split("@")[0].split(":")[0].replace(/\D/g, "");
  if (!digits) return [];
  const local = digits.startsWith("880") ? digits.slice(2) : digits;
  const intl = local.startsWith("0") ? `88${local}` : digits;
  return Array.from(new Set([digits, local, intl, `+${intl}`].filter(Boolean)));
};

// Resolves matched customer profile, order count, and storefront domains for a phone number
const resolveCustomerContext = async (jidOrPhone) => {
  const variants = buildPhoneVariants(jidOrPhone);
  if (variants.length === 0) return null;

  const [customer, orders] = await Promise.all([
    CustomerModel.findOne({ phone: { $in: variants } })
      .select("firstName lastName phone totalOrders totalSpent")
      .lean(),
    OrderModel.find({
      active: { $ne: false },
      $or: [
        { "billingInfo.phone": { $in: variants } },
        { "shippingInfo.phone": { $in: variants } },
      ],
    })
      .select("orderNumber status totals.total siteKey clientDomain createdAt")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  if (!customer && orders.length === 0) {
    return {
      isCustomer: false,
      customerName: "",
      totalOrders: 0,
      sites: [],
      latestOrder: null,
    };
  }

  const siteMap = new Map();
  for (const ord of orders) {
    const domain = String(ord.clientDomain || "").trim();
    const key = String(ord.siteKey || "").trim();
    const label = domain || key;
    if (label && !siteMap.has(label.toLowerCase())) {
      siteMap.set(label.toLowerCase(), { siteKey: key, clientDomain: domain || key });
    }
  }

  const latest = orders[0] || null;
  const fullName = customer ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim() : "";

  return {
    isCustomer: true,
    customerName: fullName,
    totalOrders: Math.max(Number(customer?.totalOrders || 0), orders.length),
    sites: Array.from(siteMap.values()),
    latestOrder: latest
      ? {
          orderNumber: latest.orderNumber,
          status: latest.status,
          total: latest.totals?.total || 0,
          siteKey: latest.siteKey || "",
          clientDomain: latest.clientDomain || "",
          createdAt: latest.createdAt,
        }
      : null,
  };
};

const sendMessageSchema = z.object({
  accountId: z.string().trim().max(64).optional(),
  jidOrPhone: z.string().trim().min(7).max(80),
  text: z.string().trim().min(1).max(4096),
  quotedBody: z.string().trim().max(500).optional(),
  quotedSender: z.string().trim().max(120).optional(),
});

// Records the latest marketing campaign send timestamp for matching customer phone numbers
const markCustomerMarketingSent = async (jidOrPhone) => {
  const variants = buildPhoneVariants(jidOrPhone);
  if (variants.length === 0) return;
  await CustomerModel.updateMany(
    { phone: { $in: variants } },
    { $set: { marketingSentAt: new Date() } }
  );
};

const updateTagsSchema = z.object({
  tags: z.array(z.string().trim().min(1).max(32)).max(10),
});

// Lists all configured WhatsApp inbox accounts with live status and unread counts
export const listAccountsHandler = async (_req, res, next) => {
  try {
    const accounts = await listWhatsAppAccounts();
    return res.json({ status: "success", data: accounts });
  } catch (err) {
    return next(err);
  }
};

// Creates a new WhatsApp inbox account profile
export const createAccountHandler = async (req, res, next) => {
  try {
    const created = await createWhatsAppAccount({ name: req.body?.name });
    return res.status(201).json({ status: "success", data: created });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};

// Renames an existing WhatsApp inbox account profile
export const renameAccountHandler = async (req, res, next) => {
  try {
    const updated = await renameWhatsAppAccount(req.params.accountId, req.body?.name);
    return res.json({ status: "success", data: updated });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};

// Deletes a non-default WhatsApp inbox account and its credentials
export const deleteAccountHandler = async (req, res, next) => {
  try {
    const result = await deleteWhatsAppAccount(req.params.accountId);
    return res.json({ status: "success", data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};

// Returns current WhatsApp session connection status and QR code if awaiting scan
export const getStatus = (req, res) => {
  return res.json({ status: "success", data: getWhatsAppStatus(getReqAccountId(req)) });
};

// Initiates a WhatsApp Web session and returns current status or QR data URL
export const connectSession = async (req, res, next) => {
  try {
    const fresh = Boolean(req.body?.fresh);
    const accountId = getReqAccountId(req);
    const status = await startWhatsAppSession({ accountId, resetRetries: true, fresh });
    return res.json({ status: "success", data: status });
  } catch (err) {
    return next(err);
  }
};

// Disconnects WhatsApp Web session and wipes stored credentials
export const disconnectSession = async (req, res, next) => {
  try {
    const accountId = getReqAccountId(req);
    const status = await disconnectWhatsAppSession(accountId);
    return res.json({ status: "success", message: "WhatsApp disconnected.", data: status });
  } catch (err) {
    return next(err);
  }
};

// Lists WhatsApp inbox conversations ordered by latest activity
export const listChats = async (req, res, next) => {
  try {
    const accountId = getReqAccountId(req);
    const accFilter = buildAccountFilter(accountId);
    const search = String(req.query.search || "").trim();
    const tag = String(req.query.tag || "").trim();
    const unreadOnly = req.query.unreadOnly === "true";
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "50", 10), 1), 100);

    const conditions = [accFilter];
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      conditions.push({
        $or: [
          { phone: { $regex: escaped, $options: "i" } },
          { pushName: { $regex: escaped, $options: "i" } },
          { lastMessage: { $regex: escaped, $options: "i" } },
        ],
      });
    }
    if (tag) {
      conditions.push({ tags: tag });
    }
    if (unreadOnly) {
      conditions.push({ unreadCount: { $gt: 0 } });
    }
    const filter = conditions.length === 1 ? conditions[0] : { $and: conditions };

    const [chats, unreadTotal, usedTagDocs] = await Promise.all([
      WhatsAppChatModel.find(filter).sort({ lastMessageAt: -1 }).limit(limit).lean(),
      WhatsAppChatModel.aggregate([
        { $match: accFilter },
        { $group: { _id: null, total: { $sum: "$unreadCount" } } },
      ]),
      WhatsAppChatModel.aggregate([
        { $match: { ...accFilter, tags: { $exists: true, $ne: [] } } },
        { $unwind: "$tags" },
        { $group: { _id: "$tags" } },
      ]),
    ]);

    const usedTags = usedTagDocs.map((d) => d._id).filter(Boolean);
    const availableTags = Array.from(new Set([...DEFAULT_TAGS, ...usedTags]));

    const allVariantsSet = new Set();
    for (const chat of chats) {
      for (const variant of buildPhoneVariants(chat.phone || chat.jid)) {
        allVariantsSet.add(variant);
      }
    }

    const orderStatsByKey = new Map();
    const allVariants = Array.from(allVariantsSet);
    if (allVariants.length > 0) {
      const matchedOrders = await OrderModel.find({
        active: { $ne: false },
        $or: [
          { "billingInfo.phone": { $in: allVariants } },
          { "shippingInfo.phone": { $in: allVariants } },
          { "customer.phone": { $in: allVariants } },
        ],
      })
        .select("billingInfo.phone billingInfo.fullName shippingInfo.phone shippingInfo.fullName customer.phone customer.name createdAt")
        .sort({ createdAt: -1 })
        .lean();

      for (const order of matchedOrders) {
        const orderKeys = new Set(
          [
            normalizeBdPhoneKey(order.billingInfo?.phone),
            normalizeBdPhoneKey(order.shippingInfo?.phone),
            normalizeBdPhoneKey(order.customer?.phone),
          ].filter(Boolean)
        );
        const orderName = String(
          order.billingInfo?.fullName || order.shippingInfo?.fullName || order.customer?.name || ""
        ).trim();

        for (const key of orderKeys) {
          const prev = orderStatsByKey.get(key) || { orderCount: 0, customerName: "" };
          orderStatsByKey.set(key, {
            orderCount: prev.orderCount + 1,
            customerName: prev.customerName || orderName,
          });
        }
      }
    }

    const enrichedChats = chats.map((chat) => {
      const key = normalizeBdPhoneKey(chat.phone || chat.jid);
      const stats = key ? orderStatsByKey.get(key) : null;
      const orderCount = stats?.orderCount || 0;
      return {
        ...chat,
        isCustomer: Boolean(orderCount > 0),
        orderCount,
        customerName: stats?.customerName || "",
      };
    });

    return res.json({
      status: "success",
      data: {
        chats: enrichedChats,
        unreadTotal: unreadTotal[0]?.total || 0,
        availableTags,
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Searches customers and existing WhatsApp chats in real time for starting a new conversation
export const searchContacts = async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "20", 10), 1), 40);

    const customerFilter = {};
    const chatFilter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      customerFilter.$or = [
        { firstName: { $regex: escaped, $options: "i" } },
        { lastName: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } },
      ];
      chatFilter.$or = [
        { pushName: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } },
      ];
    }

    const [customers, existingChats] = await Promise.all([
      CustomerModel.find(customerFilter)
        .select("firstName lastName phone totalOrders")
        .sort({ totalOrders: -1, updatedAt: -1 })
        .limit(limit)
        .lean(),
      WhatsAppChatModel.find(chatFilter)
        .select("jid phone pushName avatarUrl tags")
        .sort({ lastMessageAt: -1 })
        .limit(limit)
        .lean(),
    ]);

    const contactMap = new Map();

    for (const chat of existingChats) {
      if (!chat.jid) continue;
      contactMap.set(chat.jid, {
        jid: chat.jid,
        phone: chat.phone,
        name: chat.pushName || `+${chat.phone}`,
        avatarUrl: chat.avatarUrl || "",
        tags: chat.tags || [],
        totalOrders: 0,
        isCustomer: false,
      });
    }

    for (const customer of customers) {
      const jid = normalizeWhatsAppJid(customer.phone);
      if (!jid) continue;
      const fullName = `${customer.firstName || ""} ${customer.lastName || ""}`.trim();
      const existing = contactMap.get(jid);
      contactMap.set(jid, {
        jid,
        phone: existing?.phone || jid.split("@")[0],
        name: fullName || existing?.name || customer.phone,
        avatarUrl: existing?.avatarUrl || "",
        tags: existing?.tags || (customer.totalOrders > 0 ? ["Customer"] : []),
        totalOrders: customer.totalOrders || 0,
        isCustomer: true,
      });
    }

    return res.json({
      status: "success",
      data: {
        contacts: Array.from(contactMap.values()).slice(0, limit),
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Updates custom or business tags on a WhatsApp chat thread
export const updateChatTags = async (req, res, next) => {
  try {
    const jid = normalizeWhatsAppJid(decodeURIComponent(req.params.jid || ""));
    if (!jid) {
      return res.status(400).json({ status: "error", message: "Invalid chat JID." });
    }

    const parsed = updateTagsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ status: "error", message: "Valid tags array is required." });
    }

    const accountId = getReqAccountId(req);
    const accFilter = buildAccountFilter(accountId);
    const cleanTags = Array.from(new Set(parsed.data.tags.map((t) => t.trim()).filter(Boolean)));
    const phone = jid.split("@")[0].replace(/\D/g, "");

    const chat = await WhatsAppChatModel.findOneAndUpdate(
      { ...accFilter, jid },
      { $set: { tags: cleanTags, accountId }, $setOnInsert: { phone } },
      { upsert: true, new: true }
    ).lean();

    broadcastEvent("WHATSAPP_CHAT_UPDATED", { accountId, chat });

    return res.json({ status: "success", data: { chat } });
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

    const accountId = getReqAccountId(req);
    const accFilter = buildAccountFilter(accountId);
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "100", 10), 1), 200);

    const [messages, chat, customerContext] = await Promise.all([
      WhatsAppMessageModel.find({ ...accFilter, jid }).sort({ timestamp: -1 }).limit(limit).lean(),
      WhatsAppChatModel.findOneAndUpdate(
        { ...accFilter, jid },
        { $set: { unreadCount: 0 } },
        { new: true }
      ).lean(),
      resolveCustomerContext(jid),
    ]);

    if (chat && !chat.avatarUrl) {
      void fetchWhatsAppAvatar(jid, accountId);
    }

    return res.json({
      status: "success",
      data: {
        jid,
        chat,
        customerContext,
        messages: messages.reverse(),
      },
    });
  } catch (err) {
    return next(err);
  }
};

// Returns the 10 most recent orders matching the phone number in a WhatsApp chat JID
export const getChatOrders = async (req, res, next) => {
  try {
    const jid = normalizeWhatsAppJid(decodeURIComponent(req.params.jid || ""));
    if (!jid) {
      return res.status(400).json({ status: "error", message: "Invalid chat JID." });
    }

    const variants = buildPhoneVariants(jid);
    if (variants.length === 0) {
      return res.json({ status: "success", data: { jid, orders: [] } });
    }

    const orders = await OrderModel.find({
      active: { $ne: false },
      $or: [
        { "billingInfo.phone": { $in: variants } },
        { "shippingInfo.phone": { $in: variants } },
        { "customer.phone": { $in: variants } },
      ],
    })
      .select("_id orderNumber status orderStatus totals createdAt billingInfo shippingInfo")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return res.json({
      status: "success",
      data: {
        jid,
        orders,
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
    const digits = parsed.data.jidOrPhone.replace(/\D/g, "");
    const localDigits = digits.startsWith("880") ? digits.slice(2) : digits;
    const customer = localDigits
      ? await CustomerModel.findOne({ phone: { $in: [digits, localDigits, `+${digits}`] } })
          .select("firstName lastName")
          .lean()
      : null;
    const customerName = customer
      ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
      : "";

    const result = await sendWhatsAppText({
      accountId: resolveAccountId(parsed.data.accountId || getReqAccountId(req)),
      jidOrPhone: parsed.data.jidOrPhone,
      text: parsed.data.text,
      senderName,
      pushName: customerName,
      quotedBody: parsed.data.quotedBody || "",
      quotedSender: parsed.data.quotedSender || "",
    });

    return res.json({ status: "success", data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};


// Validates and sends an image attachment with optional caption to a customer
export const sendImage = async (req, res, next) => {
  try {
    const jidOrPhone = String(req.body?.jidOrPhone || "").trim();
    const caption = String(req.body?.caption || "").trim().slice(0, 1024);
    if (!jidOrPhone || !req.file?.buffer) {
      return res.status(400).json({
        status: "error",
        message: "Recipient and image file are required.",
      });
    }

    const senderName = req.user?.name || req.user?.email || "Staff";
    const variants = buildPhoneVariants(jidOrPhone);
    const customer = variants.length
      ? await CustomerModel.findOne({ phone: { $in: variants } })
          .select("firstName lastName")
          .lean()
      : null;
    const customerName = customer
      ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
      : "";

    const result = await sendWhatsAppImage({
      accountId: getReqAccountId(req),
      jidOrPhone,
      buffer: req.file.buffer,
      mimeType: req.file.mimetype || "image/jpeg",
      caption,
      senderName,
      pushName: customerName,
      quotedBody: String(req.body?.quotedBody || "").trim().slice(0, 500),
      quotedSender: String(req.body?.quotedSender || "").trim().slice(0, 120),
    });

    return res.json({ status: "success", data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};


// Validates and sends a PDF or image document attachment with optional caption to a customer
export const sendDocument = async (req, res, next) => {
  try {
    const jidOrPhone = String(req.body?.jidOrPhone || "").trim();
    const caption = String(req.body?.caption || "").trim().slice(0, 1024);
    if (!jidOrPhone || !req.file?.buffer) {
      return res.status(400).json({
        status: "error",
        message: "Recipient and document file are required.",
      });
    }

    const senderName = req.user?.name || req.user?.email || "Staff";
    const variants = buildPhoneVariants(jidOrPhone);
    const customer = variants.length
      ? await CustomerModel.findOne({ phone: { $in: variants } })
          .select("firstName lastName")
          .lean()
      : null;
    const customerName = customer
      ? `${customer.firstName || ""} ${customer.lastName || ""}`.trim()
      : "";
    const fileName = String(req.body?.fileName || req.file.originalname || "document.pdf")
      .trim()
      .slice(0, 180);

    const result = await sendWhatsAppDocument({
      accountId: getReqAccountId(req),
      jidOrPhone,
      buffer: req.file.buffer,
      mimeType: req.file.mimetype || "application/pdf",
      fileName,
      caption,
      senderName,
      pushName: customerName,
      quotedBody: String(req.body?.quotedBody || "").trim().slice(0, 500),
      quotedSender: String(req.body?.quotedSender || "").trim().slice(0, 120),
    });

    return res.json({ status: "success", data: result });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};


// Lists deduplicated customer or delivered-order recipients for WhatsApp marketing
export const listMarketingRecipients = async (req, res, next) => {
  try {
    const source = String(req.query.source || "delivered").trim().toLowerCase();
    const siteKey = String(req.query.siteKey || "").trim();
    const search = String(req.query.search || "").trim().toLowerCase();
    const sortDir = String(req.query.sort || "desc").trim().toLowerCase() === "asc" ? "asc" : "desc";
    const skip = Math.max(0, Number(req.query.skip) || 0);
    const limit = Math.min(2000, Math.max(1, Number(req.query.limit) || 50));

    const dedupMap = new Map();

    if (source === "customers") {
      const query = { hasWhatsApp: { $ne: false } };
      if (siteKey) {
        query.siteKey = siteKey;
      }
      const customers = await CustomerModel.find(query)
        .select("fullName firstName lastName phone totalOrders totalSpent siteKey lastOrderAt hasWhatsApp whatsappCheckedAt marketingSentAt marketingLastCampaignName marketingLastSender updatedAt createdAt")
        .sort({ lastOrderAt: sortDir === "asc" ? 1 : -1, createdAt: sortDir === "asc" ? 1 : -1 })
        .limit(5000)
        .lean();

      for (const c of customers) {
        const key = normalizeBdPhoneKey(c.phone);
        if (!key || dedupMap.has(key)) continue;
        const name =
          String(c.fullName || "").trim() ||
          `${c.firstName || ""} ${c.lastName || ""}`.trim() ||
          "Customer";
        const jid = normalizeWhatsAppJid(c.phone);
        if (!jid) continue;
        dedupMap.set(key, {
          key,
          name,
          phone: c.phone,
          jid,
          source: "customers",
          siteKey: c.siteKey || "",
          clientDomain: "",
          orderNumber: "",
          totalOrders: Number(c.totalOrders || 0),
          lastOrderAt: c.lastOrderAt || c.updatedAt || c.createdAt || null,
          hasWhatsApp: typeof c.hasWhatsApp === "boolean" ? c.hasWhatsApp : null,
          whatsappCheckedAt: c.whatsappCheckedAt || null,
          marketingSentAt: c.marketingSentAt || null,
          marketingLastCampaignName: c.marketingLastCampaignName || "",
          marketingLastSender: c.marketingLastSender || "",
        });
      }
    } else if (source === "members") {
      const query = { isActive: { $ne: false } };
      if (siteKey) {
        query.siteKey = siteKey;
      }
      const members = await MemberModel.find(query)
        .select("name phone phones siteKey orderProfiles updatedAt createdAt")
        .sort({ createdAt: sortDir === "asc" ? 1 : -1 })
        .limit(5000)
        .lean();

      for (const m of members) {
        const rawPhone = m.phone || (Array.isArray(m.phones) ? m.phones[0] : "") || "";
        const key = normalizeBdPhoneKey(rawPhone);
        if (!key || dedupMap.has(key)) continue;
        const jid = normalizeWhatsAppJid(rawPhone);
        if (!jid) continue;
        dedupMap.set(key, {
          key,
          name: String(m.name || "").trim() || "Member",
          phone: rawPhone,
          jid,
          source: "members",
          siteKey: m.siteKey || "",
          clientDomain: "",
          orderNumber: "",
          totalOrders: Array.isArray(m.orderProfiles) ? m.orderProfiles.length : 0,
          lastOrderAt: m.updatedAt || m.createdAt || null,
          hasWhatsApp: null,
          whatsappCheckedAt: null,
          marketingSentAt: null,
          marketingLastCampaignName: "",
          marketingLastSender: "",
        });
      }
    } else {
      const query =
        source === "orders"
          ? { active: { $ne: false }, status: { $nin: ["fake", "cancelled"] } }
          : { active: { $ne: false }, status: "completed" };
      if (siteKey) {
        query.siteKey = siteKey;
      }
      const orders = await OrderModel.find(query)
        .select("orderNumber siteKey clientDomain billingInfo.fullName billingInfo.firstName billingInfo.lastName billingInfo.phone shippingInfo.fullName shippingInfo.firstName shippingInfo.lastName shippingInfo.phone totals.total createdAt")
        .sort({ createdAt: -1 })
        .limit(3000)
        .lean();

      for (const ord of orders) {
        const rawPhone = ord.shippingInfo?.phone || ord.billingInfo?.phone || "";
        const key = normalizeBdPhoneKey(rawPhone);
        if (!key) continue;
        const existing = dedupMap.get(key);
        if (existing) {
          existing.totalOrders += 1;
          continue;
        }
        const first = ord.shippingInfo?.firstName || ord.billingInfo?.firstName || "";
        const last = ord.shippingInfo?.lastName || ord.billingInfo?.lastName || "";
        const name =
          String(ord.shippingInfo?.fullName || "").trim() ||
          String(ord.billingInfo?.fullName || "").trim() ||
          `${first} ${last}`.trim() ||
          "Customer";
        const jid = normalizeWhatsAppJid(rawPhone);
        if (!jid) continue;
        dedupMap.set(key, {
          key,
          name,
          phone: rawPhone,
          jid,
          siteKey: ord.siteKey || "",
          clientDomain: ord.clientDomain || "",
          orderNumber: ord.orderNumber || "",
          totalOrders: 1,
          lastOrderAt: ord.createdAt || null,
          hasWhatsApp: null,
          whatsappCheckedAt: null,
        });
      }
    }

    let items = Array.from(dedupMap.values());
    if (source !== "customers" && items.length > 0) {
      const checkedCustomers = await CustomerModel.find({
        $or: [{ hasWhatsApp: { $in: [true, false] } }, { marketingSentAt: { $ne: null } }],
      })
        .select("phone hasWhatsApp whatsappCheckedAt marketingSentAt marketingLastCampaignName marketingLastSender")
        .lean();

      const statusByKey = new Map();
      for (const c of checkedCustomers) {
        const key = normalizeBdPhoneKey(c.phone);
        if (key) {
          statusByKey.set(key, {
            hasWhatsApp: c.hasWhatsApp,
            whatsappCheckedAt: c.whatsappCheckedAt || null,
            marketingSentAt: c.marketingSentAt || null,
            marketingLastCampaignName: c.marketingLastCampaignName || "",
            marketingLastSender: c.marketingLastSender || "",
          });
        }
      }

      items = items.filter((row) => {
        const saved = statusByKey.get(row.key);
        if (saved) {
          if (saved.hasWhatsApp === false) return false;
          if (typeof saved.hasWhatsApp === "boolean") row.hasWhatsApp = saved.hasWhatsApp;
          row.whatsappCheckedAt = saved.whatsappCheckedAt;
          row.marketingSentAt = saved.marketingSentAt;
          row.marketingLastCampaignName = saved.marketingLastCampaignName;
          row.marketingLastSender = saved.marketingLastSender;
        }
        return true;
      });
    }

    if (items.length > 0) {
      const historyRows = await MarketingDeliveryHistoryModel.aggregate([
        { $match: { status: "sent" } },
        { $sort: { sentAt: -1 } },
        {
          $group: {
            _id: "$recipientKey",
            sentAt: { $first: "$sentAt" },
            campaignName: { $first: "$campaignName" },
            senderPhone: { $first: "$senderPhone" },
          },
        },
      ]);
      const historyMap = new Map(historyRows.map((h) => [String(h._id).slice(-10), h]));
      items.forEach((row) => {
        const h = historyMap.get(row.key);
        if (h && (!row.marketingSentAt || new Date(h.sentAt) > new Date(row.marketingSentAt))) {
          row.marketingSentAt = h.sentAt;
          row.marketingLastCampaignName = h.campaignName || row.marketingLastCampaignName || "";
          row.marketingLastSender = h.senderPhone || row.marketingLastSender || "";
        }
      });
    }

    if (search) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          String(item.phone || "").toLowerCase().includes(search) ||
          String(item.orderNumber || "").toLowerCase().includes(search)
      );
    }

    items.sort((a, b) => {
      const tA = a.lastOrderAt ? new Date(a.lastOrderAt).getTime() : 0;
      const tB = b.lastOrderAt ? new Date(b.lastOrderAt).getTime() : 0;
      return sortDir === "asc" ? tA - tB : tB - tA;
    });

    const total = items.length;
    const paged = items.slice(skip, skip + limit);

    return res.json({
      status: "success",
      data: paged,
      pagination: { total, skip, limit },
    });
  } catch (err) {
    return next(err);
  }
};

// Verifies whether a batch of phone numbers have active WhatsApp accounts and bulk-updates customers
export const checkWhatsAppNumbersHandler = async (req, res, next) => {
  try {
    const schema = z.object({
      phones: z.array(z.string().min(6).max(32)).min(1).max(50),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        status: "error",
        message: "Provide 1 to 50 valid phone numbers.",
      });
    }

    const results = await checkWhatsAppNumbers(parsed.data.phones);
    const checkedAt = new Date();
    const bulkOps = [];

    for (const [rawPhone, info] of Object.entries(results)) {
      const variants = buildPhoneVariants(rawPhone);
      if (variants.length === 0) continue;
      bulkOps.push({
        updateMany: {
          filter: { phone: { $in: variants } },
          update: {
            $set: {
              hasWhatsApp: Boolean(info?.exists),
              whatsappJid: String(info?.jid || ""),
              whatsappCheckedAt: checkedAt,
            },
          },
        },
      });
    }

    let updatedCustomers = 0;
    if (bulkOps.length > 0) {
      const bulkResult = await CustomerModel.bulkWrite(bulkOps, { ordered: false });
      updatedCustomers = Number(bulkResult?.modifiedCount || 0) + Number(bulkResult?.matchedCount || 0);
    }

    return res.json({
      status: "success",
      data: results,
      updatedCustomers,
    });
  } catch (err) {
    if (err.statusCode) {
      return res.status(err.statusCode).json({ status: "error", message: err.message });
    }
    return next(err);
  }
};

// Lists all WhatsApp marketing campaigns with live progress and next-recipient state
export const listCampaignsHandler = async (_req, res, next) => {
  try {
    const data = await listWaCampaigns();
    return res.json({ status: "success", data });
  } catch (err) {
    return next(err);
  }
};

// Creates a new WhatsApp marketing campaign with an immutable recipient snapshot
export const createCampaignHandler = async (req, res, next) => {
  try {
    const data = await createWaCampaign({
      ...(req.body || {}),
      createdBy: req.user?._id || req.user?.id || null,
    });
    return res.status(201).json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Returns full details and paginated recipients for one marketing campaign
export const getCampaignDetailHandler = async (req, res, next) => {
  try {
    const data = await getWaCampaignDetail(req.params.id, {
      status: String(req.query.status || "").trim(),
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 50,
    });
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Updates campaign metadata or appends new unique recipients without resetting sent ones
export const updateCampaignHandler = async (req, res, next) => {
  try {
    const data = await updateWaCampaign(req.params.id, req.body || {});
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Starts a draft campaign or resumes a paused campaign from the next pending recipient
export const startCampaignHandler = async (req, res, next) => {
  try {
    const data = await startWaCampaign(req.params.id);
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Pauses a running campaign while preserving sent and pending recipient states
export const pauseCampaignHandler = async (req, res, next) => {
  try {
    const data = await pauseWaCampaign(req.params.id);
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Resets failed recipients in a campaign back to pending for explicit retry
export const retryCampaignFailedHandler = async (req, res, next) => {
  try {
    const data = await retryWaFailedRecipients(req.params.id);
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};

// Deletes a draft, paused, or completed campaign
export const deleteCampaignHandler = async (req, res, next) => {
  try {
    const data = await deleteWaCampaign(req.params.id);
    return res.json({ status: "success", data });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ status: "error", message: err.message });
    return next(err);
  }
};
