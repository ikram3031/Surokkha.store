import crypto from "crypto";
import mongoose from "mongoose";
import { MarketingCampaignModel } from "../../common/models/marketingCampaign.model.js";
import { MarketingCampaignRecipientModel } from "../../common/models/marketingCampaignRecipient.model.js";
import { MarketingDeliveryHistoryModel } from "../../common/models/marketingDeliveryHistory.model.js";
import { WhatsAppMessageModel } from "../../common/models/whatsappMessage.model.js";
import { CustomerModel } from "../../common/models/customer.model.js";
import { getWhatsAppStatus, normalizeWhatsAppJid, sendWhatsAppText } from "./whatsapp.service.js";
import { logger } from "../../common/config/logger.js";

const STALE_PROCESSING_MS = 10 * 60 * 1000;
const WORKER_LOCK_MS = 2 * 60 * 1000;
const LEASE_RENEW_MS = 30 * 1000;
const campaignTimers = new Map();

// Returns a cryptographically random integer between min and max inclusive
const randInt = (min, max) => {
  const lo = Math.min(min, max);
  const hi = Math.max(min, max);
  return crypto.randomInt(lo, hi + 1);
};

// Normalizes any Bangladesh phone string into canonical 8801XXXXXXXXX key
export const normalizeBdPhoneKey = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("8801") && digits.length === 13) return digits;
  if (digits.startsWith("01") && digits.length === 11) return `88${digits}`;
  if (digits.startsWith("1") && digits.length === 10) return `880${digits}`;
  return digits.length >= 10 ? digits : "";
};

// Clears any active in-memory timer for a given campaign ID
const clearCampaignTimer = (campaignId) => {
  const key = String(campaignId);
  const existing = campaignTimers.get(key);
  if (existing) {
    clearTimeout(existing);
    campaignTimers.delete(key);
  }
};

// Recalculates and persists sent, failed, pending, and total counters for a campaign
const syncCampaignCounters = async (campaignId) => {
  const rows = await MarketingCampaignRecipientModel.aggregate([
    { $match: { campaignId } },
    { $group: { _id: "$status", count: { $sum: 1 } } },
  ]);
  const counts = { pending: 0, processing: 0, sent: 0, reconcile_needed: 0, failed: 0, skipped: 0 };
  rows.forEach((r) => {
    counts[r._id] = r.count;
  });
  const sentCount = counts.sent + counts.reconcile_needed;
  const totalRecipients = counts.pending + counts.processing + sentCount + counts.failed + counts.skipped;
  const pendingCount = counts.pending + counts.processing;
  await MarketingCampaignModel.updateOne(
    { _id: campaignId },
    { $set: { totalRecipients, sentCount, failedCount: counts.failed, pendingCount } }
  );
  return { totalRecipients, sentCount, failedCount: counts.failed, pendingCount, reconcileNeededCount: counts.reconcile_needed };
};

// Resets stale processing recipients older than 10 minutes back to pending after a crash
const recoverStaleProcessing = async (campaignId) => {
  const cutoff = new Date(Date.now() - STALE_PROCESSING_MS);
  await MarketingCampaignRecipientModel.updateMany(
    { campaignId, status: "processing", claimedAt: { $lte: cutoff } },
    { $set: { status: "pending", claimedAt: null, claimToken: "" } }
  );
};

// Renews both the campaign worker lock and recipient processing claim while send is in flight
const renewWorkerLeases = async (campaignId, lockId, recipientId, claimToken) => {
  const now = new Date();
  try {
    const [lockRes, recRes] = await Promise.all([
      MarketingCampaignModel.updateOne(
        { _id: campaignId, workerLockId: lockId },
        { $set: { workerLockUntil: new Date(now.getTime() + WORKER_LOCK_MS) } }
      ),
      MarketingCampaignRecipientModel.updateOne(
        { _id: recipientId, status: "processing", claimToken },
        { $set: { claimedAt: now } }
      ),
    ]);
    return Boolean(lockRes?.matchedCount && recRes?.matchedCount);
  } catch (err) {
    logger?.warn?.({ err: err.message, campaignId }, "[WA Campaign] Lease renewal failed");
    return false;
  }
};

// Reconciles any reconcile_needed recipients into MarketingDeliveryHistoryModel
const reconcilePendingHistory = async (campaign) => {
  const rows = await MarketingCampaignRecipientModel.find({
    campaignId: campaign._id,
    status: "reconcile_needed",
  }).limit(50).lean();
  for (const r of rows) {
    try {
      await MarketingDeliveryHistoryModel.updateOne(
        { campaignId: campaign._id, recipientKey: r.recipientKey },
        {
          $set: {
            campaignName: campaign.name,
            name: r.name || "",
            phone: r.phone || "",
            jid: r.jid || "",
            senderPhone: r.senderPhone || "",
            providerMessageId: r.providerMessageId || "",
            status: "sent",
            error: "",
            sentAt: r.sentAt || new Date(),
          },
        },
        { upsert: true }
      );
      await MarketingCampaignRecipientModel.updateOne(
        { _id: r._id, status: "reconcile_needed" },
        { $set: { status: "sent" } }
      );
    } catch (err) {
      logger?.warn?.({ err: err.message, recipientId: r._id }, "[WA Campaign] History reconciliation failed");
    }
  }
};

// Acquires a short Mongo-backed lease lock on a campaign to prevent concurrent sends
const acquireCampaignLock = async (campaignId) => {
  const lockId = crypto.randomBytes(8).toString("hex");
  const now = new Date();
  const lockUntil = new Date(now.getTime() + WORKER_LOCK_MS);
  const locked = await MarketingCampaignModel.findOneAndUpdate(
    {
      _id: campaignId,
      status: "running",
      $or: [{ workerLockUntil: null }, { workerLockUntil: { $lte: now } }],
    },
    { $set: { workerLockId: lockId, workerLockUntil: lockUntil } },
    { new: true }
  );
  return locked ? { campaign: locked, lockId } : null;
};

// Releases the campaign worker lease lock if still owned by this worker
const releaseCampaignLock = async (campaignId, lockId) => {
  await MarketingCampaignModel.updateOne(
    { _id: campaignId, workerLockId: lockId },
    { $set: { workerLockId: "", workerLockUntil: null } }
  ).catch(() => null);
};

// Schedules the next worker tick for a running campaign based on nextSendAt
const scheduleCampaignTick = (campaignId, nextSendAt) => {
  const key = String(campaignId);
  clearCampaignTimer(key);
  const delayMs = nextSendAt ? Math.max(1000, new Date(nextSendAt).getTime() - Date.now()) : 1000;
  const timer = setTimeout(() => {
    processCampaignTick(key).catch((err) => {
      logger?.warn?.({ err: err.message, campaignId: key }, "[WA Campaign] Tick failed");
    });
  }, delayMs);
  campaignTimers.set(key, timer);
};

// Updates CustomerModel marketing history fields for all matching phone variants
const recordCustomerMarketingHistory = async (recipient, campaign, senderPhone) => {
  const key = recipient.recipientKey;
  const phoneVariants = Array.from(new Set([
    recipient.phone,
    key,
    key.startsWith("88") ? key.slice(2) : "",
    key.startsWith("880") ? `+${key}` : "",
  ].filter(Boolean)));
  await CustomerModel.updateMany(
    { phone: { $in: phoneVariants } },
    {
      $set: {
        marketingSentAt: new Date(),
        marketingLastCampaignId: campaign._id,
        marketingLastCampaignName: campaign.name,
        marketingLastSender: senderPhone || "",
      },
    }
  ).catch((err) => {
    logger?.warn?.({ err: err.message, recipientKey: key }, "[WA Campaign] Failed updating CustomerModel history");
  });
};

// Processes one recipient for a running campaign and schedules the next send
export const processCampaignTick = async (campaignId) => {
  const acquired = await acquireCampaignLock(campaignId);
  if (!acquired) return;
  const { campaign, lockId } = acquired;

  try {
    await recoverStaleProcessing(campaign._id);
    await reconcilePendingHistory(campaign);

    const waStatus = getWhatsAppStatus();
    if (waStatus?.status !== "connected") {
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id },
        {
          $set: {
            status: "paused",
            pausedAt: new Date(),
            nextSendAt: null,
            lastError: "WhatsApp disconnected — connect or switch number, then Resume.",
          },
        }
      );
      clearCampaignTimer(campaign._id);
      return;
    }

    const claimToken = crypto.randomBytes(8).toString("hex");
    const recipient = await MarketingCampaignRecipientModel.findOneAndUpdate(
      { campaignId: campaign._id, status: "pending" },
      { $set: { status: "processing", claimedAt: new Date(), claimToken }, $inc: { attempts: 1 } },
      { sort: { _id: 1 }, new: true }
    );

    if (!recipient) {
      const doneCounters = await syncCampaignCounters(campaign._id);
      if (doneCounters.reconcileNeededCount > 0) {
        const reconcileAt = new Date(Date.now() + 30 * 1000);
        await MarketingCampaignModel.updateOne(
          { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
          { $set: { nextSendAt: reconcileAt } }
        );
        scheduleCampaignTick(campaign._id, reconcileAt);
        return;
      }
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id },
        { $set: { status: "completed", completedAt: new Date(), nextSendAt: null, lastError: "" } }
      );
      clearCampaignTimer(campaign._id);
      return;
    }

    const alreadyDelivered = await MarketingDeliveryHistoryModel.findOne({
      campaignId: campaign._id,
      recipientKey: recipient.recipientKey,
      status: "sent",
    }).lean();

    if (alreadyDelivered) {
      await MarketingCampaignRecipientModel.updateOne(
        { _id: recipient._id, status: "processing", claimToken },
        {
          $set: {
            status: "sent",
            sentAt: alreadyDelivered.sentAt || new Date(),
            senderPhone: alreadyDelivered.senderPhone || "",
            providerMessageId: alreadyDelivered.providerMessageId || "",
            claimToken: "",
            lastError: "",
          },
        }
      );
      await syncCampaignCounters(campaign._id);
      const nextQuick = new Date(Date.now() + 1000);
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
        { $set: { nextSendAt: nextQuick } }
      );
      scheduleCampaignTick(campaign._id, nextQuick);
      return;
    }

    const senderPhone = String(waStatus?.connectedPhone || "").trim();
    const firstName = String(recipient.name || "Customer").trim().split(/\s+/)[0] || "Customer";
    const text = String(campaign.messageTemplate || "")
      .replace(/\{\{\s*name\s*\}\}/gi, recipient.name || "Customer")
      .replace(/\{\{\s*firstName\s*\}\}/gi, firstName);

    const crashRecoveredMsg = await WhatsAppMessageModel.findOne({
      marketingCampaignId: campaign._id,
      marketingRecipientKey: recipient.recipientKey,
      direction: "out",
    }).select("messageId timestamp marketingSenderPhone").lean().catch(() => null);

    if (crashRecoveredMsg) {
      const recoveredAt = crashRecoveredMsg.timestamp ? new Date(crashRecoveredMsg.timestamp) : new Date();
      const recoveredSender = crashRecoveredMsg.marketingSenderPhone || senderPhone;
      let reconciled = true;
      try {
        await MarketingDeliveryHistoryModel.updateOne(
          { campaignId: campaign._id, recipientKey: recipient.recipientKey },
          {
            $set: {
              campaignName: campaign.name,
              name: recipient.name || "",
              phone: recipient.phone || "",
              jid: recipient.jid || "",
              senderPhone: recoveredSender,
              providerMessageId: crashRecoveredMsg.messageId || "",
              status: "sent",
              error: "",
              sentAt: recoveredAt,
            },
          },
          { upsert: true }
        );
      } catch (histErr) {
        reconciled = false;
        logger?.error?.({ err: histErr.message, recipientId: recipient._id }, "[WA Campaign] Crash-recovery history write failed");
      }
      await MarketingCampaignRecipientModel.updateOne(
        { _id: recipient._id, status: "processing", claimToken },
        {
          $set: {
            status: reconciled ? "sent" : "reconcile_needed",
            sentAt: recoveredAt,
            senderPhone: recoveredSender,
            providerMessageId: crashRecoveredMsg.messageId || "",
            claimToken: "",
            lastError: "",
          },
        }
      );
      await syncCampaignCounters(campaign._id);
      const nextQuick = new Date(Date.now() + 1000);
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
        { $set: { nextSendAt: nextQuick } }
      );
      scheduleCampaignTick(campaign._id, nextQuick);
      return;
    }

    let leaseLost = false;
    const leaseRenewTimer = setInterval(async () => {
      const ok = await renewWorkerLeases(campaign._id, lockId, recipient._id, claimToken);
      if (!ok) leaseLost = true;
    }, LEASE_RENEW_MS);

    try {
      const result = await sendWhatsAppText({
        jidOrPhone: recipient.jid || recipient.phone,
        text,
        senderName: "Campaign",
        marketingCampaignId: campaign._id,
        marketingRecipientKey: recipient.recipientKey,
        marketingSenderPhone: senderPhone,
      });
      const sentAt = new Date();
      const messageId = result?.messageId || "";
      if (leaseLost) {
        logger?.warn?.({ campaignId: campaign._id, recipientId: recipient._id }, "[WA Campaign] Lease lost during send; scheduling recovery tick");
        await MarketingCampaignRecipientModel.updateOne(
          { _id: recipient._id, status: "processing", claimToken },
          { $set: { status: "pending", claimedAt: null, claimToken: "" } }
        ).catch(() => null);
        const recoverAt = new Date(Date.now() + 30 * 1000);
        const stillActive = await MarketingCampaignModel.findOneAndUpdate(
          { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
          { $set: { nextSendAt: recoverAt } },
          { new: true }
        ).catch(() => null);
        if (stillActive) scheduleCampaignTick(campaign._id, recoverAt);
        else clearCampaignTimer(campaign._id);
        return;
      }
      const recClaim = await MarketingCampaignRecipientModel.findOneAndUpdate(
        { _id: recipient._id, status: "processing", claimToken },
        {
          $set: {
            status: "reconcile_needed",
            sentAt,
            senderPhone,
            providerMessageId: messageId,
            claimToken: "",
            lastError: "",
          },
        },
        { new: true }
      );
      if (!recClaim) {
        logger?.warn?.({ campaignId: campaign._id, recipientId: recipient._id }, "[WA Campaign] Claim ownership lost; scheduling recovery tick");
        const recoverAt = new Date(Date.now() + 30 * 1000);
        const stillActive = await MarketingCampaignModel.findOneAndUpdate(
          { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
          { $set: { nextSendAt: recoverAt } },
          { new: true }
        ).catch(() => null);
        if (stillActive) scheduleCampaignTick(campaign._id, recoverAt);
        else clearCampaignTimer(campaign._id);
        return;
      }
      try {
        await MarketingDeliveryHistoryModel.updateOne(
          { campaignId: campaign._id, recipientKey: recipient.recipientKey },
          {
            $set: {
              campaignName: campaign.name,
              name: recipient.name || "",
              phone: recipient.phone || "",
              jid: recipient.jid || "",
              senderPhone,
              providerMessageId: messageId,
              status: "sent",
              error: "",
              sentAt,
            },
          },
          { upsert: true }
        );
        await MarketingCampaignRecipientModel.updateOne(
          { _id: recipient._id, status: "reconcile_needed" },
          { $set: { status: "sent", lastError: "" } }
        );
      } catch (histErr) {
        logger?.error?.({ err: histErr.message, campaignId: campaign._id, recipientKey: recipient.recipientKey }, "[WA Campaign] History write failed; kept as reconcile_needed");
        await MarketingCampaignRecipientModel.updateOne(
          { _id: recipient._id, status: "reconcile_needed" },
          { $set: { lastError: "History write failed; pending reconciliation" } }
        );
      }
      await recordCustomerMarketingHistory(recipient, campaign, senderPhone);
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id },
        {
          $set: {
            activeSenderPhone: senderPhone,
            lastSentAt: sentAt,
            lastRecipientName: recipient.name || "",
            lastRecipientPhone: recipient.phone || "",
            lastError: "",
          },
        }
      );
    } catch (err) {
      const msg = err?.message || "Failed to send WhatsApp message";
      const isDisconnected = err?.statusCode === 503;
      await MarketingCampaignRecipientModel.updateOne(
        { _id: recipient._id, status: "processing", claimToken },
        {
          $set: isDisconnected
            ? { status: "pending", claimedAt: null, claimToken: "", lastError: msg }
            : { status: "failed", claimToken: "", lastError: msg },
        }
      );
      if (isDisconnected) {
        await syncCampaignCounters(campaign._id);
        await MarketingCampaignModel.updateOne(
          { _id: campaign._id },
          {
            $set: {
              status: "paused",
              pausedAt: new Date(),
              nextSendAt: null,
              lastError: "WhatsApp disconnected — connect or switch number, then Resume.",
            },
            $inc: { runGeneration: 1 },
          }
        );
        clearCampaignTimer(campaign._id);
        return;
      }
    } finally {
      clearInterval(leaseRenewTimer);
    }

    const counters = await syncCampaignCounters(campaign._id);
    if (counters.pendingCount === 0) {
      if (counters.reconcileNeededCount > 0) {
        const reconcileAt = new Date(Date.now() + 30 * 1000);
        await MarketingCampaignModel.updateOne(
          { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
          { $set: { nextSendAt: reconcileAt } }
        );
        scheduleCampaignTick(campaign._id, reconcileAt);
        return;
      }
      await MarketingCampaignModel.updateOne(
        { _id: campaign._id },
        { $set: { status: "completed", completedAt: new Date(), nextSendAt: null } }
      );
      clearCampaignTimer(campaign._id);
      return;
    }

    const stillRunning = await MarketingCampaignModel.findOne({
      _id: campaign._id,
      status: "running",
      runGeneration: campaign.runGeneration,
    }).select("_id").lean();
    if (!stillRunning) {
      clearCampaignTimer(campaign._id);
      return;
    }

    const gapSec = randInt(Number(campaign.minGapSec) || 25, Number(campaign.maxGapSec) || 55);
    const nextSendAt = new Date(Date.now() + gapSec * 1000);
    const updated = await MarketingCampaignModel.findOneAndUpdate(
      { _id: campaign._id, status: "running", runGeneration: campaign.runGeneration },
      { $set: { nextSendAt } },
      { new: true }
    );
    if (updated) {
      scheduleCampaignTick(campaign._id, nextSendAt);
    } else {
      clearCampaignTimer(campaign._id);
    }
  } finally {
    await releaseCampaignLock(campaign._id, lockId);
  }
};

// Normalizes raw recipient input rows into deduplicated canonical recipient documents
const normalizeRecipientInputs = (campaignId, rawRecipients = []) => {
  const seen = new Set();
  const docs = [];
  rawRecipients.forEach((r) => {
    const key = normalizeBdPhoneKey(r?.recipientKey || r?.key || r?.phone);
    const jid = normalizeWhatsAppJid(r?.jid || r?.phone || key);
    if (!key || !jid || seen.has(key)) return;
    seen.add(key);
    docs.push({
      campaignId,
      recipientKey: key,
      name: String(r?.name || "Customer").trim().slice(0, 120),
      phone: String(r?.phone || key).trim().slice(0, 40),
      jid,
      source: ["customers", "completed", "orders", "members", "manual"].includes(r?.source) ? r.source : "customers",
      siteKey: String(r?.siteKey || "").trim().toLowerCase(),
      lastOrderAt: r?.lastOrderAt ? new Date(r.lastOrderAt) : null,
      status: "pending",
    });
  });
  return docs;
};

// Inserts new recipients into a campaign while preserving any existing sent/failed recipients
const upsertCampaignRecipients = async (campaignId, rawRecipients = []) => {
  const docs = normalizeRecipientInputs(campaignId, rawRecipients);
  if (!docs.length) return 0;
  try {
    const res = await MarketingCampaignRecipientModel.insertMany(docs, { ordered: false });
    return res.length;
  } catch (err) {
    if (err?.code === 11000 || Array.isArray(err?.insertedDocs)) {
      return Array.isArray(err?.insertedDocs) ? err.insertedDocs.length : 0;
    }
    throw err;
  }
};

// Creates a new marketing campaign with an immutable snapshot of selected recipients
export const createCampaign = async ({
  name,
  siteKey = "all",
  messageTemplate,
  minGapSec = 25,
  maxGapSec = 55,
  recipients = [],
  createdBy = null,
}) => {
  const cleanName = String(name || "").trim();
  const cleanMsg = String(messageTemplate || "").trim();
  if (!cleanName) throw Object.assign(new Error("Campaign name is required."), { statusCode: 400 });
  if (!cleanMsg) throw Object.assign(new Error("Campaign message is required."), { statusCode: 400 });

  const minG = Math.max(5, Math.min(3600, Number(minGapSec) || 25));
  const maxG = Math.max(minG, Math.min(3600, Number(maxGapSec) || 55));

  const campaign = await MarketingCampaignModel.create({
    name: cleanName,
    siteKey: String(siteKey || "all").trim().toLowerCase() || "all",
    messageTemplate: cleanMsg,
    minGapSec: minG,
    maxGapSec: maxG,
    status: "draft",
    createdBy,
  });

  await upsertCampaignRecipients(campaign._id, recipients);
  await syncCampaignCounters(campaign._id);
  return getCampaignDetail(campaign._id);
};

// Updates campaign details (paused/draft only for template/site) or appends new unique recipients
export const updateCampaign = async (campaignId, { name, siteKey, messageTemplate, minGapSec, maxGapSec, addRecipients = [] }) => {
  const campaign = await MarketingCampaignModel.findById(campaignId);
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });

  if (campaign.status === "running" && (messageTemplate !== undefined || siteKey !== undefined)) {
    throw Object.assign(new Error("Pause the campaign before editing the message or site scope."), { statusCode: 409 });
  }

  const patch = {};
  if (name !== undefined && String(name).trim()) patch.name = String(name).trim();
  if (siteKey !== undefined) patch.siteKey = String(siteKey || "all").trim().toLowerCase() || "all";
  if (messageTemplate !== undefined && String(messageTemplate).trim()) patch.messageTemplate = String(messageTemplate).trim();
  if (minGapSec !== undefined || maxGapSec !== undefined) {
    const minG = Math.max(5, Math.min(3600, Number(minGapSec ?? campaign.minGapSec) || 25));
    const maxG = Math.max(minG, Math.min(3600, Number(maxGapSec ?? campaign.maxGapSec) || 55));
    patch.minGapSec = minG;
    patch.maxGapSec = maxG;
  }

  if (Object.keys(patch).length) {
    await MarketingCampaignModel.updateOne({ _id: campaign._id }, { $set: patch });
  }
  if (Array.isArray(addRecipients) && addRecipients.length > 0) {
    await upsertCampaignRecipients(campaign._id, addRecipients);
  }
  await syncCampaignCounters(campaign._id);
  return getCampaignDetail(campaign._id);
};

// Starts a draft campaign or resumes a paused campaign from the next pending recipient
export const startCampaign = async (campaignId) => {
  const campaign = await MarketingCampaignModel.findById(campaignId);
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });

  const waStatus = getWhatsAppStatus();
  if (waStatus?.status !== "connected") {
    throw Object.assign(new Error("WhatsApp is not connected. Connect a WhatsApp number first."), { statusCode: 503 });
  }

  await recoverStaleProcessing(campaign._id);
  const counters = await syncCampaignCounters(campaign._id);
  if (counters.pendingCount === 0) {
    await MarketingCampaignModel.updateOne(
      { _id: campaign._id },
      { $set: { status: "completed", completedAt: new Date(), nextSendAt: null } }
    );
    throw Object.assign(new Error("No pending recipients left in this campaign."), { statusCode: 409 });
  }

  const nextSendAt = new Date(Date.now() + 1500);
  await MarketingCampaignModel.updateOne(
    { _id: campaign._id },
    {
      $set: {
        status: "running",
        activeSenderPhone: String(waStatus?.connectedPhone || "").trim(),
        startedAt: campaign.startedAt || new Date(),
        pausedAt: null,
        nextSendAt,
        lastError: "",
        workerLockId: "",
        workerLockUntil: null,
      },
      $inc: { runGeneration: 1 },
    }
  );

  scheduleCampaignTick(campaign._id, nextSendAt);
  return getCampaignDetail(campaign._id);
};

// Pauses a running campaign while preserving all sent and pending recipient states
export const pauseCampaign = async (campaignId) => {
  const campaign = await MarketingCampaignModel.findById(campaignId);
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });
  clearCampaignTimer(campaign._id);
  await MarketingCampaignModel.updateOne(
    { _id: campaign._id },
    {
      $set: { status: "paused", pausedAt: new Date(), nextSendAt: null, workerLockId: "", workerLockUntil: null },
      $inc: { runGeneration: 1 },
    }
  );
  return getCampaignDetail(campaign._id);
};

// Resets failed recipients back to pending and reschedules if campaign is currently running
export const retryFailedRecipients = async (campaignId) => {
  const campaign = await MarketingCampaignModel.findById(campaignId);
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });
  await MarketingCampaignRecipientModel.updateMany(
    { campaignId: campaign._id, status: "failed" },
    { $set: { status: "pending", claimedAt: null, claimToken: "", lastError: "" } }
  );
  await syncCampaignCounters(campaign._id);
  if (campaign.status === "completed") {
    await MarketingCampaignModel.updateOne({ _id: campaign._id }, { $set: { status: "paused", completedAt: null } });
  } else if (campaign.status === "running") {
    const nextSendAt = new Date(Date.now() + 1500);
    await MarketingCampaignModel.updateOne({ _id: campaign._id }, { $set: { nextSendAt } });
    scheduleCampaignTick(campaign._id, nextSendAt);
  }
  return getCampaignDetail(campaign._id);
};

// Deletes a non-running campaign and its recipient snapshot records
export const deleteCampaign = async (campaignId) => {
  const campaign = await MarketingCampaignModel.findById(campaignId);
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });
  if (campaign.status === "running") {
    throw Object.assign(new Error("Pause the campaign before deleting it."), { statusCode: 409 });
  }
  clearCampaignTimer(campaign._id);
  await Promise.all([
    MarketingCampaignRecipientModel.deleteMany({ campaignId: campaign._id }),
    MarketingDeliveryHistoryModel.updateMany(
      { campaignId: campaign._id },
      { $set: { campaignDeletedAt: new Date() } }
    ),
    MarketingCampaignModel.deleteOne({ _id: campaign._id }),
  ]);
  return { deleted: true, id: String(campaign._id) };
};

// Lists all marketing campaigns with live next-recipient preview and connection info
export const listCampaigns = async () => {
  const campaigns = await MarketingCampaignModel.find({}).sort({ createdAt: -1 }).lean();
  const waStatus = getWhatsAppStatus();
  const items = await Promise.all(
    campaigns.map(async (c) => {
      const nextRecipient = c.pendingCount > 0
        ? await MarketingCampaignRecipientModel.findOne({ campaignId: c._id, status: "pending" })
            .sort({ _id: 1 })
            .select("name phone recipientKey source")
            .lean()
        : null;
      return {
        ...c,
        id: String(c._id),
        nextRecipient,
      };
    })
  );
  return {
    campaigns: items,
    whatsapp: {
      status: waStatus?.status || "disconnected",
      connectedPhone: waStatus?.connectedPhone || "",
    },
  };
};

// Returns full campaign details, next recipient, and paginated recipient delivery logs
export const getCampaignDetail = async (campaignId, { status = "", page = 1, limit = 50 } = {}) => {
  const campaign = await MarketingCampaignModel.findById(campaignId).lean();
  if (!campaign) throw Object.assign(new Error("Campaign not found."), { statusCode: 404 });

  const safeLimit = Math.min(200, Math.max(1, Number(limit) || 50));
  const safePage = Math.max(1, Number(page) || 1);
  const query = { campaignId: campaign._id };
  if (status) query.status = status;

  const [recipients, totalRows, nextRecipient] = await Promise.all([
    MarketingCampaignRecipientModel.find(query)
      .sort({ _id: 1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    MarketingCampaignRecipientModel.countDocuments(query),
    MarketingCampaignRecipientModel.findOne({ campaignId: campaign._id, status: "pending" })
      .sort({ _id: 1 })
      .select("name phone recipientKey source")
      .lean(),
  ]);

  const waStatus = getWhatsAppStatus();
  return {
    campaign: {
      ...campaign,
      id: String(campaign._id),
      nextRecipient,
    },
    recipients,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total: totalRows,
      totalPages: Math.max(1, Math.ceil(totalRows / safeLimit)),
    },
    whatsapp: {
      status: waStatus?.status || "disconnected",
      connectedPhone: waStatus?.connectedPhone || "",
    },
  };
};

// Resumes any running marketing campaigns automatically when the backend server boots
export const resumeMarketingCampaignsOnBoot = async (attempt = 0) => {
  if (mongoose.connection?.readyState !== 1) {
    if (attempt < 5) {
      setTimeout(() => {
        void resumeMarketingCampaignsOnBoot(attempt + 1);
      }, 2000);
    }
    return;
  }
  const running = await MarketingCampaignModel.find({ status: "running" }).select("_id nextSendAt").lean().catch(() => []);
  for (const c of running) {
    await recoverStaleProcessing(c._id);
    const target = c.nextSendAt && new Date(c.nextSendAt).getTime() > Date.now()
      ? new Date(c.nextSendAt)
      : new Date(Date.now() + 5000);
    scheduleCampaignTick(c._id, target);
  }
};

// Clears all in-memory campaign worker timers during graceful server shutdown
export const stopMarketingCampaignWorkers = () => {
  for (const timer of campaignTimers.values()) {
    clearTimeout(timer);
  }
  campaignTimers.clear();
};
