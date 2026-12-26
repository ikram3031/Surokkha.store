import { Router } from "express";
import { authenticateToken, authorizeRoles, ADMINS } from "../../common/middlewares/auth.middleware.js";
import {
  getVapidKey,
  getPushSettings,
  updatePushSettings,
  regeneratePushSettings,
  subscribePush,
  unsubscribePush,
  sendTestPush,
} from "../controllers/PushController.js";

const pushRouter = Router();

pushRouter.use(authenticateToken);
pushRouter.get("/vapid-public-key", getVapidKey);
pushRouter.get("/settings", authorizeRoles(ADMINS), getPushSettings);
pushRouter.put("/settings", authorizeRoles(ADMINS), updatePushSettings);
pushRouter.post("/settings/regenerate", authorizeRoles(ADMINS), regeneratePushSettings);
pushRouter.post("/subscribe", subscribePush);
pushRouter.post("/unsubscribe", unsubscribePush);
pushRouter.post("/test", sendTestPush);

export default pushRouter;
