import { Router } from 'express';
import { trackAddToCart, trackViewContent, trackAddPaymentInfo, trackPageViewEvent } from '../controllers/PixelEventsController.js';

const pixelEventsRouter = Router();

// POST /store/v1/events/page-view : Server-side Meta CAPI PageView event
pixelEventsRouter.post('/page-view', trackPageViewEvent);

// POST /api/v1/events/add-to-cart : Server-side Meta CAPI + TikTok AddToCart event using product.did
pixelEventsRouter.post('/add-to-cart', trackAddToCart);

// POST /api/v1/events/view-content : Server-side Meta CAPI ViewContent event using product.did
pixelEventsRouter.post('/view-content', trackViewContent);

// POST /store/v1/events/add-payment-info : Server-side Meta CAPI AddPaymentInfo event for the checkout cart
pixelEventsRouter.post('/add-payment-info', trackAddPaymentInfo);

export default pixelEventsRouter;
