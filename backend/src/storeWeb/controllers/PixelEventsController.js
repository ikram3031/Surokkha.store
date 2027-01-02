import { sendServerAddToCartEvent, sendServerViewContentEvent, sendServerAddPaymentInfoEvent, sendServerPageViewEvent, extractClientIp } from '../../common/services/facebookCapi.service.js';
import { sendTikTokServerAddToCartEvent } from '../../common/services/tiktokEventsApi.service.js';
import { isIpExcluded } from '../../common/services/capiSettings.service.js';
import { seenRecently } from '../../common/utils/recentEvents.js';

// Preserves Express request getters (headers, ip, socket, originalUrl) while attaching enriched body and cookies
const buildEnrichedReq = (req, { fbp, fbc, resolvedFbLoginId }) => {
  const cookies = {
    ...(req.cookies || {}),
    ...(fbp ? { _fbp: fbp } : {}),
    ...(fbc ? { _fbc: fbc } : {}),
    ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}),
  };
  return {
    headers: req.headers,
    socket: req.socket,
    ip: req.ip,
    originalUrl: req.originalUrl,
    baseUrl: req.baseUrl,
    query: req.query,
    siteKey: req.siteKey,
    metaSite: req.metaSite,
    site: req.site,
    clientDomain: req.clientDomain,
    cookies,
    body: { ...(req.body || {}), ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}) },
  };
};

// Dispatches server-side AddToCart CAPI event for Meta and TikTok using product.did as content ID
export const trackAddToCart = async (req, res) => {
  try {
    if (await isIpExcluded(extractClientIp(req))) {
      return res.json({ status: 'success', skipped: true });
    }
    const {
      productDid,
      productId,
      sku,
      productName,
      price,
      quantity = 1,
      currency = 'BDT',
      category,
      fbp,
      fbc,
      fb_login_id,
      fbLoginId,
      eventId,
      eventSourceUrl,
      user = {},
    } = req.body || {};

    const contentId = productDid || productId || sku || '';

    if (!contentId) {
      return res.status(400).json({
        status: 'error',
        message: 'productDid, productId, or sku is required to track this event.',
      });
    }

    // The same event id arriving twice (retry / doubled request) is acknowledged but not sent again
    if (eventId && seenRecently(`atc:${eventId}`)) {
      return res.json({ status: 'success', message: 'AddToCart event already dispatched.' });
    }

    const resolvedFbLoginId = fb_login_id || fbLoginId || user?.fb_login_id || user?.fbLoginId || '';
    const enrichedReq = buildEnrichedReq(req, { fbp, fbc, resolvedFbLoginId });

    const enrichedUser = {
      ...user,
      ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}),
    };

    const product = {
      did: contentId,
      name: productName || '',
      offerPrice: Number(price || 0),
      price: Number(price || 0),
      category: category || '',
    };

    sendServerAddToCartEvent({
      product,
      quantity,
      currency,
      req: enrichedReq,
      eventId,
      eventSourceUrl,
      user: enrichedUser,
    });

    sendTikTokServerAddToCartEvent({
      product,
      quantity,
      currency,
      req: enrichedReq,
      eventId,
      eventSourceUrl,
      user: enrichedUser,
    });

    return res.json({ status: 'success', message: 'AddToCart event dispatched.' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: 'Failed to dispatch AddToCart event.' });
  }
};

// Dispatches server-side ViewContent CAPI event for Meta using product.did as content ID
export const trackViewContent = async (req, res) => {
  try {
    if (await isIpExcluded(extractClientIp(req))) {
      return res.json({ status: 'success', skipped: true });
    }
    const {
      productDid,
      productId,
      sku,
      productName,
      price,
      category,
      fbp,
      fbc,
      fb_login_id,
      fbLoginId,
      eventId,
      eventSourceUrl,
      user = {},
    } = req.body || {};

    const contentId = productDid || productId || sku || '';

    if (!contentId) {
      return res.status(400).json({
        status: 'error',
        message: 'productDid, productId, or sku is required to track this event.',
      });
    }

    const resolvedFbLoginId = fb_login_id || fbLoginId || user?.fb_login_id || user?.fbLoginId || '';
    const enrichedReq = buildEnrichedReq(req, { fbp, fbc, resolvedFbLoginId });

    const enrichedUser = {
      ...user,
      ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}),
    };

    const product = {
      did: contentId,
      name: productName || '',
      offerPrice: Number(price || 0),
      price: Number(price || 0),
      category: category || '',
    };

    sendServerViewContentEvent({
      product,
      req: enrichedReq,
      eventId,
      eventSourceUrl,
      user: enrichedUser,
    });

    return res.json({ status: 'success', message: 'ViewContent event dispatched.' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: 'Failed to dispatch ViewContent event.' });
  }
};

// Dispatches the server-side AddPaymentInfo CAPI event: the customer pressed the order button
// with a payment method chosen. The browser pixel sends the same eventId, so Meta counts the pair once.
export const trackAddPaymentInfo = async (req, res) => {
  try {
    if (await isIpExcluded(extractClientIp(req))) {
      return res.json({ status: 'success', skipped: true });
    }
    const { customData, paymentType = 'Cash on Delivery', fbp, fbc, fb_login_id, fbLoginId, eventId, eventSourceUrl, user = {} } = req.body || {};
    if (!customData || typeof customData !== 'object') {
      return res.status(400).json({ status: 'error', message: 'customData is required to track this event.' });
    }

    // The same event id arriving twice (retry / doubled request) is acknowledged but not sent again
    if (eventId && seenRecently(`api:${eventId}`)) {
      return res.json({ status: 'success', message: 'AddPaymentInfo event already dispatched.' });
    }

    const resolvedFbLoginId = fb_login_id || fbLoginId || user?.fb_login_id || user?.fbLoginId || '';
    const enrichedReq = buildEnrichedReq(req, { fbp, fbc, resolvedFbLoginId });

    sendServerAddPaymentInfoEvent({
      customData: { ...customData, payment_type: paymentType },
      req: enrichedReq,
      eventId,
      eventSourceUrl,
      user: { ...user, ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}) },
    });

    return res.json({ status: 'success', message: 'AddPaymentInfo event dispatched.' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: 'Failed to dispatch AddPaymentInfo event.' });
  }
};

// Dispatches server-side PageView CAPI event for Meta with matching browser eventId
export const trackPageViewEvent = async (req, res) => {
  try {
    if (await isIpExcluded(extractClientIp(req))) {
      return res.json({ status: 'success', skipped: true });
    }
    const { fbp, fbc, fb_login_id, fbLoginId, eventId, eventSourceUrl, user = {} } = req.body || {};

    if (eventId && seenRecently(`pv:${eventId}`)) {
      return res.json({ status: 'success', message: 'PageView event already dispatched.' });
    }

    const resolvedFbLoginId = fb_login_id || fbLoginId || user?.fb_login_id || user?.fbLoginId || '';
    const enrichedReq = buildEnrichedReq(req, { fbp, fbc, resolvedFbLoginId });

    sendServerPageViewEvent({
      customData: {},
      req: enrichedReq,
      eventId,
      eventSourceUrl,
      user: { ...user, ...(resolvedFbLoginId ? { fb_login_id: resolvedFbLoginId } : {}) },
    });

    return res.json({ status: 'success', message: 'PageView event dispatched.' });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: 'Failed to dispatch PageView event.' });
  }
};
