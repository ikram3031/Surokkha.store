import { Router } from "express";
import { saveCheckoutLead, checkCheckoutLeadSpam } from "../../storefront/controllers/CheckoutLeadController.js";

const checkoutLeadRouter = Router();

// Checks whether a customer phone number is on the spam blocklist
checkoutLeadRouter.post("/check-spam", checkCheckoutLeadSpam);

// Saves checkout or special-offer lead details and dispatches Meta CAPI event
checkoutLeadRouter.post("/", saveCheckoutLead);

export default checkoutLeadRouter;
