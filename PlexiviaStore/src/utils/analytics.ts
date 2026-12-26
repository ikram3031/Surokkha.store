import { API_BASE_URL, getTenantHeaders } from '../services/api';
import { getBrowserTenantDomain, getFallbackSiteConfig, isLiveHost } from '../config/tenants';
import { CartItem, PageView, Product } from '../types';

const isBrowser = typeof window !== 'undefined';
const FBC_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const VIEW_REPEAT_WINDOW_MS = 30 * 60 * 1000;
const EVENT_DEDUPE_WINDOW_MS = 2000;
const recentEventTimestamps = new Map<string, number>();
let hasTrackedLandingPage = false;

// Returns true if the same analytics event key was fired within the dedupe window
const isDuplicateEvent = (key: string): boolean => {
  const now = Date.now();
  const lastFired = recentEventTimestamps.get(key);
  if (lastFired !== undefined && now - lastFired < EVENT_DEDUPE_WINDOW_MS) {
    return true;
  }
  recentEventTimestamps.set(key, now);
  return false;
};

// Resolves the active storefront slug from runtime site config or tenant fallback
const getActiveSiteSlug = (): string => {
  if (isBrowser && window.__SITE_CONFIG__?.slug) {
    return window.__SITE_CONFIG__.slug;
  }
  return getFallbackSiteConfig(getBrowserTenantDomain()).slug;
};

// Returns true only on live non-localhost domains so local dev never fires pixel or analytics
const isLiveDomain = (): boolean => {
  if (!isBrowser) return false;
  return isLiveHost(window.location.hostname);
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

// Reads a browser cookie by name
const getCookie = (name: string): string | null => {
  if (!isBrowser || !document.cookie) return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
};

// Reads a value from localStorage safely
const safeStorageGet = (key: string): string | null => {
  try {
    return isBrowser && window.localStorage ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
};

// Writes a value to localStorage safely
const safeStorageSet = (key: string, value: string): void => {
  try {
    if (isBrowser && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch {
    return;
  }
};

// Validates that an fbc click timestamp is within Meta's 90-day window
const isFreshFbc = (fbc: string | null): boolean => {
  const clickedAt = Number(String(fbc || '').split('.')[2]);
  return Number.isFinite(clickedAt) && Date.now() - clickedAt < FBC_MAX_AGE_MS;
};

// Resolves or generates the Meta _fbc click identifier
export const getFbc = (): string | null => {
  const fbclid =
    isBrowser && window.location.search
      ? new URLSearchParams(window.location.search).get('fbclid')
      : '';
  const fbcCookie = getCookie('_fbc');

  if (fbclid) {
    if (fbcCookie && fbcCookie.endsWith(`.${fbclid}`)) return fbcCookie;
    const generatedFbc = `fb.1.${Date.now()}.${fbclid}`;
    safeStorageSet('_px_fbc', generatedFbc);
    try {
      document.cookie = `_fbc=${encodeURIComponent(generatedFbc)}; path=/; max-age=7776000; SameSite=Lax`;
    } catch {
      return generatedFbc;
    }
    return generatedFbc;
  }

  if (fbcCookie && isFreshFbc(fbcCookie)) return fbcCookie;
  const storedFbc = safeStorageGet('_px_fbc');
  if (storedFbc && isFreshFbc(storedFbc)) return storedFbc;
  return null;
};

// Resolves or generates a persistent Meta _fbp browser identifier
export const getFbp = (): string => {
  const cookieFbp = getCookie('_fbp');
  if (cookieFbp) return cookieFbp;
  let localFbp = safeStorageGet('_px_fbp');
  if (!localFbp) {
    localFbp = `fb.1.${Date.now()}.${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    safeStorageSet('_px_fbp', localFbp);
  }
  return localFbp;
};

// Resolves or generates a persistent anonymous visitor/external ID
export const getExternalId = (): string => {
  let extId = safeStorageGet('_px_ext_id');
  if (!extId) {
    extId = `px_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
    safeStorageSet('_px_ext_id', extId);
  }
  return extId;
};

// Generates a unique deduplication event ID shared between Pixel and CAPI
const createEventId = (prefix: string): string => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
};

// Returns or creates a persistent checkout session ID shared by InitiateCheckout, CheckoutLead, and Order
export const getCheckoutSessionId = (): string => {
  let sid = safeStorageGet('_px_checkout_sid');
  if (!sid) {
    sid = `co_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    safeStorageSet('_px_checkout_sid', sid);
  }
  return sid;
};

// Clears the active checkout session ID after an order is submitted
export const resetCheckoutSession = (): void => {
  safeStorageSet('_px_checkout_sid', '');
};

// Posts abandoned checkout or checkout funnel milestones to the backend checkout-leads endpoint
export const saveCheckoutLead = (data: {
  fullName?: string;
  phone?: string;
  email?: string;
  address?: string;
  district?: string;
  thana?: string;
  cartTotal?: number;
  items?: Array<{ slug?: string; name: string; quantity: number; unitPrice: number }>;
  initiateCheckout?: boolean;
  clickedPurchase?: boolean;
}): void => {
  if (!isLiveDomain()) return;
  try {
    fetch(`${API_BASE_URL}/api/v1/checkout-leads`, {
      method: 'POST',
      headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        site: getActiveSiteSlug(),
        sessionId: getCheckoutSessionId(),
        fbp: getFbp(),
        fbc: getFbc(),
        externalId: getExternalId(),
        eventSourceUrl: window.location.href,
        ...data,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    return;
  }
};

// Resolves traffic source from UTM parameters, fbclid, or document referrer
const resolveTrafficSource = (): string => {
  if (!isBrowser) return 'direct';
  try {
    const utm = new URLSearchParams(window.location.search).get('utm_source');
    if (utm) return utm.toLowerCase().slice(0, 60);
    if (window.location.search.includes('fbclid=')) return 'facebook';
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (host && host !== window.location.hostname.replace(/^www\./, '')) return host;
    }
  } catch {
    return 'direct';
  }
  return 'direct';
};

// Returns true when browser Meta Pixel is enabled for the active site
const isBrowserPixelEnabled = (): boolean => {
  const pixel = window.__SITE_CONFIG__?.pixel;
  if (!pixel) return true;
  return Boolean(pixel.enabled) && pixel.enableBrowserPixel !== false;
};

// Returns true when server Meta CAPI is enabled for the active site
const isCapiEnabled = (): boolean => {
  const pixel = window.__SITE_CONFIG__?.pixel;
  if (!pixel) return true;
  return Boolean(pixel.enabled) && pixel.enableCapi !== false;
};

// Fires a browser Meta Pixel event with optional deduplication eventID
const fbqTrack = (
  eventName: string,
  params: Record<string, unknown> = {},
  eventId?: string
): void => {
  if (!isLiveDomain() || !isBrowserPixelEnabled() || typeof window.fbq !== 'function') return;
  try {
    if (eventId) {
      window.fbq('track', eventName, params, { eventID: eventId });
    } else {
      window.fbq('track', eventName, params);
    }
  } catch {
    return;
  }
};

// Posts product funnel events to the backend Dashboard Analytics endpoint
export const trackProductEvents = (
  events: Array<{
    eventType: 'view' | 'add_to_cart' | 'checkout' | 'purchase';
    productKey: string;
    productName: string;
    quantity?: number;
    value?: number;
  }>
): void => {
  if (!isLiveDomain() || !events.length) return;
  try {
    const visitorId = getExternalId();
    const source = resolveTrafficSource();
    const referrer = document.referrer || '';
    const pageUrl = window.location.href;

    fetch(`${API_BASE_URL}/api/v1/product-events`, {
      method: 'POST',
      headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        site: getActiveSiteSlug(),
        events: events.map((e) => ({ site: getActiveSiteSlug(), visitorId, source, referrer, pageUrl, ...e })),
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    return;
  }
};

// Posts a server-side Meta CAPI event through the backend proxy with matching eventId
const sendCapiEvent = (
  path: 'view-content' | 'add-to-cart' | 'add-payment-info',
  payload: Record<string, unknown>
): void => {
  if (!isLiveDomain() || !isCapiEnabled()) return;
  try {
    fetch(`${API_BASE_URL}/api/v1/events/${path}`, {
      method: 'POST',
      headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        site: getActiveSiteSlug(),
        domain: getBrowserTenantDomain(),
        fbp: getFbp(),
        fbc: getFbc(),
        externalId: getExternalId(),
        eventSourceUrl: window.location.href,
        ...payload,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    return;
  }
};

// Returns tracking identifiers for checkout order payloads
export const getTrackingMeta = () => ({
  fbp: getFbp(),
  fbc: getFbc(),
  externalId: getExternalId(),
});

// Tracks a SPA page view in Meta Pixel and Dashboard Pages Analytics on live domains
export const trackPageView = (page?: PageView, skipPixel = false): void => {
  if (!skipPixel && hasTrackedLandingPage) {
    fbqTrack('PageView');
  }
  if (!isLiveDomain()) return;

  const isLanding = !hasTrackedLandingPage;
  hasTrackedLandingPage = true;

  if (page === 'product-details' || page === 'checkout') return;

  const pageType = page || 'home';
  const path = pageType === 'home' ? '/' : `/${pageType}`;

  try {
    fetch(`${API_BASE_URL}/api/v1/page-views`, {
      method: 'POST',
      headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        site: getActiveSiteSlug(),
        path,
        pageType,
        title: document.title || window.__SITE_CONFIG__?.name || 'Storefront',
        visitorId: getExternalId(),
        landing: isLanding,
        source: resolveTrafficSource(),
        referrer: document.referrer || '',
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    return;
  }
};

// Tracks a product view in Meta Pixel, CAPI, and Dashboard Analytics
export const trackViewContent = (product: Product): void => {
  if (!product?.id) return;
  if (isDuplicateEvent(`vc:${product.id}`)) return;
  const eventId = createEventId('vc');
  const productKey = product.id;

  fbqTrack(
    'ViewContent',
    {
      content_ids: [productKey],
      content_name: 'Item 1',
      content_type: 'product',
      content_category: product.category,
      value: product.price,
      currency: 'BDT',
    },
    eventId
  );

  sendCapiEvent('view-content', {
    eventId,
    productId: product.id,
    productKey,
    productName: 'Item 1',
    value: product.price,
    currency: 'BDT',
  });

  const storageKey = `_px_pv_${productKey}`;
  try {
    const last = Number(window.sessionStorage?.getItem(storageKey) || 0);
    if (last && Date.now() - last < VIEW_REPEAT_WINDOW_MS) return;
    window.sessionStorage?.setItem(storageKey, String(Date.now()));
  } catch {
    // ignore storage errors
  }

  trackProductEvents([
    {
      eventType: 'view',
      productKey,
      productName: product.name || productKey,
      value: product.price,
    },
  ]);
};

// Tracks an add-to-cart action in Meta Pixel, CAPI, and Dashboard Analytics
export const trackAddToCart = (product: Product, quantity = 1): void => {
  if (!product?.id) return;
  if (isDuplicateEvent(`atc:${product.id}:${quantity}`)) return;
  const eventId = createEventId('atc');
  const productKey = product.id;
  const value = product.price * quantity;

  fbqTrack(
    'AddToCart',
    {
      content_ids: [productKey],
      content_name: 'Item 1',
      content_type: 'product',
      value,
      currency: 'BDT',
      num_items: quantity,
    },
    eventId
  );

  sendCapiEvent('add-to-cart', {
    eventId,
    productId: product.id,
    productKey,
    productName: 'Item 1',
    quantity,
    value,
    currency: 'BDT',
  });

  trackProductEvents([
    {
      eventType: 'add_to_cart',
      productKey,
      productName: product.name || productKey,
      quantity,
      value,
    },
  ]);
};

// Tracks checkout initiation in Meta Pixel, CheckoutLead CAPI, and Dashboard Analytics
export const trackInitiateCheckout = (items: CartItem[], total: number): void => {
  if (!items.length) return;
  const sid = getCheckoutSessionId();
  const contentIdsKey = items.map((item) => `${item.product.id}:${item.quantity}`).join(',');
  if (isDuplicateEvent(`ic:${sid}:${contentIdsKey}:${total}`)) return;
  const eventId = `ic_${sid}`;
  const contentIds = items.map((item) => item.product.id);
  const contents = items.map((item) => ({
    id: item.product.id,
    quantity: item.quantity,
    item_price: item.product.price,
  }));
  const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

  fbqTrack(
    'InitiateCheckout',
    {
      content_ids: contentIds,
      contents,
      content_type: 'product',
      value: total,
      currency: 'BDT',
      num_items: numItems,
    },
    eventId
  );

  saveCheckoutLead({
    initiateCheckout: true,
    cartTotal: total,
    items: items.map((item) => ({
      slug: item.product.slug || item.product.id,
      name: item.product.name,
      quantity: item.quantity,
      unitPrice: item.product.price,
    })),
  });

  trackProductEvents(
    items.map((item) => ({
      eventType: 'checkout' as const,
      productKey: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      value: item.product.price * item.quantity,
    }))
  );
};

// Tracks AddPaymentInfo (Pixel + CAPI) and ClickedPurchase lead milestone when Place Order is clicked
export const trackCheckoutClickedPurchase = (
  items: CartItem[],
  total: number,
  customer: {
    name?: string;
    phone?: string;
    email?: string;
    address?: string;
    district?: string;
    thana?: string;
  } = {}
): void => {
  if (!items.length) return;
  const sid = getCheckoutSessionId();
  const eventId = `api_${sid}`;
  const contents = items.map((item) => ({
    id: item.product.id,
    quantity: item.quantity,
    item_price: item.product.price,
  }));
  const customData = {
    content_ids: items.map((item) => item.product.id),
    contents,
    content_type: 'product',
    value: total,
    currency: 'BDT',
    num_items: items.reduce((sum, item) => sum + item.quantity, 0),
  };

  fbqTrack('AddPaymentInfo', { ...customData, payment_type: 'Cash on Delivery' }, eventId);

  sendCapiEvent('add-payment-info', {
    customData,
    paymentType: 'Cash on Delivery',
    eventId,
    user: {
      phone: customer.phone || undefined,
      email: customer.email || undefined,
      firstName: customer.name || undefined,
      city: customer.district || undefined,
    },
  });

  saveCheckoutLead({
    clickedPurchase: true,
    cartTotal: total,
    fullName: customer.name || '',
    phone: customer.phone || '',
    email: customer.email || '',
    address: customer.address || '',
    district: customer.district || '',
    thana: customer.thana || '',
  });
};

// Fires a browser Meta Pixel custom event
const fbqTrackCustom = (
  eventName: string,
  params: Record<string, unknown> = {},
  eventId?: string
): void => {
  if (!isLiveDomain() || !isBrowserPixelEnabled() || typeof window.fbq !== 'function') return;
  try {
    if (eventId) {
      window.fbq('trackCustom', eventName, params, { eventID: eventId });
    } else {
      window.fbq('trackCustom', eventName, params);
    }
  } catch {
    return;
  }
};

// Tracks a placed order with Meta Pixel custom event "Ordered" (never standard Purchase)
export const trackOrdered = (
  orderId: string,
  items: CartItem[],
  total: number
): void => {
  const eventId = createEventId(`ord_${orderId}`);
  const contentIds = items.map((item) => item.product.id);
  const numItems = items.reduce((sum, item) => sum + item.quantity, 0);

  fbqTrackCustom(
    'Ordered',
    {
      content_ids: contentIds,
      content_type: 'product',
      value: total,
      currency: 'BDT',
      num_items: numItems,
      order_id: orderId,
    },
    eventId
  );
};
