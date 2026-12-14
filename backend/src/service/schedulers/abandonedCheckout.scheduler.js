import { CheckoutLeadModel } from "../../common/models/checkoutLead.model.js";
import { OrderModel } from "../../common/models/order.model.js";
import { LOG_TYPE_DIDS } from "../../common/models/log.model.js";
import { recordNotification } from "../../common/services/notification.service.js";
import { logger } from "../../common/config/logger.js";

const CHECK_INTERVAL_MS = 60 * 1000;
const ABANDONED_IDLE_MS = 5 * 60 * 1000;
const LOOKBACK_WINDOW_MS = 24 * 60 * 60 * 1000;
const ORDER_MATCH_GRACE_MS = 10 * 60 * 1000;

let checkTimer = null;
let running = false;

// Checks if an order or lead-order was placed for the same phone around or after checkout started
const findMatchingOrderForLead = async (lead) => {
  if (!lead?.phoneKey) return null;
  const escaped = String(lead.phoneKey).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const phoneRegex = new RegExp(`${escaped}$`);
  const since = new Date((lead.createdAt ? new Date(lead.createdAt).getTime() : Date.now()) - ORDER_MATCH_GRACE_MS);
  return OrderModel.findOne({
    createdAt: { $gte: since },
    $or: [{ "billingInfo.phone": phoneRegex }, { "shippingInfo.phone": phoneRegex }],
  })
    .select("orderNumber createdAt")
    .lean();
};

// Notifies dashboard only for checkout sessions that stayed idle without turning into an order or lead
const runAbandonedCheckoutCheck = async () => {
  if (running) return;
  running = true;
  try {
    const now = Date.now();
    const idleCutoff = new Date(now - ABANDONED_IDLE_MS);
    const lookbackCutoff = new Date(now - LOOKBACK_WINDOW_MS);

    const candidates = await CheckoutLeadModel.find({
      status: "open",
      adminNotified: { $ne: true },
      isLeadSubmission: { $ne: true },
      lastActivityAt: { $lte: idleCutoff },
      createdAt: { $gte: lookbackCutoff },
    })
      .limit(50)
      .lean();

    for (const lead of candidates) {
      const claimed = await CheckoutLeadModel.findOneAndUpdate(
        { _id: lead._id, status: "open", adminNotified: { $ne: true } },
        { $set: { adminNotified: true } }
      );
      if (!claimed) continue;

      const existingOrder = await findMatchingOrderForLead(lead);
      if (existingOrder) {
        await CheckoutLeadModel.updateOne(
          { _id: lead._id },
          {
            $set: {
              status: "converted",
              convertedOrderNumber: existingOrder.orderNumber || "",
              convertedAt: existingOrder.createdAt || new Date(),
            },
          }
        );
        continue;
      }

      const who = [lead.fullName, lead.phone || lead.email].filter(Boolean).join(" · ") || "Guest";
      const totalPart = lead.cartTotal > 0 ? ` (৳${lead.cartTotal})` : "";
      recordNotification({
        type: "abandonedCheckout",
        typeDid: LOG_TYPE_DIDS.abandonedCheckout,
        description: `New abandoned checkout: ${who}${totalPart}`,
        createdBy: "system",
      });
    }
  } catch (err) {
    logger.error({ err: err.message }, "[AbandonedCheckout] Scheduler run failed");
  } finally {
    running = false;
  }
};

// Starts the once-a-minute abandoned checkout notification scheduler
export const initAbandonedCheckoutScheduler = () => {
  logger.info("[AbandonedCheckout] Scheduler started (5 min idle threshold)");
  checkTimer = setInterval(runAbandonedCheckoutCheck, CHECK_INTERVAL_MS);
};

// Stops the abandoned checkout notification scheduler
export const stopAbandonedCheckoutScheduler = () => {
  if (checkTimer) clearInterval(checkTimer);
  checkTimer = null;
};
