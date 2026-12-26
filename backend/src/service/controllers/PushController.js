import {
  isWebPushConfigured,
  getVapidPublicKey,
  getWebPushSettings,
  updateWebPushSettings,
  regenerateWebPushKeys,
  savePushSubscription,
  removePushSubscription,
  sendPushToAdmins,
} from "../../common/services/webPush.service.js";

// Returns Web Push configuration status and VAPID public key
export const getVapidKey = async (_req, res, next) => {
  try {
    const [configured, publicKey] = await Promise.all([
      isWebPushConfigured(),
      getVapidPublicKey(),
    ]);
    return res.json({
      configured,
      publicKey,
    });
  } catch (error) {
    return next(error);
  }
};

// Saves a browser push subscription for the authenticated user
export const subscribePush = async (req, res, next) => {
  try {
    const subscription = req.body?.subscription;
    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return res.status(400).json({ status: "error", message: "Valid push subscription is required" });
    }
    const userId = req.user?._id || req.user?.id || null;
    const userAgent = req.headers?.["user-agent"] || "";
    const saved = await savePushSubscription({ userId, subscription, userAgent });
    return res.status(201).json({ status: "success", data: saved });
  } catch (error) {
    return next(error);
  }
};

// Removes a browser push subscription by endpoint
export const unsubscribePush = async (req, res, next) => {
  try {
    const endpoint = req.body?.endpoint;
    if (!endpoint) {
      return res.status(400).json({ status: "error", message: "Subscription endpoint is required" });
    }
    await removePushSubscription(endpoint);
    return res.json({ status: "success" });
  } catch (error) {
    return next(error);
  }
};

// Sends a test Web Push notification to all subscribed admins
export const sendTestPush = async (_req, res, next) => {
  try {
    const result = await sendPushToAdmins({
      title: "Test Notification",
      body: "Web Push notifications are active on this device.",
      url: "/dashboard",
      tag: "test-push",
    });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
};

// Returns DB-backed Web Push VAPID settings for the admin settings page
export const getPushSettings = async (_req, res, next) => {
  try {
    const data = await getWebPushSettings();
    return res.json({ status: "success", data });
  } catch (error) {
    return next(error);
  }
};

// Updates DB-backed Web Push VAPID settings from the admin settings page
export const updatePushSettings = async (req, res, next) => {
  try {
    const { publicKey, privateKey, subject } = req.body || {};
    const data = await updateWebPushSettings({ publicKey, privateKey, subject });
    return res.json({ status: "success", data });
  } catch (error) {
    if (error?.message?.includes("required")) {
      return res.status(400).json({ status: "error", message: error.message });
    }
    return next(error);
  }
};

// Regenerates fresh DB-backed VAPID keys for Web Push notifications
export const regeneratePushSettings = async (_req, res, next) => {
  try {
    const data = await regenerateWebPushKeys();
    return res.json({ status: "success", data });
  } catch (error) {
    return next(error);
  }
};
