/**
 * Analytics Utility for Meta Pixel, Meta Conversions API (CAPI), and Google Analytics (gtag)
 * Implements Meta Pixel & CAPI with Event Deduplication (eventID matching) and robust EMQ
 */

import { SITE_CONFIG } from '../config/siteConfig.js';

export const META_PIXEL_ID = SITE_CONFIG.pixelId;

const isBrowser = typeof window !== 'undefined';

// Returns offerPrice when active (> 0), otherwise regular price or fallback
export const effectiveProductPrice = (p, fallback = 0) => {
  const offer = Number(p?.offerPrice);
  if (Number.isFinite(offer) && offer > 0) return offer;
  const base = Number(p?.price);
  return Number.isFinite(base) && base > 0 ? base : fallback;
};

// Returns true only on live non-localhost domains so local dev never fires pixel or analytics
export const isLiveDomain = () => {
  if (!isBrowser) return false;
  const host = (window.location.hostname || '').toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]' || host.endsWith('.local')) {
    return false;
  }
  return true;
};

// Helper: Extract cookie value by name
function getCookie(name) {
  if (!isBrowser || !document.cookie) return null;
  const match = document.cookie.match(new RegExp('(^|;\\s*)(' + name + ')=([^;]*)'));
  return match ? decodeURIComponent(match[3]) : null;
}

// Meta ignores a click id older than 90 days, so an fbc older than that is not worth sending
const FBC_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;

// Extracts raw fbclid from the query string without mutating '+' or percent-encoded characters
const readRawFbclid = () => {
  if (!isBrowser || !window.location.search) return '';
  const match = window.location.search.match(/(?:^|[?&])fbclid=([^&#]*)/);
  return match ? match[1].trim() : '';
};

// Returns true when an fbc string has Meta's exact unmodified fb.<index>.<ms>.<fbclid> format and is under 90 days old
const isFreshFbc = (fbc) => {
  const value = String(fbc || '').trim();
  if (!/^fb\.\d+\.\d+\.[^\s%]+$/.test(value)) return false;
  const clickedAt = Number(value.split('.')[2]);
  return Number.isFinite(clickedAt) && Date.now() - clickedAt < FBC_MAX_AGE_MS;
};

// Returns the unmodified fbc value for Meta attribution without URL-encoding or mutating fbclid
export const getFbc = () => {
  const fbclid = readRawFbclid();
  const fbcCookie = getCookie('_fbc');

  if (fbclid && !/[\s%]/.test(fbclid)) {
    if (fbcCookie && isFreshFbc(fbcCookie) && fbcCookie.endsWith(`.${fbclid}`)) return fbcCookie;
    const generatedFbc = `fb.1.${Date.now()}.${fbclid}`;
    safeStorageSet('_sk_fbc', generatedFbc);
    try {
      document.cookie = `_fbc=${generatedFbc}; path=/; max-age=7776000; SameSite=Lax`;
    } catch (_) {}
    return generatedFbc;
  }

  if (fbcCookie && isFreshFbc(fbcCookie)) return fbcCookie;
  const storedFbc = safeStorageGet('_sk_fbc');
  if (storedFbc && isFreshFbc(storedFbc)) return storedFbc;
  return null;
};

// Immediately capture fbclid on script load if present
if (isBrowser) {
  try {
    getFbc();
  } catch (_) {}
}

// Safe Storage Helpers (Protects against Safari/Private mode DOMExceptions)
function safeStorageGet(key) {
  try {
    if (isBrowser && window.localStorage) {
      return window.localStorage.getItem(key);
    }
  } catch (e) {
    // Storage access restricted
  }
  return null;
}

function safeStorageSet(key, value) {
  try {
    if (isBrowser && window.localStorage) {
      window.localStorage.setItem(key, value);
    }
  } catch (e) {
    // Storage access restricted
  }
}

// Helper: Get or generate persistent _fbp Browser ID
export function getFbp() {
  const cookieFbp = getCookie('_fbp');
  if (cookieFbp) return cookieFbp;
  
  let localFbp = safeStorageGet('_sk_fbp');
  if (!localFbp) {
    localFbp = `fb.1.${Date.now()}.${Math.floor(1000000000 + Math.random() * 9000000000)}`;
    safeStorageSet('_sk_fbp', localFbp);
  }
  return localFbp;
}

// Helper: Get or generate persistent External ID
export function getExternalId() {
  let extId = safeStorageGet('_sk_ext_id');
  if (!extId) {
    extId = 'sk_' + Date.now() + '_' + Math.random().toString(36).substring(2, 10);
    safeStorageSet('_sk_ext_id', extId);
  }
  return extId;
}

// Helper: Get or extract Facebook Login ID (App-Scoped User ID)
export function getFbLoginId() {
  const cookieFbLoginId = getCookie('fb_login_id') || getCookie('_fb_login_id') || getCookie('fblid');
  if (cookieFbLoginId) return cookieFbLoginId;

  const storedFbLoginId = safeStorageGet('_sk_fb_login_id') || safeStorageGet('fb_login_id');
  if (storedFbLoginId) return storedFbLoginId;

  if (isBrowser) {
    if (window._fb_login_id) return String(window._fb_login_id);
    if (window.fbLoginId) return String(window.fbLoginId);

    // Extract from Facebook JS SDK authResponse if active
    try {
      if (typeof window.FB?.getUserID === 'function') {
        const uid = window.FB.getUserID();
        if (uid) {
          safeStorageSet('_sk_fb_login_id', String(uid));
          return String(uid);
        }
      }
      if (typeof window.FB?.getAuthResponse === 'function') {
        const auth = window.FB.getAuthResponse();
        if (auth?.userID) {
          safeStorageSet('_sk_fb_login_id', String(auth.userID));
          return String(auth.userID);
        }
      }
    } catch (_) {}

    // Check URL parameters (e.g. redirected from Facebook Login or social callback)
    if (window.location.search) {
      const params = new URLSearchParams(window.location.search);
      const urlFbId = params.get('fb_login_id') || params.get('fbLoginId') || params.get('fb_id');
      if (urlFbId) {
        safeStorageSet('_sk_fb_login_id', urlFbId);
        try {
          document.cookie = `fb_login_id=${encodeURIComponent(urlFbId)}; path=/; max-age=7776000; SameSite=Lax`;
        } catch (_) {}
        return urlFbId;
      }
    }
  }

  return null;
}

// Setter helper: Store Facebook Login ID into browser cache and cookie
export function setFbLoginId(fbLoginId) {
  if (!fbLoginId) return;
  const cleanId = String(fbLoginId).trim();
  if (!cleanId) return;
  safeStorageSet('_sk_fb_login_id', cleanId);
  if (isBrowser) {
    window._fb_login_id = cleanId;
    try {
      document.cookie = `fb_login_id=${encodeURIComponent(cleanId)}; path=/; max-age=7776000; SameSite=Lax`;
    } catch (_) {}
  }
}

// Helper: SHA-256 hash in lowercase hex
async function sha256(str) {
  if (!str) return null;
  const clean = String(str).trim().toLowerCase();
  if (!clean) return null;
  if (isBrowser && window.crypto && window.crypto.subtle) {
    try {
      const msgBuffer = new TextEncoder().encode(clean);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', msgBuffer);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      return null;
    }
  }
  return null;
}

const API_BASE_URL = SITE_CONFIG.apiBaseUrl;

// Helper: Get cached user data from browser storage for Advanced Matching
export function getStoredUserData() {
  const phone = safeStorageGet('_sk_user_phone') || '';
  const email = safeStorageGet('_sk_user_email') || '';
  const name = safeStorageGet('_sk_user_name') || '';
  const district = safeStorageGet('_sk_user_district') || '';
  const extId = getExternalId();
  const fbLoginId = getFbLoginId();

  return {
    phone,
    email,
    name,
    district,
    city: district || 'Dhaka',
    state: district || 'Dhaka',
    division: district || 'Dhaka',
    externalId: extId,
    fb_login_id: fbLoginId || undefined,
  };
}

// Advanced-matching properties waiting for the pixel instance that index.html initialised
let pendingUserProps = {};

// Returns the live pixel instance index.html created, whichever id it was initialised with
const livePixel = () => {
  const byId = window.fbq?.instance?.pixelsByID;
  if (!byId) return null;
  return byId[META_PIXEL_ID] || byId[Object.keys(byId)[0]] || null;
};

// Merges the pending advanced-matching props into the live pixel; retries while fbevents.js loads
let userPropsRetry = 0;
function applyPendingUserProps() {
  if (!isBrowser || typeof window.fbq !== 'function') return;
  try {
    const pixel = livePixel();
    if (pixel) {
      pixel.userData = { ...(pixel.userData || {}), ...pendingUserProps };
      return;
    }
  } catch (_) { return; }
  // fbevents.js has not finished loading: try again shortly, for about 10 seconds
  if (userPropsRetry >= 20) return;
  userPropsRetry += 1;
  window.setTimeout(applyPendingUserProps, 500);
}

// Sync user identity to Meta Pixel Advanced Matching
export function syncMetaUserProperties(overrideData = null) {
  if (!isBrowser || typeof window.fbq !== 'function') return;
  const user = overrideData || getStoredUserData();
  {
    const userProps = {
      country: 'bd',
      external_id: user.externalId || getExternalId(),
    };
    if (user.email) userProps.em = user.email.trim().toLowerCase();
    if (user.phone) {
      let rawPhone = String(user.phone).replace(/\D/g, '');
      rawPhone = rawPhone.replace(/^0+/, '');
      if (!rawPhone.startsWith('880')) {
        if (rawPhone.startsWith('88') && rawPhone.length > 10) {
          rawPhone = '880' + rawPhone.slice(2);
        } else if (rawPhone.startsWith('1')) {
          rawPhone = '880' + rawPhone;
        }
      }
      userProps.ph = rawPhone;
    }
    if (user.name) {
      const parts = user.name.trim().split(/\s+/);
      userProps.fn = parts[0] || '';
      userProps.ln = parts.slice(1).join(' ') || parts[0] || '';
    }
    // Meta normalises city/state as lowercase letters only; same 'dhaka' fallback the server CAPI uses
    const place = String(user.district || user.city || 'dhaka').toLowerCase().replace(/[^a-z]/g, '') || 'dhaka';
    userProps.ct = place;
    userProps.st = place;
    // The pixel is initialised once in index.html. A second fbq('init') adds a duplicate instance
    // and every event goes out twice, so this never inits: it only merges the checkout data into the
    // live instance's advanced-matching userData. fbevents.js may still be loading, in which case the
    // props are kept and merged as soon as the instance exists (see applyPendingUserProps).
    pendingUserProps = { ...pendingUserProps, ...userProps };
    applyPendingUserProps();
  }
}

// Auto-sync stored user properties on script load
if (isBrowser) {
  try {
    syncMetaUserProperties();
  } catch (_) {}
}

// Global in-memory cache for resolved client IP address
let cachedClientIp = null;
let clientIpFetchPromise = null;

// Helper: Resolve public Client IP address for Meta CAPI compliance
export async function getClientIp() {
  if (cachedClientIp) return cachedClientIp;
  const storedIp = safeStorageGet('_sk_cip');
  if (storedIp) {
    cachedClientIp = storedIp;
    return storedIp;
  }

  if (clientIpFetchPromise) return clientIpFetchPromise;

  clientIpFetchPromise = (async () => {
    try {
      // 1. Try our own backend API endpoint
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);

      try {
        const res = await fetch(`${API_BASE_URL}/api/v1/client-ip`, {
          signal: controller.signal,
          headers: { 'Accept': 'application/json' }
        });
        clearTimeout(timeoutId);
        if (res.ok) {
          const json = await res.json();
          if (json?.ip) {
            cachedClientIp = json.ip.trim();
            safeStorageSet('_sk_cip', cachedClientIp);
            return cachedClientIp;
          }
        }
      } catch (_) {}

      // 2. High-speed multi-source public IP fallback
      const fallbackController = new AbortController();
      const fbTimeout = setTimeout(() => fallbackController.abort(), 1500);

      try {
        const ipRes = await Promise.any([
          fetch('https://api.ipify.org?format=json', { signal: fallbackController.signal }).then(r => r.json()).then(d => d.ip),
          fetch('https://api64.ipify.org?format=json', { signal: fallbackController.signal }).then(r => r.json()).then(d => d.ip),
          fetch('https://cloudflare.com/cdn-cgi/trace', { signal: fallbackController.signal }).then(r => r.text()).then(t => {
            const m = t.match(/ip=([^\n]+)/);
            return m ? m[1] : null;
          })
        ]);
        clearTimeout(fbTimeout);
        if (ipRes && typeof ipRes === 'string') {
          cachedClientIp = ipRes.trim();
          safeStorageSet('_sk_cip', cachedClientIp);
          return cachedClientIp;
        }
      } catch (_) {}
    } catch (_) {}
    return null;
  })();

  return clientIpFetchPromise;
}

// Prefetch client IP immediately upon module initialization
if (isBrowser) {
  getClientIp();
}

// Generate unique event ID for Pixel/CAPI deduplication
export function generateEventId(prefix = 'evt') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

/**
 * Short-window duplicate guard.
 * Blocks accidental repeat fires of the same event (React re-renders, multiple
 * call sites, back/forward navigation) while still allowing genuine repeated
 * user actions that happen outside the window. Each distinct event signature
 * (eventName + key params) may fire at most once per DEDUP_WINDOW_MS.
 * Returns true when the caller should SKIP the event.
 */
const DEDUP_WINDOW_MS = 2000;
const recentEventSignatures = new Map();
export const isDuplicateEvent = (signature) => {
  if (!signature) return false;
  const now = Date.now();
  // Opportunistic prune so the map can't grow unbounded
  if (recentEventSignatures.size > 50) {
    for (const [key, ts] of recentEventSignatures) {
      if (now - ts > DEDUP_WINDOW_MS) recentEventSignatures.delete(key);
    }
  }
  const last = recentEventSignatures.get(signature);
  if (last && now - last < DEDUP_WINDOW_MS) return true;
  recentEventSignatures.set(signature, now);
  return false;
};

/**
 * Send Meta Conversions API (CAPI) Server Event (Managed securely via backend server)
 */
export async function sendMetaCAPI() {
  // Client-side direct CAPI dispatch is deprecated for security and deduplication accuracy.
  // All CAPI Purchase and Ecommerce events are dispatched server-side with exact event_id matching.
  return;
}

/**
 * First-party product funnel tracking (dashboard "Product Analytics").
 * Stores view / add_to_cart / checkout / purchase per product, tied to the anonymous visitor id.
 */
const VIEW_REPEAT_WINDOW_MS = 30 * 60 * 1000;

const resolveTrafficSource = () => {
  if (!isBrowser) return 'direct';
  try {
    const utm = new URLSearchParams(window.location.search).get('utm_source');
    if (utm) return utm.toLowerCase().slice(0, 60);
    if (window.location.search.includes('fbclid=')) return 'facebook';
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (host && host !== window.location.hostname.replace(/^www\./, '')) return host;
    }
  } catch (_) {}
  return 'direct';
};

export const trackProductEvents = (events = []) => {
  if (!isLiveDomain()) return;
  const valid = events.filter((e) => e && e.productKey && e.eventType);
  if (!valid.length) return;
  try {
    const visitorId = getExternalId();
    const source = resolveTrafficSource();
    const referrer = document.referrer || '';
    const pageUrl = window.location.href;
    fetch(`${API_BASE_URL}/api/v1/product-events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site: SITE_CONFIG.siteKey,
        events: valid.map((e) => ({ site: SITE_CONFIG.siteKey, visitorId, source, referrer, pageUrl, ...e }))
      }),
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
};

// Posts one of the server-side Meta CAPI events the backend proxies, carrying the browser
// identifiers and the same eventId the pixel used so Meta counts the pair once.
// path: 'view-content' | 'add-to-cart' | 'add-payment-info'
export const sendCapiEvent = (path, payload = {}) => {
  if (!isLiveDomain() || SITE_CONFIG.excludeMetaTracking) return;
  try {
    fetch(`${API_BASE_URL}/api/v1/events/${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        site: SITE_CONFIG.siteKey,
        fbp: getFbp(),
        fbc: getFbc(),
        fb_login_id: getFbLoginId() || undefined,
        externalId: getExternalId(),
        eventSourceUrl: window.location.href,
        user: getStoredUserData(),
        ...payload,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch (_) { /* tracking must never break the storefront */ }
};

const productKeyOf = (product) => product?.slug || product?.id || null;

// One "view" per visitor per product per 30 minutes, so refreshes and back/forward don't inflate the count
const trackProductView = (product) => {
  const productKey = productKeyOf(product);
  if (!productKey) return;
  const storageKey = `_sk_pv_${productKey}`;
  try {
    const last = Number(window.sessionStorage?.getItem(storageKey) || 0);
    if (last && Date.now() - last < VIEW_REPEAT_WINDOW_MS) return;
    window.sessionStorage?.setItem(storageKey, String(Date.now()));
  } catch (_) {}
  trackProductEvents([{ eventType: 'view', productKey, productName: product.name || productKey }]);
};

// Safe helper for Meta Pixel (Browser)
export const fbqTrack = (eventName, params = {}, eventId = null) => {
  if (SITE_CONFIG.excludeMetaTracking) return;
  if (isLiveDomain() && typeof window.fbq === 'function') {
    try {
      // Carry whatever advanced matching is known into this event, in case the pixel finished
      // loading after the last sync
      const pixel = livePixel();
      if (pixel) pixel.userData = { ...(pixel.userData || {}), ...pendingUserProps };
    } catch (_) { /* advanced matching is optional */ }
    try {
      const options = eventId ? { eventID: eventId } : undefined;
      if (params && Object.keys(params).length > 0) {
        window.fbq('track', eventName, params, options);
      } else {
        window.fbq('track', eventName, {}, options);
      }
    } catch (e) {
      console.warn('[Meta Pixel Error]:', e);
    }
  }
};

// Safe helper for Google Analytics (gtag)
export const gtagEvent = (eventName, params = {}) => {
  if (isBrowser && typeof window.gtag === 'function') {
    try {
      window.gtag('event', eventName, params);
    } catch (e) {
      console.warn('[Google Analytics Error]:', e);
    }
  }
};

// Canonical Catalog DID Lookup Mapping for 100% Meta Catalog Match Rate
const CATALOG_DID_MAP = {
  // Canonical Wellness Product Slugs
  'mo-smart-pack-18-pcs': '3c9a5f2e8b1d704e',
  'mo-smart-pack-15-pcs': '3c9a5f2e8b1d704e',
  'mo-combo-pack': '3c9a5f2e8b1d704e',
  'nobodompoti-gift-box-60-pcs-combo': '3c9a5f2e8b1d704e',
  'protection-combo-20-pcs-50gm-gel': '9e0ce2f921b03ba7',
  'care-combo-one': '3c9a5f2e8b1d704e',
  'care-combo-two': '9e0ce2f921b03ba7',
  'care-combo-three': '855cf887fda956ad',
  'combo-26': '3c9a5f2e8b1d704e',
  'combo-duo-passion': '9e0ce2f921b03ba7',
  'combo-duo-intensity': '855cf887fda956ad'
};

// Helper: Resolve canonical Meta Catalog content_id
export const resolveCatalogId = (itemOrKey, fallbackObj = null) => {
  if (!itemOrKey) return 'b9de8b186df2b554';
  if (typeof itemOrKey === 'object') {
    if (itemOrKey.did && String(itemOrKey.did).length >= 12) return String(itemOrKey.did);
    const key = itemOrKey.slug || itemOrKey.id;
    if (key && CATALOG_DID_MAP[key]) return CATALOG_DID_MAP[key];
    if (itemOrKey.id && CATALOG_DID_MAP[itemOrKey.id]) return CATALOG_DID_MAP[itemOrKey.id];
    return String(itemOrKey.did || CATALOG_DID_MAP[itemOrKey.slug] || itemOrKey.id || itemOrKey.slug || 'b9de8b186df2b554');
  }
  const keyStr = String(itemOrKey);
  if (CATALOG_DID_MAP[keyStr]) return CATALOG_DID_MAP[keyStr];
  if (fallbackObj && fallbackObj[keyStr]?.did) return String(fallbackObj[keyStr].did);
  return keyStr;
}

const SKIPPED_PAGE_TYPES = ['product', 'checkout'];

// First-party page view for the dashboard Pages report (never sent to Meta); product and checkout pages are counted by the product funnel
export const trackSitePage = (pageType = 'home') => {
  if (!isLiveDomain() || SKIPPED_PAGE_TYPES.includes(pageType)) return;
  let landing = false;
  try {
    landing = !window.sessionStorage.getItem('_sk_landed');
    window.sessionStorage.setItem('_sk_landed', '1');
  } catch (_) {}
  const path = window.location.pathname;
  const referrer = document.referrer || '';
  const source = resolveTrafficSource();
  const visitorId = getExternalId();
  window.setTimeout(() => {
    fetch(`${API_BASE_URL}/api/v1/page-views`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ site: SITE_CONFIG.siteKey, path, pageType, title: document.title, landing, source, referrer, visitorId }),
      keepalive: true
    }).catch(() => {});
  }, 800);
};

// Tracks SPA and initial page views for Dashboard, GA4, and Meta Pixel + CAPI PageView on non-product routes
export const trackPageView = (pageName = 'home', path = '/') => {
  if (isDuplicateEvent(`PageView|${path}`)) return;
  trackSitePage(pageName);
  if (pageName !== 'product' && pageName !== 'item') {
    const currentPath = isBrowser ? window.location.pathname : path;
    if (isBrowser && window.__skInitialPvPath && window.__skInitialPvPath === currentPath) {
      const initialPvId = window.__skInitialPvId || generateEventId('pv');
      window.__skInitialPvPath = null;
      window.__skInitialPvId = null;
      sendCapiEvent('page-view', { eventId: initialPvId });
    } else {
      const pvId = generateEventId('pv');
      fbqTrack('PageView', {}, pvId);
      sendCapiEvent('page-view', { eventId: pvId });
    }
  }
  gtagEvent('page_view', {
    page_title: `${SITE_CONFIG.brandName} - ${pageName}`,
    page_location: isBrowser ? window.location.href : '',
    page_path: path
  });
};

// Tracks ViewContent across Pixel, backend CAPI, and GA4
export const trackViewContent = (product) => {
  if (!product) return;
  trackProductView(product);

  const isItem = product.itemType === 'item' || product.type === 'item';
  if (isItem) return;
  const value = effectiveProductPrice(product, 400);
  const catalogId = resolveCatalogId(product);
  const contentName = product.name || 'MO Wellness Product';
  if (isDuplicateEvent(`ViewContent|${catalogId}`)) return;
  const eventId = generateEventId(`vc_${catalogId}`);
  const customData = {
    content_name: contentName,
    content_ids: [catalogId],
    contents: [
      {
        id: catalogId,
        quantity: 1,
        item_price: value
      }
    ],
    content_type: 'product',
    value: value,
    currency: 'BDT'
  };

  syncMetaUserProperties();
  fbqTrack('ViewContent', customData, eventId);

  if (isLiveDomain() && !SITE_CONFIG.excludeMetaTracking) {
    const user = getStoredUserData();
    const fbp = getFbp();
    const fbc = getFbc();
    const fbLoginId = getFbLoginId();
    try {
      fetch(`${API_BASE_URL}/api/v1/events/view-content`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site: SITE_CONFIG.siteKey,
          productDid: catalogId,
          productName: contentName,
          price: value,
          category: product.brand || 'Personal Wellness',
          fbp,
          fbc,
          fb_login_id: fbLoginId || undefined,
          externalId: getExternalId(),
          eventId,
          eventSourceUrl: isBrowser ? window.location.href : '',
          user
        }),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  gtagEvent('view_item', {
    currency: 'BDT',
    value: value,
    items: [
      {
        item_id: catalogId,
        item_name: contentName,
        price: value,
        item_brand: product.brand || 'MO',
        item_category: 'Personal Wellness',
        quantity: 1
      }
    ]
  });
};

// Tracks AddToCart across Pixel, backend CAPI, and GA4
export const trackAddToCart = (product, quantity = 1) => {
  if (!product) return;

  const unitPrice = effectiveProductPrice(product, 400);
  const totalPrice = unitPrice * quantity;
  const catalogId = resolveCatalogId(product);
  const contentName = product.name || 'MO Wellness Product';
  if (isDuplicateEvent(`AddToCart|${catalogId}|${quantity}|${totalPrice}`)) return;

  if (productKeyOf(product)) {
    trackProductEvents([{
      eventType: 'add_to_cart',
      productKey: productKeyOf(product),
      productName: product.name,
      quantity,
      value: effectiveProductPrice(product, 0) * quantity
    }]);
  }

  const isItem = product.itemType === 'item' || product.type === 'item';
  if (isItem) return;

  const eventId = generateEventId(`atc_${catalogId}`);
  const customData = {
    content_name: contentName,
    content_ids: [catalogId],
    contents: [
      {
        id: catalogId,
        quantity: quantity,
        item_price: unitPrice
      }
    ],
    content_type: 'product',
    value: totalPrice,
    currency: 'BDT',
    num_items: quantity
  };

  syncMetaUserProperties();
  fbqTrack('AddToCart', customData, eventId);

  if (isLiveDomain() && !SITE_CONFIG.excludeMetaTracking) {
    const user = getStoredUserData();
    const fbp = getFbp();
    const fbc = getFbc();
    const fbLoginId = getFbLoginId();
    try {
      fetch(`${API_BASE_URL}/api/v1/events/add-to-cart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site: SITE_CONFIG.siteKey,
          productDid: catalogId,
          productName: contentName,
          price: unitPrice,
          quantity,
          currency: 'BDT',
          category: product.brand || 'Personal Wellness',
          fbp,
          fbc,
          fb_login_id: fbLoginId || undefined,
          externalId: getExternalId(),
          eventId,
          eventSourceUrl: isBrowser ? window.location.href : '',
          user
        }),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  gtagEvent('add_to_cart', {
    currency: 'BDT',
    value: totalPrice,
    items: [
      {
        item_id: catalogId,
        item_name: contentName,
        price: unitPrice,
        item_brand: product.brand || 'MO',
        quantity: quantity
      }
    ]
  });
};

// Tracks combo AddToCart across Pixel, backend CAPI, and GA4
export const trackAddComboToCart = (products = {}, productKeys = [], price = 800) => {
  const comboCatalogId = '3c9a5f2e8b1d704e';
  if (isDuplicateEvent(`AddToCart|${comboCatalogId}|1|${price}`)) return;
  const eventId = generateEventId('atc_combo');

  const customData = {
    content_name: 'MO Ultimate 3-in-1 Wellness Pack (30 Pcs Combo)',
    content_ids: [comboCatalogId],
    contents: [
      {
        id: comboCatalogId,
        quantity: 1,
        item_price: price
      }
    ],
    content_type: 'product',
    value: price,
    currency: 'BDT',
    num_items: 1
  };

  syncMetaUserProperties();
  fbqTrack('AddToCart', customData, eventId);

  if (isLiveDomain() && !SITE_CONFIG.excludeMetaTracking) {
    const user = getStoredUserData();
    const fbp = getFbp();
    const fbc = getFbc();
    const fbLoginId = getFbLoginId();
    try {
      fetch(`${API_BASE_URL}/api/v1/events/add-to-cart`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          site: SITE_CONFIG.siteKey,
          productDid: comboCatalogId,
          productName: 'MO Ultimate 3-in-1 Wellness Pack (30 Pcs Combo)',
          price: price,
          quantity: 1,
          currency: 'BDT',
          category: 'Personal Wellness',
          fbp,
          fbc,
          fb_login_id: fbLoginId || undefined,
          externalId: getExternalId(),
          eventId,
          eventSourceUrl: isBrowser ? window.location.href : '',
          user
        }),
        keepalive: true
      }).catch(() => {});
    } catch (_) {}
  }

  gtagEvent('add_to_cart', {
    currency: 'BDT',
    value: price,
    items: [
      {
        item_id: comboCatalogId,
        item_name: 'MO Ultimate 3-in-1 Wellness Pack (30 Pcs Combo)',
        price: price,
        item_brand: 'MO',
        quantity: 1
      }
    ]
  });
};

/**
 * 5. Track InitiateCheckout (Pixel + CAPI + GA4)
 */
// One id per checkout visit: shared by the browser InitiateCheckout event, the saved checkout lead and the order
export function getCheckoutSessionId() {
  let id = safeStorageGet('_sk_checkout_sid');
  if (!id) {
    id = generateEventId('co').replace(/[^\w-]/g, '');
    safeStorageSet('_sk_checkout_sid', id);
  }
  return id;
}

// Called after an order is placed so the next checkout starts a fresh session
export const resetCheckoutSession = () => safeStorageSet('_sk_checkout_sid', '');

let lastInitiateCheckoutData = null;
export const getLastInitiateCheckoutData = () => lastInitiateCheckoutData;
// Landing pages build their own cart shape; the server CAPI events read it off the saved lead
export const setLastInitiateCheckoutData = (customData) => { lastInitiateCheckoutData = customData || null; };

// Pixel/CAPI value is the product money only: the delivery charge is the courier's money, not a sale,
// so counting it would inflate Purchase value and ROAS.
export const trackableValue = (totals = {}) => {
  const deliveryFee = Number(totals.deliveryFee || 0) || 0;
  const grand = Number(totals.grandTotal || 0) || 0;
  if (grand > 0) return Math.max(0, grand - deliveryFee);
  const subtotal = Number(totals.subtotal || 0) || 0;
  return Math.max(0, subtotal - (Number(totals.discountAmount || 0) || 0));
};

const firedCheckoutSessions = new Set();

export const trackInitiateCheckout = (cart = {}, products = {}, totals = {}) => {
  const allCartEntries = Object.entries(cart).filter(([, qty]) => qty > 0);
  if (allCartEntries.length === 0) return;

  const grandTotal = trackableValue(totals);
  const allItemCount = allCartEntries.reduce((sum, [_, q]) => sum + q, 0);
  const cartIdentity = allCartEntries
    .map(([slug, qty]) => `${slug}:${qty}`)
    .sort()
    .join('|');
  const checkoutSessionId = getCheckoutSessionId();
  const icStorageKey = `_sk_ic_${checkoutSessionId}`;
  if (firedCheckoutSessions.has(checkoutSessionId)) return;
  try {
    if (isBrowser && window.sessionStorage.getItem(icStorageKey)) return;
    if (isBrowser) window.sessionStorage.setItem(icStorageKey, '1');
  } catch (_) {}
  firedCheckoutSessions.add(checkoutSessionId);

  const checkoutLines = new Map();
  allCartEntries.forEach(([key, qty]) => {
    const baseSlug = key.split(':::')[0];
    const p = products[baseSlug];
    const line = checkoutLines.get(baseSlug) || {
      eventType: 'checkout',
      productKey: productKeyOf(p) || baseSlug,
      productName: p?.name || baseSlug,
      quantity: 0,
      value: 0
    };
    line.quantity += qty || 1;
    line.value += effectiveProductPrice(p, 0) * (qty || 1);
    checkoutLines.set(baseSlug, line);
  });
  trackProductEvents([...checkoutLines.values()]);

  const cartEntries = allCartEntries;
  if (cartEntries.length === 0) return;

  const eventId = `ic_${checkoutSessionId}`;

  // Variant cart keys ("slug:::size") must resolve through the base product to match the catalog
  const byCatalogId = new Map();
  cartEntries.forEach(([key, qty]) => {
    const baseSlug = key.split(':::')[0];
    const p = products[baseSlug];
    const catId = resolveCatalogId(p || baseSlug, products);
    const line = byCatalogId.get(catId);
    if (line) {
      line.quantity += qty || 1;
    } else {
      byCatalogId.set(catId, { id: catId, quantity: qty || 1, item_price: effectiveProductPrice(p, 400) });
    }
  });
  const contents = [...byCatalogId.values()];
  const catalogIds = contents.map((c) => c.id);
  const metaItemCount = cartEntries.reduce((sum, [_, q]) => sum + q, 0);

  const customData = {
    content_ids: catalogIds,
    contents: contents,
    content_type: 'product',
    value: grandTotal,
    currency: 'BDT',
    num_items: metaItemCount
  };
  lastInitiateCheckoutData = customData;

  fbqTrack('InitiateCheckout', customData, eventId);
  sendMetaCAPI({ eventName: 'InitiateCheckout', eventId, customData });
  // Server InitiateCheckout fires now too, so checkouts where no phone is ever typed still reach Conversions API
  saveCheckoutLead({ initiateCheckout: true, cartTotal: grandTotal });

  gtagEvent('begin_checkout', {
    currency: 'BDT',
    value: grandTotal,
    items: cartEntries.map(([key, qty]) => {
      const slug = key.split(':::')[0];
      const p = products[slug];
      return {
        item_id: resolveCatalogId(p || slug, products),
        item_name: p?.name || slug,
        price: effectiveProductPrice(p, 400),
        quantity: qty || 1
      };
    })
  });
};

/**
 * 6. Track AddPaymentInfo + ClickedPurchase (Pixel + server CAPI + GA4)
 *
 * Fires when the customer presses the order button with Cash on Delivery chosen, not on page open.
 * Each half shares one event id with its server twin: api_<sid> for AddPaymentInfo (the events
 * proxy) and cp_<sid> for ClickedPurchase (sent by the checkout-lead endpoint).
 */
export const trackAddPaymentInfo = (paymentType = 'Cash on Delivery', totals = {}, cart = {}, products = {}) => {
  // Callers pass either a cart object ({ key: qty }) or just the list of cart keys
  const cartObj = Array.isArray(cart) ? Object.fromEntries(cart.map((key) => [key, 1])) : cart;
  const cartEntries = typeof cartObj === 'object' && cartObj !== null ? Object.entries(cartObj).filter(([slug, qty]) => {
    if (qty <= 0) return false;
    const baseSlug = slug.split(':::')[0];
    const p = products[baseSlug];
    if (p && (p.itemType === 'item' || p.type === 'item')) return false;
    return true;
  }) : [];

  if (cartEntries.length === 0) return null;

  const grandTotal = trackableValue(totals);
  if (isDuplicateEvent(`AddPaymentInfo|${grandTotal}|${paymentType}`)) return null;
  const eventId = `api_${getCheckoutSessionId()}`;

  const byCatalogId = new Map();
  cartEntries.forEach(([key, qty]) => {
    const baseSlug = key.split(':::')[0];
    const p = products[baseSlug];
    const catId = resolveCatalogId(p || baseSlug, products);
    const line = byCatalogId.get(catId);
    if (line) line.quantity += qty || 1;
    else byCatalogId.set(catId, { id: catId, quantity: qty || 1, item_price: effectiveProductPrice(p, 400) });
  });
  const contents = [...byCatalogId.values()];

  const customData = {
    content_ids: contents.map((c) => c.id),
    contents,
    content_type: 'product',
    value: grandTotal,
    currency: 'BDT',
    num_items: contents.reduce((s, c) => s + c.quantity, 0),
  };

  fbqTrack('AddPaymentInfo', { ...customData, payment_type: paymentType }, eventId);
  sendCapiEvent('add-payment-info', { customData, paymentType, eventId });

  gtagEvent('add_payment_info', {
    currency: 'BDT',
    value: grandTotal,
    payment_type: paymentType,
  });
  return { customData, value: grandTotal };
};

// Sends AddPaymentInfo and the ClickedPurchase custom event together when the order button is pressed.
// ClickedPurchase's server twin is sent by the checkout-lead endpoint under the same cp_<sid> event id.
export const trackCheckoutClickedPurchase = (cart = {}, products = {}, totals = {}, customer = {}) => {
  const paid = trackAddPaymentInfo('Cash on Delivery', totals, cart, products);
  if (!paid) return;
  const sid = getCheckoutSessionId();
  try {
    syncMetaUserProperties({
      ...getStoredUserData(),
      phone: customer.phone || undefined,
      email: customer.email || undefined,
      name: customer.name || undefined,
      district: customer.district || undefined,
    });
  } catch (_) { /* advanced matching is optional */ }
  setLastInitiateCheckoutData(paid.customData);
  try {
    if (isBrowser && typeof window.fbq === 'function') {
    }
  } catch (_) { /* tracking must never break the checkout */ }
  saveCheckoutLead({
    clickedPurchase: true,
    cartTotal: paid.value,
    fullName: customer.name || '',
    phone: customer.phone || '',
    email: customer.email || '',
    address: customer.address || '',
    district: customer.district || '',
    thana: customer.thana || '',
  });
};

/**
 * 7. Track Purchase (Pixel + CAPI with User Data + GA4)
 */
const trackedPurchaseOrders = new Set();

export const trackPurchase = (order, products = {}) => {
  if (!order || !order.totals) return;

  // IMPORTANT: Priority must be orderNumber to exactly match the backend CAPI event_id for Meta deduplication!
  const orderId = String(order.orderNumber || order.orderId || ('SS-' + Date.now())).trim();
  if (!orderId) return;

  // 1. In-memory Set deduplication guard
  if (trackedPurchaseOrders.has(orderId)) return;
  trackedPurchaseOrders.add(orderId);

  // 2. Persistent sessionStorage guard to prevent duplicate Purchase events across re-renders and back/forward navigation
  if (isBrowser && typeof window.sessionStorage !== 'undefined') {
    try {
      const sessionKey = `_sk_purchased_${orderId}`;
      if (window.sessionStorage.getItem(sessionKey)) {
        return;
      }
      window.sessionStorage.setItem(sessionKey, String(Date.now()));
    } catch (_) {}
  }
  const purchasedItems = Object.entries(order.items || {}).filter(([slug, qty]) => {
    if (qty <= 0) return false;
    const baseSlug = slug.split(':::')[0];
    const p = products[baseSlug];
    if (p && (p.itemType === 'item' || p.type === 'item')) return false;
    return true;
  });

  if (purchasedItems.length === 0) return;

  const purchaseLines = new Map();
  purchasedItems.forEach(([key, qty]) => {
    const baseSlug = key.split(':::')[0];
    const p = products[baseSlug];
    const line = purchaseLines.get(baseSlug) || {
      eventType: 'purchase',
      productKey: productKeyOf(p) || baseSlug,
      productName: p?.name || baseSlug,
      quantity: 0,
      value: 0
    };
    line.quantity += qty || 1;
    line.value += effectiveProductPrice(p, 0) * (qty || 1);
    purchaseLines.set(baseSlug, line);
  });
  trackProductEvents([...purchaseLines.values()]);

  const grandTotal = trackableValue(order.totals);
  const itemCount = purchasedItems.reduce((sum, [_, q]) => sum + q, 0);
  
  // Cart keys of variant lines look like "slug:::size"; the catalog id must come from the base product,
  // otherwise those lines never match a catalog item. Variants of one product merge into one line.
  const byCatalogId = new Map();
  purchasedItems.forEach(([key, qty]) => {
    const baseSlug = key.split(':::')[0];
    const p = products[baseSlug];
    const catId = resolveCatalogId(p || baseSlug, products);
    const line = byCatalogId.get(catId);
    if (line) {
      line.quantity += qty || 1;
    } else {
      byCatalogId.set(catId, { id: catId, quantity: qty || 1, item_price: effectiveProductPrice(p, 400) });
    }
  });
  const contents = [...byCatalogId.values()];
  const catalogIds = contents.map((c) => c.id);

  // Meta requires Purchase value to be present and > 0. Fall back to the sum of
  // line items if the order total is missing/zero so value is never absent.
  const itemsTotal = contents.reduce((sum, c) => sum + (Number(c.item_price) || 0) * (Number(c.quantity) || 1), 0);
  const purchaseValue = grandTotal > 0 ? grandTotal : itemsTotal;

  const customData = {
    content_ids: catalogIds,
    contents: contents,
    content_type: 'product',
    value: purchaseValue,
    currency: 'BDT',
    num_items: itemCount,
    order_id: orderId
  };

  const fbLoginId = order.fb_login_id || order.fbLoginId || getFbLoginId();
  const userData = {
    name: order.customer?.name,
    phone: order.customer?.mobile,
    district: order.customer?.district,
    address: order.customer?.address,
    external_id: orderId,
    ...(fbLoginId ? { fb_login_id: fbLoginId } : {})
  };

  // Load this order's customer into pixel advanced matching so the browser Purchase carries ph/fn/ln/ct/st
  try {
    const stored = getStoredUserData();
    syncMetaUserProperties({
      ...stored,
      phone: order.customer?.mobile || stored.phone,
      email: order.customer?.email || stored.email,
      name: order.customer?.name || stored.name,
      district: order.customer?.district || stored.district,
    });
  } catch (_) {}

  // Browser Pixel with orderId as eventID (Deduplicated with server-side CAPI)
  fbqTrack('Purchase', customData, orderId);

  // Google Analytics 4 purchase event
  gtagEvent('purchase', {
    transaction_id: orderId,
    value: purchaseValue,
    currency: 'BDT',
    shipping: Number(order.totals.deliveryFee || 0),
    items: purchasedItems.map(([key, qty]) => {
      const slug = key.split(':::')[0];
      const p = products[slug];
      return {
        item_id: resolveCatalogId(p || slug, products),
        item_name: p?.name || slug,
        price: effectiveProductPrice(p, 400),
        quantity: qty || 1
      };
    })
  });
};

/**
 * 8. Track Contact
 */
export const trackContact = (channel = 'support') => {
  if (isDuplicateEvent(`Contact|${channel}`)) return;
  const eventId = generateEventId('contact');
  const customData = { contact_channel: channel };

  fbqTrack('Contact', customData, eventId);
  sendMetaCAPI({ eventName: 'Contact', eventId, customData });

  gtagEvent('contact', {
    method: channel
  });
};


/**
 * 9. Track CompleteRegistration (Sign Up)
 */
export const trackCompleteRegistration = (user = {}) => {
  const key = `CompleteRegistration|${user.email || user.phone || 'signup'}`;
  if (isDuplicateEvent(key)) return;
  const eventId = generateEventId('reg');
  const customData = { content_name: 'Account Registration', status: true };
  const userData = {};
  if (user.email) userData.em = user.email;
  if (user.phone) userData.ph = user.phone;
  if (user.name) userData.fn = user.name;

  fbqTrack('CompleteRegistration', customData, eventId);
  sendMetaCAPI({ eventName: 'CompleteRegistration', eventId, customData, userData });
  gtagEvent('sign_up', { method: 'email' });
};


// Saves abandoned checkout lead details to the backend on live domains
export const saveCheckoutLead = (details = {}, keepalive = false) => {
  if (!isLiveDomain()) return;
  try {
    const base = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
    fetch(`${base}/api/v1/checkout-leads`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      keepalive,
      body: JSON.stringify({
        site: SITE_CONFIG.siteKey,
        sessionId: getCheckoutSessionId(),
        ...details,
        customData: getLastInitiateCheckoutData(),
        fbp: getFbp(),
        fbc: getFbc(),
        externalId: getExternalId(),
        sourceUrl: window.location.href
      })
    }).catch(() => {});
  } catch (_) {}
};
