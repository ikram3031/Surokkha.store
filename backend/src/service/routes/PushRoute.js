import { Router } from "express";
import { authenticateToken } from "../../common/middlewares/auth.middleware.js";
import {
  getVapidKey,
  subscribePush,
  unsubscribePush,
  sendTestPush,
} from "../controllers/PushController.js";

const pushRouter = Router();

pushRouter.use(authenticateToken);
pushRouter.get("/vapid-public-key", getVapidKey);
pushRouter.post("/subscribe", subscribePush);
pushRouter.post("/unsubscribe", unsubscribePush);
pushRouter.post("/test", sendTestPush);

export default pushRouter;
