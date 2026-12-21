import { createRequire } from "module";
import { PushSubscriptionModel } from "../models/pushSubscription.model.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

let vapidConfigured = false;

// Returns the configured VAPID public key from environment variables
export const getVapidPublicKey = () => String(process.env.VAPID_PUBLIC_KEY || "").trim();

// Checks whether both VAPID public and private keys are configured
export const isWebPushConfigured = () =>
  Boolean(getVapidPublicKey() && String(process.env.VAPID_PRIVATE_KEY || "").trim());

// Lazily initializes web-push VAPID details when keys are available
const ensureVapidConfigured = () => {
  if (vapidConfigured) return true;
  if (!isWebPushConfigured()) return false;
  const subject = String(process.env.VAPID_SUBJECT || "mailto:admin@surokkha.shop").trim();
  const publicKey = getVapidPublicKey();
  const privateKey = String(process.env.VAPID_PRIVATE_KEY || "").trim();
  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
  return true;
};

// Saves or updates a push subscription for an authenticated admin user
export const savePushSubscription = async ({ userId, subscription, userAgent = "" }) => {
  const endpoint = String(subscription?.endpoint || "").trim();
  const p256dh = String(subscription?.keys?.p256dh || "").trim();
  const auth = String(subscription?.keys?.auth || "").trim();
  if (!endpoint || !p256dh || !auth) {
    throw new Error("Invalid push subscription payload");
  }
  return PushSubscriptionModel.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        userId: userId || null,
        endpoint,
        keys: { p256dh, auth },
        userAgent: String(userAgent || "").slice(0, 400),
        enabled: true,
        lastUsedAt: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

// Removes a push subscription by its endpoint URL
export const removePushSubscription = async (endpoint) => {
  const cleanEndpoint = String(endpoint || "").trim();
  if (!cleanEndpoint) return { deletedCount: 0 };
  return PushSubscriptionModel.deleteOne({ endpoint: cleanEndpoint });
};

// Sends a Web Push notification to all enabled admin subscriptions without throwing
export const sendPushToAdmins = async ({ title, body, url = "/dashboard", tag = "admin-alert", icon = "/favicon.ico" }) => {
  try {
    if (!ensureVapidConfigured()) {
      return { sent: 0, failed: 0, total: 0 };
    }
    const subscriptions = await PushSubscriptionModel.find({ enabled: true }).lean();
    if (!subscriptions.length) {
      return { sent: 0, failed: 0, total: 0 };
    }
    const payload = JSON.stringify({
      title: String(title || "Surokkha Notification"),
      body: String(body || ""),
      url: String(url || "/dashboard"),
      tag: String(tag || "admin-alert"),
      icon: String(icon || "/favicon.ico"),
    });
    const staleEndpoints = [];
    const results = await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.keys?.p256dh,
                auth: sub.keys?.auth,
              },
            },
            payload
          );
          return true;
        } catch (err) {
          const statusCode = Number(err?.statusCode || 0);
          if (statusCode === 404 || statusCode === 410) {
            staleEndpoints.push(sub.endpoint);
          }
          throw err;
        }
      })
    );
    if (staleEndpoints.length) {
      await PushSubscriptionModel.deleteMany({ endpoint: { $in: staleEndpoints } }).catch(() => {});
    }
    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.length - sent;
    return { sent, failed, total: results.length };
  } catch (err) {
    console.error("Non-blocking web push dispatch error:", err?.message || err);
    return { sent: 0, failed: 0, total: 0 };
  }
};
