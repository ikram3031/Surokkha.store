import { fbqTrack, trackPurchase, trackProductEvents, syncMetaUserProperties, getStoredUserData, trackableValue, generateEventId, sendCapiEvent, setLastInitiateCheckoutData, saveCheckoutLead, getCheckoutSessionId } from '../utils/analytics';
import { firstTime, noteAction } from './botGuard';


// Counts a cart click for the bot signals; the Shop's own AddToCart pixel code still sends the event
export const noteCartAction = () => noteAction('cart');

// Counts a checkout step for the bot signals
export const noteCheckoutAction = () => noteAction('checkout');

// Sends Purchase, or Lead for a lead-first order, once per order number.
// order = { orderNumber, items: { key: qty }, totals: { subtotal, grandTotal, deliveryFee }, customer: { name, mobile, email, district, address } }
export const trackOrderPlaced = (order, products = {}, asLead = false) => {
  if (!order?.orderNumber) return;
  if (!asLead) {
    trackPurchase(order, products);
    return;
  }
  if (!firstTime(`lead:${order.orderNumber}`)) return;
  try {
    const stored = getStoredUserData();
    syncMetaUserProperties({
      ...stored,
      phone: order.customer?.mobile || stored.phone,
      email: order.customer?.email || stored.email,
      name: order.customer?.name || stored.name,
      district: order.customer?.district || stored.district,
    });
  } catch (_) { /* advanced matching is optional */ }
  const lines = Object.entries(order.items || {}).filter(([, q]) => q > 0).map(([key, qty]) => {
    const p = products[key.split(':::')[0]] || {};
    return { id: p.did || key, slug: p.slug || key, name: p.name || key, price: Number(p.price) || 0, qty };
  });
  fbqTrack('Lead', {
    content_ids: lines.map((l) => l.id),
    contents: lines.map((l) => ({ id: l.id, quantity: l.qty, item_price: l.price })),
    content_type: 'product',
    num_items: lines.reduce((s, l) => s + l.qty, 0),
    value: trackableValue(order.totals),
    currency: 'BDT',
  }, order.orderNumber);
  trackProductEvents(lines.map((l) => ({ eventType: 'purchase', productKey: l.slug, productName: l.name, quantity: l.qty, value: l.price * l.qty })));
};

// Cart shape the server CAPI events read off the saved checkout lead
const cartCustomData = (lines, total) => ({
  content_ids: lines.map((l) => l.id),
  contents: lines.map((l) => ({ id: l.id, quantity: l.qty, item_price: l.price })),
  content_type: 'product',
  value: total,
  currency: 'BDT',
  num_items: lines.reduce((s, l) => s + l.qty, 0),
});

// Sends ViewContent to the pixel and the Conversions API under one event id, so Meta counts the pair once
export const trackViewContent = (line) => {
  if (!firstTime(`vc:${line.id}`)) return;
  const eventId = generateEventId(`vc_${line.id}`);
  syncMetaUserProperties();
  fbqTrack('ViewContent', {
    content_ids: [line.id],
    contents: [{ id: line.id, quantity: 1, item_price: line.price }],
    content_name: line.name,
    content_type: 'product',
    value: line.price,
    currency: 'BDT',
  }, eventId);
  sendCapiEvent('view-content', { productDid: line.id, productName: line.name, price: line.price, eventId });
};

// Sends AddToCart once per product per page session, counting every click for the bot signals.
// Pixel and Conversions API share one event id so Meta de-duplicates the pair.
export const trackAddToCart = (line) => {
  noteAction('cart');
  trackProductEvents([{ eventType: 'add_to_cart', productKey: line.slug || line.id, productName: line.name, quantity: line.qty || 1, value: line.price * (line.qty || 1) }]);
  if (!firstTime(`atc:${line.id}`)) return;
  const eventId = generateEventId(`atc_${line.id}`);
  syncMetaUserProperties();
  fbqTrack('AddToCart', {
    value: line.price * (line.qty || 1),
    currency: 'BDT',
    content_ids: [line.id],
    contents: [{ id: line.id, quantity: line.qty || 1, item_price: line.price }],
    content_name: line.name,
    content_type: 'product',
    num_items: line.qty || 1,
  }, eventId);
  sendCapiEvent('add-to-cart', { productDid: line.id, productName: line.name, price: line.price, quantity: line.qty || 1, eventId });
};

// Sends InitiateCheckout once per checkout session with the ic_<sessionId> event id the server dedupes on.
// The lead POST is what makes the server send its half of the pair; it saves no row until a name or phone is typed.
// `total` is the product money only: the delivery charge is the courier's money, not a sale.
export const trackInitiateCheckout = (lines, total) => {
  noteAction('checkout');
  trackProductEvents(lines.map((l) => ({ eventType: 'checkout', productKey: l.slug || l.id, productName: l.name, quantity: l.qty, value: l.price * l.qty })));
  if (!firstTime('ic')) return;
  const customData = cartCustomData(lines, total);
  setLastInitiateCheckoutData(customData);
  syncMetaUserProperties();
  fbqTrack('InitiateCheckout', customData, `ic_${getCheckoutSessionId()}`);
  saveCheckoutLead({
    initiateCheckout: true,
    cartTotal: total,
    items: lines.map((l) => ({ slug: l.slug || l.id, name: l.name, quantity: l.qty, unitPrice: l.price })),
  });
};

// Sends AddPaymentInfo + ClickedPurchase once per checkout session, when the customer actually
// presses the order button. Both halves (pixel + Conversions API) share one event id.
export const trackClickedPurchase = (lines, total, customer = {}) => {
  noteAction('checkout');
  if (!firstTime('cp')) return;
  const customData = cartCustomData(lines, total);
  setLastInitiateCheckoutData(customData);
  const sid = getCheckoutSessionId();
  syncMetaUserProperties({ phone: customer.phone, email: customer.email, name: customer.name, district: customer.district });
  fbqTrack('AddPaymentInfo', { ...customData, payment_type: 'Cash on Delivery' }, `api_${sid}`);
  sendCapiEvent('add-payment-info', { customData, paymentType: 'Cash on Delivery', eventId: `api_${sid}`, user: { name: customer.name, email: customer.email, phone: customer.phone, district: customer.district } });
  try { window.fbq?.('trackCustom', 'ClickedPurchase', customData, { eventID: `cp_${sid}` }); } catch (_) {}
  saveCheckoutLead({
    clickedPurchase: true,
    cartTotal: total,
    fullName: customer.name || '',
    phone: customer.phone || '',
    email: customer.email || '',
    address: customer.address || '',
    district: customer.district || '',
    thana: customer.thana || '',
    items: lines.map((l) => ({ slug: l.slug || l.id, name: l.name, quantity: l.qty, unitPrice: l.price })),
  });
};
