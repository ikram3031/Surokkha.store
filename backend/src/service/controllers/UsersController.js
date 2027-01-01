import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import multer from "multer";
import sharp from "sharp";
import mongoose from "mongoose";
import { UserModel } from "../../common/models/user.model.js";
import { AssetModel } from "../../common/models/asset.model.js";
import { hashPassword } from "../../common/utils/password.js";
import { config as clientConfig } from "../../common/config/index.js";
import { renderUserInviteEmail } from "../../common/templates/userInviteEmailTemplate.js";
import {
  validateCreateUserPayload,
  validateUpdateUserPayload,
  validateResetPasswordPayload,
} from "../../common/helper/userControllerHelper.js";
import { LogModel } from "../../common/models/log.model.js";
import { getSmtpTransport, getWebmailAddress, copyToWebmailInbox } from "../../common/services/smtpConfig.service.js";
import { sendPasswordChangedEmail } from "../../common/utils/otpDelivery.js";
import { canManageRole } from "../../common/middlewares/auth.middleware.js";
import { grantedGroupsFor, sanitizeAccessGroups } from "../../common/config/accessGroups.js";
import {
  getNotificationRecipientUserIds,
  setUserEmailNotification,
  syncUserNotificationRecipient,
  removeUserNotificationRecipient,
} from "../../common/utils/notificationRecipients.js";

// Plain YYYY-MM-DD is the start of that Bangladesh day
const parseAccessDate = (value) => {
  const text = String(value);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(`${text}T00:00:00.000+06:00`) : new Date(text);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

/**
 * Menu grants (extraMenus) and the Accounts data date are Owner-only. The date is stamped
 * the first time a user gets Accounts access, so they only see records from that day on.
 */
const accessUpdatesFor = (actorRole, payload, current = {}) => {
  if ((payload.extraMenus !== undefined || payload.dataAccessFrom !== undefined) && actorRole !== "Owner") {
    return { status: 403, error: "Only the Owner can change menu access" };
  }
  const updates = {};
  if (payload.extraMenus !== undefined) {
    if (!Array.isArray(payload.extraMenus)) return { status: 400, error: "extraMenus must be an array" };
    updates.extraMenus = sanitizeAccessGroups(payload.extraMenus);
  }
  if (payload.dataAccessFrom !== undefined) {
    if (payload.dataAccessFrom === null || payload.dataAccessFrom === "") {
      updates.dataAccessFrom = null;
    } else {
      const date = parseAccessDate(payload.dataAccessFrom);
      if (!date) return { status: 400, error: "dataAccessFrom must be a valid date" };
      updates.dataAccessFrom = date;
    }
  }
  const role = payload.role ?? current.role;
  const extraMenus = updates.extraMenus ?? current.extraMenus ?? [];
  const getsAccounts = grantedGroupsFor({ role, extraMenus }).has("accounts");
  if (getsAccounts && !current.dataAccessFrom && updates.dataAccessFrom === undefined) {
    updates.dataAccessFrom = new Date();
  }
  return { updates };
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Dispatches user invitation email via active SMTP configuration and puts a link-free notice in Webmail Inbox
export const sendInvitationEmail = async ({ user, inviteUrl, inviter = null }) => {
  try {
    const [{ transport, config: smtpConfig }, webmailAddress] = await Promise.all([
      getSmtpTransport(),
      getWebmailAddress(),
    ]);
    if (!smtpConfig.isConfigured || !transport) {
      console.warn(`[UsersController] Cannot send invitation email to ${user.email}: SMTP is not configured`);
      return { success: false, reason: "SMTP credentials not configured" };
    }

    const brandName = smtpConfig.fromName || clientConfig?.brandName || "Surokkha";
    const logoUrl = clientConfig?.logoUrl || "https://admin.plexivia.online/surokkha_logo.png";
    const fromEmail = smtpConfig.fromEmail || smtpConfig.user || `noreply@${clientConfig?.domain || "plexivia.online"}`;
    const fromAddress = `"${brandName}" <${fromEmail}>`;

    const info = await transport.sendMail({
      from: fromAddress,
      to: user.email,
      ...(webmailAddress ? { replyTo: { name: brandName, address: webmailAddress } } : {}),
      subject: `You're invited to join ${brandName} as ${user.role}`,
      html: renderUserInviteEmail({
        name: user.name,
        role: user.role,
        inviteUrl,
        brandName,
        logoUrl,
      }),
    });
    console.log(`[UsersController] Invitation email successfully dispatched to ${user.email} (MessageId: ${info.messageId})`);

    const inviterName = inviter?.name || "System Admin";
    const inviterEmail = inviter?.email || "";
    const inviterLabel = inviterEmail ? `${inviterName} (${inviterEmail})` : inviterName;
    const invitedName = user.name || user.email;
    const noticeText = `${inviterLabel} invited ${invitedName} (${user.email}) as ${user.role}.`;
    await copyToWebmailInbox({
      from: fromAddress,
      to: webmailAddress || user.email,
      subject: `User Invited: ${invitedName}`,
      text: noticeText,
      html: `<p>${escapeHtml(inviterLabel)} invited <strong>${escapeHtml(invitedName)}</strong> (${escapeHtml(user.email)}) as <strong>${escapeHtml(user.role)}</strong>.</p>`,
    });

    return { success: true, messageId: info.messageId };
  } catch (err) {
    console.error(`[UsersController] Failed to send invitation email to ${user.email}:`, err);
    return { success: false, error: err.message };
  }
};

// List all users in the system
export const listUsers = async (req, res, next) => {
  try {
    const [users, recipientIds] = await Promise.all([UserModel.find().lean(), getNotificationRecipientUserIds()]);
    const data = users.map((u) => ({ ...u, receiveEmailNotifications: recipientIds.has(String(u._id)) }));
    res.json({ data });
  } catch (error) {
    next(error);
  }
};

// Fetch a single user record by id
export const getUserById = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await UserModel.findById(userId).lean();
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
};

// Create a new user and send invitation with role-aware permission checks
export const createUser = async (req, res, next) => {
  try {
    const payload = req.body ?? {};
    const validationErrors = validateCreateUserPayload(payload);
    if (validationErrors.length > 0) {
      return res.status(400).json({ status: "error", message: "Invalid user payload", errors: validationErrors });
    }

    const creatorRole = req.user?.role || null;
    if (!canManageRole(creatorRole, payload.role || "Marketing Expert")) {
      return res.status(403).json({ status: "error", message: "Insufficient permissions to create this role" });
    }

    const email = payload.email.toLowerCase().trim();
    const existing = await UserModel.findOne({ email });
    const access = accessUpdatesFor(creatorRole, payload, existing && !existing.isActive ? existing : {});
    if (access.error) return res.status(access.status).json({ status: "error", message: access.error });
    if (existing) {
      if (!canManageRole(creatorRole, existing.role)) {
        return res.status(403).json({ status: "error", message: "Insufficient permissions to modify this user" });
      }
      if (existing.isActive) {
        return res.status(409).json({ status: "error", message: "A user with this email already exists" });
      }
    }

    const inviteToken = crypto.randomBytes(32).toString("hex");
    const inviteTokenExpiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);

    let passwordHash = null;
    if (payload.password && payload.password.trim()) {
      passwordHash = await hashPassword(payload.password.trim());
    }

    let user;
    if (existing && !existing.isActive) {
      existing.name = payload.name.trim();
      existing.role = payload.role || existing.role;
      existing.inviteToken = inviteToken;
      existing.inviteTokenExpiresAt = inviteTokenExpiresAt;
      if (passwordHash) existing.passwordHash = passwordHash;
      Object.assign(existing, access.updates);
      await existing.save();
      user = existing;
    } else {
      user = await UserModel.create({
        name: payload.name.trim(),
        email,
        phone: payload.phone ? payload.phone.trim() : "",
        role: payload.role || "Marketing Expert",
        passwordHash,
        inviteToken,
        inviteTokenExpiresAt,
        isActive: Boolean(passwordHash),
        createdBy: mongoose.isValidObjectId(req.user?.userId) ? req.user.userId : null,
        ...access.updates,
      });
    }

    // New users stay off the alert email list unless explicitly opted in (and active)
    if (payload.receiveEmailNotifications === true && user.isActive) {
      await setUserEmailNotification(user, true);
    } else if (!user.isActive) {
      await setUserEmailNotification(user, false);
    }

    const origin = req.headers.origin || req.headers.referer || "";
    let domainUrl = clientConfig?.dashboardUrl || "https://admin.plexivia.online";
    if (payload.domain) {
      domainUrl = payload.domain.startsWith("http") ? payload.domain : `https://${payload.domain}`;
    } else if (origin) {
      try {
        domainUrl = new URL(origin).origin;
      } catch (_) {}
    }
    const inviteUrl = `${domainUrl.replace(/\/$/, "")}/invite?token=${inviteToken}`;

    const mailResult = await sendInvitationEmail({ user, inviteUrl, inviter: req.user });

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "created",
        typeDid: "110",
        description: `${actorName} created system user ${user.name} (${user.email}) with role ${user.role}.`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for user create:", logErr);
    }

    res.status(201).json({
      status: "success",
      message: mailResult.success
        ? "User invited successfully. Invitation link sent via email."
        : "User invited successfully. (Note: Email delivery failed or SMTP not configured; share invite link manually).",
      data: user,
      inviteUrl,
      emailSent: mailResult.success,
      emailError: mailResult.error || (mailResult.success ? null : mailResult.reason),
    });
  } catch (error) {
    next(error);
  }
};

// Resend invitation email for a pending user
export const resendInvitation = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ status: "error", message: "User not found" });
    }

    if (!canManageRole(req.user?.role, user.role)) {
      return res.status(403).json({ status: "error", message: "Insufficient permissions to modify this user" });
    }

    if (user.isActive) {
      return res.status(400).json({ status: "error", message: "This user account is already active" });
    }

    const inviteToken = crypto.randomBytes(32).toString("hex");
    const inviteTokenExpiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000);

    user.inviteToken = inviteToken;
    user.inviteTokenExpiresAt = inviteTokenExpiresAt;
    await user.save();

    const origin = req.headers.origin || req.headers.referer || "";
    let domainUrl = clientConfig?.dashboardUrl || "https://admin.plexivia.online";
    if (req.body?.domain) {
      domainUrl = req.body.domain.startsWith("http") ? req.body.domain : `https://${req.body.domain}`;
    } else if (origin) {
      try {
        domainUrl = new URL(origin).origin;
      } catch (_) {}
    }
    const inviteUrl = `${domainUrl.replace(/\/$/, "")}/invite?token=${inviteToken}`;

    const mailResult = await sendInvitationEmail({ user, inviteUrl, inviter: req.user });

    return res.json({
      status: "success",
      message: mailResult.success
        ? "Invitation email resent successfully."
        : "Invitation link refreshed, but email delivery failed. You can share the invitation link manually.",
      data: user,
      inviteUrl,
      emailSent: mailResult.success,
      emailError: mailResult.error || (mailResult.success ? null : mailResult.reason),
    });
  } catch (error) {
    next(error);
  }
};

// Update an existing user while enforcing role-based restrictions
export const updateUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const payload = req.body ?? {};
    const validationErrors = validateUpdateUserPayload(payload);
    if (validationErrors.length > 0) {
      return res.status(400).json({ status: "error", message: "Invalid user payload", errors: validationErrors });
    }

    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });

    const updaterRole = req.user?.role || null;
    const isSelf = req.user?.userId === String(user._id);
    if (!isSelf && !canManageRole(updaterRole, user.role)) {
      return res.status(403).json({ status: "error", message: "Insufficient permissions to modify this user" });
    }
    if (payload.role !== undefined && !canManageRole(updaterRole, payload.role)) {
      return res.status(403).json({ status: "error", message: "Insufficient permissions to assign this role" });
    }
    if (isSelf && ((payload.role !== undefined && payload.role !== user.role) || payload.isActive === false)) {
      return res.status(403).json({ status: "error", message: "You cannot change your own role or deactivate your own account" });
    }

    if (payload.email && payload.email.toLowerCase().trim() !== user.email) {
      const emailExists = await UserModel.findOne({ email: payload.email.toLowerCase().trim() });
      if (emailExists) return res.status(409).json({ status: "error", message: "A user with this email already exists" });
    }

    const updates = {};
    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.email !== undefined) updates.email = payload.email.toLowerCase().trim();
    if (payload.phone !== undefined) updates.phone = payload.phone.trim();
    if (payload.role !== undefined) updates.role = payload.role;
    if (payload.isActive !== undefined) updates.isActive = Boolean(payload.isActive);

    const access = accessUpdatesFor(updaterRole, payload, user);
    if (access.error) return res.status(access.status).json({ status: "error", message: access.error });
    Object.assign(updates, access.updates);

    if (payload.password) {
      updates.passwordHash = await hashPassword(payload.password);
    }

    if (payload.role === "Employee" && payload.assets) {
      const assignedAssets = Array.isArray(payload.assets) ? payload.assets : [];
      if (assignedAssets.length > 2) {
        return res.status(400).json({ status: "error", message: "An employee may have at most 2 assets assigned" });
      }
      const found = await AssetModel.find({ did: { $in: assignedAssets } }).lean();
      if (found.length !== assignedAssets.length) {
        return res.status(400).json({ status: "error", message: "One or more assigned assets not found" });
      }
      updates.assets = assignedAssets;
    }

    // Role, status or password changes end every existing session of this user
    if ((updates.role !== undefined && updates.role !== user.role) || updates.isActive === false || updates.passwordHash) {
      updates.refreshTokens = [];
    }

    // Atomic $set so only the changed fields are validated; legacy values elsewhere on the document no longer block the update
    const updatedUser = Object.keys(updates).length > 0
      ? await UserModel.findByIdAndUpdate(userId, { $set: updates }, { new: true, runValidators: true })
      : user;
    if (!updatedUser) return res.status(404).json({ status: "error", message: "User not found" });

    // Inactive users are always removed from notification recipients and cannot be enabled
    if (!updatedUser.isActive) {
      await setUserEmailNotification(updatedUser, false);
    } else if (payload.receiveEmailNotifications !== undefined) {
      await setUserEmailNotification(updatedUser, Boolean(payload.receiveEmailNotifications));
    } else if (updates.email !== undefined || updates.name !== undefined) {
      await syncUserNotificationRecipient(updatedUser);
    }

    if (updates.passwordHash) {
      sendPasswordChangedEmail({
        toEmail: updatedUser.email,
        name: updatedUser.name,
        byAdmin: !isSelf,
        notifyWebmail: true,
      });
    }
    const recipientIds = await getNotificationRecipientUserIds();

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "updated",
        typeDid: "121",
        description: `${actorName} updated system user ${updatedUser.name} (${updatedUser.email}).`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for user update:", logErr);
    }

    res.json({ status: "success", data: { ...updatedUser.toJSON(), receiveEmailNotifications: recipientIds.has(String(updatedUser._id)) } });
  } catch (error) {
    next(error);
  }
};

// Delete a user and prevent unsafe admin or self-deletion cases
export const deleteUser = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const requesterId = req.user?.userId;
    const requesterRole = req.user?.role;

    const user = await UserModel.findById(userId).lean();
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });

    if (requesterId === String(user._id)) {
      return res.status(403).json({ status: "error", message: "You cannot delete your own account" });
    }

    if (!canManageRole(requesterRole, user.role)) {
      return res.status(403).json({ status: "error", message: "Insufficient permissions to delete this user" });
    }

    await UserModel.findByIdAndDelete(userId);
    await removeUserNotificationRecipient(user._id);

    try {
      const actorDid = req.user?.did || "staff";
      const actorName = req.user?.name || "System Admin";
      await LogModel.create({
        type: "deleted",
        typeDid: "666",
        description: `${actorName} deleted system user ${user.name} (${user.email}).`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.error("Failed to create log for user delete:", logErr);
    }

    res.json({ status: "success", message: "User deleted successfully" });
  } catch (error) {
    next(error);
  }
};

// Fetch current user's profile
export const getProfile = async (req, res, next) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ status: "error", message: "Unauthorized" });
    const user = await UserModel.findById(userId).lean();
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });
    res.json({ data: user });
  } catch (error) {
    next(error);
  }
};

const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;
const PROFILE_WEEK_STARTS = ["saturday", "sunday", "monday"];
const PROFILE_LANGUAGES = ["en", "bn"];
const PROFILE_TIME_FORMATS = ["12h", "24h"];
const APPEARANCE_RADII = ["0rem", "0.25rem", "0.5rem", "0.75rem", "1rem"];
const APPEARANCE_BACKGROUNDS = ["neutral", "tint", "warm", "cool"];

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i;
const COMPONENT_STYLE_KEYS = ["primary", "secondary", "outline", "cancel", "delete", "badge", "input", "chart"];

// Validates a 6-digit hex string or returns empty
const cleanHex = (val) => (HEX_COLOR_PATTERN.test(String(val || "").trim()) ? String(val).trim() : "");

// Clamps an optional opacity percentage to 0..100 or returns null
const clampOpacity = (val) => {
  if (val === "" || val === null || val === undefined) return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.min(100, Math.max(0, Math.round(num)));
};

// Sanitizes per-element appearance overrides (buttons, badges, inputs, and charts)
const sanitizeComponentStyles = (raw = {}) => {
  if (!raw || typeof raw !== "object") return {};
  const result = {};
  for (const key of COMPONENT_STYLE_KEYS) {
    const entry = raw[key];
    if (!entry || typeof entry !== "object") continue;
    if (key === "chart") {
      const cleaned = {
        ...(cleanHex(entry.chart1) ? { chart1: cleanHex(entry.chart1) } : {}),
        ...(cleanHex(entry.chart2) ? { chart2: cleanHex(entry.chart2) } : {}),
        ...(cleanHex(entry.chart3) ? { chart3: cleanHex(entry.chart3) } : {}),
      };
      if (Object.keys(cleaned).length > 0) result[key] = cleaned;
      continue;
    }
    const bgOpacity = clampOpacity(entry.bgOpacity);
    const borderOpacity = clampOpacity(entry.borderOpacity);
    const cleaned = {
      ...(cleanHex(entry.bgColor) ? { bgColor: cleanHex(entry.bgColor) } : {}),
      ...(bgOpacity !== null ? { bgOpacity } : {}),
      ...(cleanHex(entry.textColor) ? { textColor: cleanHex(entry.textColor) } : {}),
      ...(cleanHex(entry.borderColor) ? { borderColor: cleanHex(entry.borderColor) } : {}),
      ...(borderOpacity !== null ? { borderOpacity } : {}),
      ...(key === "input" && cleanHex(entry.focusColor) ? { focusColor: cleanHex(entry.focusColor) } : {}),
    };
    if (Object.keys(cleaned).length > 0) result[key] = cleaned;
  }
  return result;
};

// Validates and keeps saved custom colour swatches with name and 6-digit hex
const sanitizeSwatches = (list) => {
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && HEX_COLOR_PATTERN.test(String(item.hex || "")))
    .slice(0, 24)
    .map((item) => ({
      name: String(item.name || item.hex).trim().slice(0, 40) || String(item.hex),
      hex: String(item.hex).trim(),
    }));
};

// Keeps only valid hex colours, allowed corner radii, background presets, card surface/border overrides, and component style overrides
const sanitizeAppearance = (value = {}) => ({
  primaryColor: cleanHex(value.primaryColor),
  secondaryColor: cleanHex(value.secondaryColor),
  radius: APPEARANCE_RADII.includes(value.radius) ? value.radius : "",
  background: APPEARANCE_BACKGROUNDS.includes(value.background) ? value.background : cleanHex(value.background),
  cardColor: cleanHex(value.cardColor),
  cardBorderColor: cleanHex(value.cardBorderColor),
  customBrandColors: sanitizeSwatches(value.customBrandColors),
  customBackgroundColors: sanitizeSwatches(value.customBackgroundColors),
  componentStyles: sanitizeComponentStyles(value.componentStyles),
});

// Accepts a single "avatar" image up to 10MB, kept in memory for resizing
export const avatarUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(png|jpe?g|gif|webp)$/i.test(file.mimetype)),
}).single("avatar");

// Saves the current user's avatar as a 256px square webp and stores its URL on the profile
export const uploadProfileAvatar = async (req, res, next) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ status: "error", message: "Unauthorized" });
    if (!req.file) return res.status(400).json({ status: "error", message: "Upload a PNG, JPEG, GIF or WebP image." });

    const destinationDir = path.join(process.cwd(), "uploads", "avatars");
    fs.mkdirSync(destinationDir, { recursive: true });
    const filename = `${userId}-${Date.now()}.webp`;
    await sharp(req.file.buffer)
      .rotate()
      .resize(256, 256, { fit: "cover" })
      .webp({ quality: 88 })
      .toFile(path.join(destinationDir, filename));

    const avatarUrl = `/uploads/avatars/${filename}`;
    const user = await UserModel.findByIdAndUpdate(userId, { avatar: avatarUrl }, { new: true });
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });

    res.json({ status: "success", data: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

// Update current user's profile
export const updateProfile = async (req, res, next) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ status: "error", message: "Unauthorized" });

    const payload = req.body ?? {};
    const user = await UserModel.findById(userId);
    if (!user) return res.status(404).json({ status: "error", message: "User not found" });

    if (payload.firstName !== undefined) user.firstName = payload.firstName.trim();
    if (payload.lastName !== undefined) user.lastName = payload.lastName.trim();
    if (payload.firstName || payload.lastName) {
      user.name = `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    
    if (payload.phone !== undefined) user.phone = String(payload.phone).trim();
    if (payload.address !== undefined) user.address = String(payload.address).trim();
    if (payload.avatar !== undefined) user.avatar = String(payload.avatar).trim();
    if (payload.preferredName !== undefined) user.preferredName = String(payload.preferredName).trim();
    if (payload.website !== undefined) user.website = String(payload.website).trim();

    if (payload.username !== undefined) {
      const username = String(payload.username).trim().toLowerCase();
      if (username && !USERNAME_PATTERN.test(username)) {
        return res.status(400).json({ status: "error", message: "Username can use 3-30 letters, numbers, dots, dashes or underscores." });
      }
      if (username) {
        const taken = await UserModel.exists({ username, _id: { $ne: user._id } });
        if (taken) return res.status(409).json({ status: "error", message: "That username is already taken." });
      }
      user.username = username || undefined;
    }

    if (payload.preferences && typeof payload.preferences === "object") {
      const prefs = payload.preferences;
      const current = user.preferences?.toObject?.() || user.preferences || {};
      user.preferences = {
        ...current,
        ...(prefs.timezone !== undefined ? { timezone: String(prefs.timezone).trim() || "Asia/Dhaka" } : {}),
        ...(PROFILE_WEEK_STARTS.includes(prefs.weekStart) ? { weekStart: prefs.weekStart } : {}),
        ...(PROFILE_LANGUAGES.includes(prefs.language) ? { language: prefs.language } : {}),
        ...(PROFILE_TIME_FORMATS.includes(prefs.timeFormat) ? { timeFormat: prefs.timeFormat } : {}),
        ...(prefs.appearance && typeof prefs.appearance === "object" ? { appearance: sanitizeAppearance(prefs.appearance) } : {}),
      };
    }

    await user.save();

    res.json({ status: "success", data: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset a system user's password (Owner or Admin action)
 */
export const resetUserPassword = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const payload = req.body ?? {};

    const validationErrors = validateResetPasswordPayload(payload);
    if (validationErrors.length > 0) {
      return res.status(400).json({
        status: "error",
        message: validationErrors.join(", "),
        errors: validationErrors,
      });
    }

    const user = await UserModel.findById(userId);
    if (!user) {
      return res.status(404).json({ status: "error", message: "User not found." });
    }

    const requesterRole = req.user?.role || "";
    if (req.user?.userId !== String(user._id) && !canManageRole(requesterRole, user.role)) {
      return res.status(403).json({
        status: "error",
        message: "Insufficient permissions to reset this user's password.",
      });
    }

    const passwordHash = await hashPassword(payload.password.trim());
    user.passwordHash = passwordHash;
    user.isActive = true;
    user.inviteToken = null;
    user.inviteTokenExpiresAt = null;
    user.refreshTokens = [];
    await user.save();

    // Let the staff member know their password was reset and place a short notice in Webmail Inbox (fire-and-forget)
    sendPasswordChangedEmail({ toEmail: user.email, name: user.name, byAdmin: true, notifyWebmail: true });

    // Log the password reset activity
    try {
      const actorName = req.user?.name || req.user?.email || "Admin";
      const actorDid = req.user?.did || req.user?.userId || "system";
      await LogModel.create({
        type: "user",
        typeDid: user.did || user.id || "user",
        description: `${actorName} reset the password for system user ${user.name} (${user.email}).`,
        readStatus: false,
        active: true,
        createdBy: actorDid,
        updatedBy: actorDid,
      });
    } catch (logErr) {
      console.warn("Failed to create log for password reset:", logErr);
    }

    return res.json({
      status: "success",
      message: `Password for ${user.name} has been reset successfully.`,
      data: {
        id: user.id || user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    next(error);
  }
};
