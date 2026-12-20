import {
  isWebPushConfigured,
  getVapidPublicKey,
  savePushSubscription,
  removePushSubscription,
  sendPushToAdmins,
} from "../../common/services/webPush.service.js";

// Returns Web Push configuration status and VAPID public key
export const getVapidKey = async (_req, res, next) => {
  try {
    return res.json({
      configured: isWebPushConfigured(),
      publicKey: getVapidPublicKey(),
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
