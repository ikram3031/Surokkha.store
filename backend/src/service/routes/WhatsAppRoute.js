import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { authenticateToken, authorizeRoles, ADMINS, MANAGERS } from "../../common/middlewares/auth.middleware.js";
import {
  checkWhatsAppNumbersHandler,
  connectSession,
  createAccountHandler,
  createCampaignHandler,
  deleteAccountHandler,
  deleteCampaignHandler,
  disconnectSession,
  getCampaignDetailHandler,
  getChatMessages,
  getChatOrders,
  getStatus,
  listAccountsHandler,
  listCampaignsHandler,
  listChats,
  listMarketingRecipients,
  pauseCampaignHandler,
  renameAccountHandler,
  retryCampaignFailedHandler,
  searchContacts,
  sendDocument,
  sendImage,
  sendMessage,
  startCampaignHandler,
  updateCampaignHandler,
  updateChatTags,
} from "../controllers/WhatsAppController.js";

const router = Router();

const ALLOWED_IMAGE_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]);
const ALLOWED_DOCUMENT_MIMES = new Set(["application/pdf", ...ALLOWED_IMAGE_MIMES]);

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

const inboxDocumentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_DOCUMENT_MIMES.has(String(file.mimetype || "").toLowerCase())) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF or image files are allowed."));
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

router.get("/accounts", authorizeRoles(MANAGERS), listAccountsHandler);
router.post("/accounts", authorizeRoles(ADMINS), createAccountHandler);
router.patch("/accounts/:accountId", authorizeRoles(ADMINS), renameAccountHandler);
router.delete("/accounts/:accountId", authorizeRoles(ADMINS), deleteAccountHandler);

router.get("/status", authorizeRoles(MANAGERS), getStatus);
router.post("/connect", authorizeRoles(ADMINS), connectLimiter, connectSession);
router.post("/disconnect", authorizeRoles(ADMINS), disconnectSession);

router.get("/chats", authorizeRoles(MANAGERS), listChats);
router.get("/contacts", authorizeRoles(MANAGERS), searchContacts);
router.get("/marketing-recipients", authorizeRoles(MANAGERS), listMarketingRecipients);
router.get("/campaigns", authorizeRoles(MANAGERS), listCampaignsHandler);
router.post("/campaigns", authorizeRoles(MANAGERS), createCampaignHandler);
router.get("/campaigns/:id", authorizeRoles(MANAGERS), getCampaignDetailHandler);
router.patch("/campaigns/:id", authorizeRoles(MANAGERS), updateCampaignHandler);
router.post("/campaigns/:id/start", authorizeRoles(MANAGERS), startCampaignHandler);
router.post("/campaigns/:id/pause", authorizeRoles(MANAGERS), pauseCampaignHandler);
router.post("/campaigns/:id/retry-failed", authorizeRoles(MANAGERS), retryCampaignFailedHandler);
router.delete("/campaigns/:id", authorizeRoles(MANAGERS), deleteCampaignHandler);
router.post("/check-numbers", authorizeRoles(MANAGERS), checkWhatsAppNumbersHandler);
router.get("/chats/:jid/messages", authorizeRoles(MANAGERS), getChatMessages);
router.get("/chats/:jid/orders", authorizeRoles(MANAGERS), getChatOrders);
router.patch("/chats/:jid/tags", authorizeRoles(MANAGERS), updateChatTags);
router.post("/send", authorizeRoles(MANAGERS), sendLimiter, sendMessage);
router.post("/send-image", authorizeRoles(MANAGERS), sendLimiter, inboxImageUpload.single("image"), sendImage);
router.post("/send-document", authorizeRoles(MANAGERS), sendLimiter, inboxDocumentUpload.single("document"), sendDocument);

export default router;
