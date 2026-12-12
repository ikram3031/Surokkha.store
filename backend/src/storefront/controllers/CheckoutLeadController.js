import { CheckoutLeadModel } from "../../common/models/checkoutLead.model.js";
import { LOG_TYPE_DIDS } from "../../common/models/log.model.js";
import { recordNotification } from "../../common/services/notification.service.js";
import { sendServerInitiateCheckoutEvent, sendServerLeadEvent, extractClientIp } from "../../common/services/facebookCapi.service.js";
import { logger } from "../../common/config/logger.js";
import { seenRecently } from "../../common/utils/recentEvents.js";
import { findSpamEntry, notifySpamCheckout } from "../../common/utils/spamCheckoutAlert.js";
import { toLocalBdPhone, isValidBdPhone } from "../../common/utils/phone.js";

const str = (v, max = 300) => String(v ?? "").trim().slice(0, max);

// Last 10 digits of a Bangladeshi mobile number, or "" when it isn't a valid one
export const phoneKeyOf = (raw) => (isValidBdPhone(raw) ? toLocalBdPhone(raw).slice(1) : "");

// Marks open leads as converted once an order is placed (matched by session id or phone)
export const markCheckoutLeadConverted = async ({ sessionId, phone, orderNumber }) => {
  try {
    const or = [];
    if (sessionId) or.push({ sessionId: str(sessionId, 100) });
    const key = phoneKeyOf(phone);
    if (key) or.push({ phoneKey: key });
    if (!or.length) return;
    await CheckoutLeadModel.updateMany(
      { status: "open", $or: or },
      { $set: { status: "converted", convertedOrderNumber: str(orderNumber, 60), convertedAt: new Date() } }
    );
  } catch (err) {
    logger?.warn?.(`[CheckoutLead] mark converted failed: ${err.message}`);
  }
};

const SIX_HOURS_MS = 6 * 60 * 60 * 1000;

// Cart details for the server InitiateCheckout, taken from what the browser pixel event carried
const initiateCheckoutData = (body, cartTotal) => {
  const cd = body.customData || {};
  const contents = Array.isArray(cd.contents)
    ? cd.contents.slice(0, 30).map((c) => ({
        id: str(c?.id, 100),
        quantity: Number(c?.quantity) || 1,
        item_price: Number(c?.item_price) || 0,
      }))
    : [];
  return {
    content_ids: Array.isArray(cd.content_ids) ? cd.content_ids.slice(0, 30).map((v) => str(v, 100)) : [],
    contents,
    content_type: "product",
    value: cartTotal,
    currency: "BDT",
    num_items: contents.reduce((s, c) => s + c.quantity, 0) || Number(cd.num_items) || 0,
  };
};

// Checks whether a phone number or email exists in the spam list
export const checkCheckoutLeadSpam = async (req, res) => {
  try {
    const body = req.body || {};
    const phoneKey = phoneKeyOf(body.phone);
    const email = str(body.email, 160).toLowerCase();
    if (!phoneKey && !email) {
      return res.json({ status: "success", isSpam: false });
    }
    const entry = await findSpamEntry({ phone: phoneKey, email });
    return res.json({ status: "success", isSpam: Boolean(entry) });
  } catch (err) {
    logger?.warn?.(`[CheckoutLead] spam check failed: ${err.message}`);
    return res.json({ status: "success", isSpam: false });
  }
};

// Saves (upserts) the checkout or lead form details; public storefront endpoint
export const saveCheckoutLead = async (req, res) => {
  try {
    const body = req.body || {};
    const sessionId = str(body.sessionId, 100);
    if (!/^[\w-]{8,100}$/.test(sessionId)) {
      return res.status(400).json({ status: "error", message: "A valid sessionId is required." });
    }

    const isLeadEvent = str(body.eventType, 30) === "Lead";

    if (!isLeadEvent && body.initiateCheckout === true && !seenRecently(`ic:${sessionId}`, SIX_HOURS_MS)) {
      sendServerInitiateCheckoutEvent({
        customData: initiateCheckoutData(body, Math.max(0, Number(body.cartTotal) || 0)),
        req,
        eventId: `ic_${sessionId}`,
        eventSourceUrl: str(body.sourceUrl, 400),
        user: {},
      });
    }

    const phoneKey = phoneKeyOf(body.phone);
    const fullName = str(body.fullName, 120);
    const email = str(body.email, 160).toLowerCase();

    if (!phoneKey && !fullName && !email) {
      return res.json({ status: "success", saved: false });
    }

    if (body.skipIfSpam === true && (phoneKey || email)) {
      const spamEntry = await findSpamEntry({ phone: phoneKey, email });
      if (spamEntry) {
        return res.json({ status: "success", saved: false, isSpam: true });
      }
    }

    const items = (Array.isArray(body.items) ? body.items : []).slice(0, 30).map((i) => ({
      slug: str(i?.slug, 120),
      name: str(i?.name, 200),
      quantity: Math.max(1, Math.min(999, Number(i?.quantity) || 1)),
      unitPrice: Math.max(0, Number(i?.unitPrice) || 0),
    }));

    const set = {
      fullName,
      phone: phoneKey ? `+880${phoneKey}` : str(body.phone, 30),
      phoneKey,
      email,
      address: str(body.address, 400),
      district: str(body.district, 80),
      thana: str(body.thana, 80),
      items,
      cartTotal: Math.max(0, Number(body.cartTotal) || 0),
      fbp: str(body.fbp, 120),
      fbc: str(body.fbc, 512),
      ipAddress: extractClientIp(req) || "",
      userAgent: str(req.headers?.["user-agent"], 400),
      sourceUrl: str(body.sourceUrl, 400),
      lastActivityAt: new Date(),
    };

    // Never reopen a lead that already turned into an order
    const lead = await CheckoutLeadModel.findOneAndUpdate(
      { sessionId },
      { $set: set, $setOnInsert: { status: "open" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (!lead.adminNotified && lead.status === "open") {
      const claimed = await CheckoutLeadModel.findOneAndUpdate(
        { _id: lead._id, adminNotified: { $ne: true } },
        { $set: { adminNotified: true } }
      );
      if (claimed) {
        const who = [fullName, set.phone || email].filter(Boolean).join(" · ") || "Guest";
        const totalPart = set.cartTotal > 0 ? ` (৳${set.cartTotal})` : "";
        recordNotification({
          type: "abandonedCheckout",
          typeDid: LOG_TYPE_DIDS.abandonedCheckout,
          description: `New abandoned checkout: ${who}${totalPart}`,
          createdBy: "system",
        });
      }
    }

    // Spam list customer typed their details: one alert per checkout session (bell + Webmail inbox)
    if (!lead.spamAlerted) {
      const entry = await findSpamEntry({ phone: phoneKey, email });
      if (entry) {
        const claimed = await CheckoutLeadModel.findOneAndUpdate(
          { _id: lead._id, spamAlerted: { $ne: true } },
          { $set: { spamAlerted: true } }
        );
        if (claimed) {
          notifySpamCheckout({
            entry,
            stage: "checkout",
            info: {
              name: fullName,
              phone: set.phone,
              email,
              address: [set.address, set.thana, set.district].filter(Boolean).join(", "),
              items,
              total: set.cartTotal,
              sourceUrl: set.sourceUrl,
              ip: set.ipAddress,
            },
          });
        }
      }
    }

    if (phoneKey && !lead.metaSent) {
      const claimed = await CheckoutLeadModel.findOneAndUpdate(
        { _id: lead._id, metaSent: false },
        { $set: { metaSent: true } }
      );
      if (claimed) {
        if (isLeadEvent) {
          sendServerLeadEvent({
            customData: {
              content_name: str(body.customData?.content_name, 160) || "Special Offer Lead",
              currency: "BDT",
              ...(set.cartTotal > 0 ? { value: set.cartTotal } : {}),
            },
            req,
            eventId: str(body.eventId, 120) || `lead_${sessionId}`,
            eventSourceUrl: set.sourceUrl,
            user: {
              name: fullName,
              email,
              phone: set.phone,
              district: set.district,
            },
          });
        } else if (!seenRecently(`ic:${sessionId}`, SIX_HOURS_MS)) {
          sendServerInitiateCheckoutEvent({
            customData: initiateCheckoutData(body, set.cartTotal),
            req,
            eventId: `ic_${sessionId}`,
            eventSourceUrl: set.sourceUrl,
            user: {
              name: fullName,
              email,
              phone: set.phone,
              district: set.district,
            },
          });
        }
      }
    }

    return res.json({ status: "success", saved: true });
  } catch (err) {
    logger?.warn?.(`[CheckoutLead] save failed: ${err.message}`);
    return res.status(500).json({ status: "error", message: "Failed to save checkout details." });
  }
};
