import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { authenticateToken, authorizeRoles, ADMINS, MANAGERS } from "../../common/middlewares/auth.middleware.js";
import {
  connectSession,
  disconnectSession,
  getChatMessages,
  getStatus,
  listChats,
  searchContacts,
  sendImage,
  sendMessage,
  updateChatTags,
} from "../controllers/WhatsAppController.js";

const router = Router();

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);

const inboxImageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_IMAGE_MIMES.has(String(file.mimetype || "").toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WEBP, or GIF images are allowed."));
    }
  },
});

const connectLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  message: { status: "error", message: "Too many connection attempts. Please wait a minute." },
});

const sendLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false },
  message: { status: "error", message: "Message rate limit reached. Slow down to avoid WhatsApp ban." },
});

router.use(authenticateToken);

router.get("/status", authorizeRoles(MANAGERS), getStatus);
router.post("/connect", authorizeRoles(ADMINS), connectLimiter, connectSession);
router.post("/disconnect", authorizeRoles(ADMINS), disconnectSession);

router.get("/chats", authorizeRoles(MANAGERS), listChats);
router.get("/contacts", authorizeRoles(MANAGERS), searchContacts);
router.get("/chats/:jid/messages", authorizeRoles(MANAGERS), getChatMessages);
router.patch("/chats/:jid/tags", authorizeRoles(MANAGERS), updateChatTags);
router.post("/send", authorizeRoles(MANAGERS), sendLimiter, sendMessage);
router.post("/send-image", authorizeRoles(MANAGERS), sendLimiter, inboxImageUpload.single("image"), sendImage);

export default router;
