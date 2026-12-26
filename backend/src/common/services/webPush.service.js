import { createRequire } from "module";
import { PushSubscriptionModel } from "../models/pushSubscription.model.js";
import { StoreSettingsModel } from "../models/storeSettings.model.js";

const require = createRequire(import.meta.url);
const webpush = require("web-push");

const WEB_PUSH_SETTINGS_KEY = "web-push-vapid";
const DEFAULT_VAPID_SUBJECT = "mailto:admin@surokkha.shop";

let cachedVapid = null;
let vapidConfigured = false;
let initPromise = null;

// Loads or auto-generates the persistent VAPID keypair in StoreSettingsModel without env vars
const ensureVapidKeys = async () => {
  if (cachedVapid?.publicKey && cachedVapid?.privateKey) {
    return cachedVapid;
  }
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const existing = await StoreSettingsModel.findOne({ key: WEB_PUSH_SETTINGS_KEY }).lean();
      if (existing?.webPush?.publicKey && existing?.webPush?.privateKey) {
        cachedVapid = {
          publicKey: String(existing.webPush.publicKey).trim(),
          privateKey: String(existing.webPush.privateKey).trim(),
          subject: String(existing.webPush.subject || DEFAULT_VAPID_SUBJECT).trim(),
        };
        return cachedVapid;
      }

      const generated = webpush.generateVAPIDKeys();
      const doc = await StoreSettingsModel.findOneAndUpdate(
        { key: WEB_PUSH_SETTINGS_KEY },
        {
          $setOnInsert: {
            key: WEB_PUSH_SETTINGS_KEY,
            webPush: {
              publicKey: generated.publicKey,
              privateKey: generated.privateKey,
              subject: DEFAULT_VAPID_SUBJECT,
            },
          },
        },
        { upsert: true, new: true }
      ).lean();

      cachedVapid = {
        publicKey: String(doc?.webPush?.publicKey || generated.publicKey).trim(),
        privateKey: String(doc?.webPush?.privateKey || generated.privateKey).trim(),
        subject: String(doc?.webPush?.subject || DEFAULT_VAPID_SUBJECT).trim(),
      };
      return cachedVapid;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
};

// Returns the DB-stored VAPID public key (auto-generating keys on first access)
export const getVapidPublicKey = async () => {
  const keys = await ensureVapidKeys();
  return keys?.publicKey || "";
};

// Checks whether DB-backed VAPID keys are ready
export const isWebPushConfigured = async () => {
  const keys = await ensureVapidKeys();
  return Boolean(keys?.publicKey && keys?.privateKey);
};

// Lazily initializes web-push VAPID details from DB-stored keys
const ensureVapidConfigured = async () => {
  if (vapidConfigured) return true;
  const keys = await ensureVapidKeys();
  if (!keys?.publicKey || !keys?.privateKey) return false;
  webpush.setVapidDetails(keys.subject || DEFAULT_VAPID_SUBJECT, keys.publicKey, keys.privateKey);
  vapidConfigured = true;
  return true;
};

// Returns safe Web Push VAPID settings for the admin settings UI
export const getWebPushSettings = async () => {
  const keys = await ensureVapidKeys();
  return {
    configured: Boolean(keys?.publicKey && keys?.privateKey),
    publicKey: keys?.publicKey || "",
    hasPrivateKey: Boolean(keys?.privateKey),
    subject: keys?.subject || DEFAULT_VAPID_SUBJECT,
  };
};

// Saves updated Web Push VAPID settings into StoreSettingsModel and resets in-memory cache
export const updateWebPushSettings = async ({ publicKey, privateKey, subject } = {}) => {
  const existing = await ensureVapidKeys();
  const nextPublic = String(publicKey ?? existing?.publicKey ?? "").trim();
  const nextPrivate = String(privateKey || existing?.privateKey || "").trim();
  const nextSubject = String(subject ?? existing?.subject ?? DEFAULT_VAPID_SUBJECT).trim() || DEFAULT_VAPID_SUBJECT;
  if (!nextPublic || !nextPrivate) {
    throw new Error("Both VAPID public key and private key are required");
  }
  await StoreSettingsModel.findOneAndUpdate(
    { key: WEB_PUSH_SETTINGS_KEY },
    {
      $set: {
        key: WEB_PUSH_SETTINGS_KEY,
        webPush: {
          publicKey: nextPublic,
          privateKey: nextPrivate,
          subject: nextSubject,
        },
      },
    },
    { upsert: true, new: true }
  );
  cachedVapid = { publicKey: nextPublic, privateKey: nextPrivate, subject: nextSubject };
  vapidConfigured = false;
  return getWebPushSettings();
};

// Generates a fresh VAPID keypair in StoreSettingsModel and resets active subscriptions cache
export const regenerateWebPushKeys = async () => {
  const existing = await ensureVapidKeys().catch(() => null);
  const generated = webpush.generateVAPIDKeys();
  const nextSubject = String(existing?.subject || DEFAULT_VAPID_SUBJECT).trim() || DEFAULT_VAPID_SUBJECT;
  await StoreSettingsModel.findOneAndUpdate(
    { key: WEB_PUSH_SETTINGS_KEY },
    {
      $set: {
        key: WEB_PUSH_SETTINGS_KEY,
        webPush: {
          publicKey: generated.publicKey,
          privateKey: generated.privateKey,
          subject: nextSubject,
        },
      },
    },
    { upsert: true, new: true }
  );
  cachedVapid = { publicKey: generated.publicKey, privateKey: generated.privateKey, subject: nextSubject };
  vapidConfigured = false;
  return getWebPushSettings();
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
    if (!(await ensureVapidConfigured())) {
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
