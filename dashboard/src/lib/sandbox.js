import { createSandboxDataset, annotateSandboxReturningCustomers } from './sandboxSeed';
import surokkhaLogo from '@/assets/surokkha_logo.png';
import surokkhaStoreLogo from '@/assets/surokkha_store_logo.png';
import plexiviaLogo from '@/assets/plexivia.png';

const SANDBOX_SITES_KEY = 'sandbox_storefronts_v4';
const SANDBOX_STOCK_ITEMS_KEY = 'sandbox_stock_items_v1';
const SANDBOX_DASH_ASSETS_KEY = 'sandbox_dash_assets_v1';

let _demoStore = null;

// Lazily initializes and returns the in-memory demo dataset
const getDemoStore = () => {
  if (!_demoStore) {
    _demoStore = createSandboxDataset();
  }
  return _demoStore;
};

const SANDBOX_USER_DEFAULT = {
  id: 'sandbox-owner-01',
  _id: 'sandbox-owner-01',
  did: 'SBX-001',
  name: 'Sandbox Owner',
  preferredName: 'Sandbox Owner',
  email: 'demo@surokkha.test',
  role: 'Owner',
  avatar: '',
};

const INITIAL_SANDBOX_SITES = [];

// Reads persisted sandbox dashboard assets from localStorage
const readSandboxDashAssets = () => {
  try {
    const raw = localStorage.getItem(SANDBOX_DASH_ASSETS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    return [];
  }
  return [];
};

// Persists sandbox dashboard assets to localStorage
const writeSandboxDashAssets = (assets) => {
  try {
    localStorage.setItem(SANDBOX_DASH_ASSETS_KEY, JSON.stringify(assets));
  } catch {
    return assets;
  }
  return assets;
};

// Returns the uploaded sandbox dashboard-logo.webp Data URL if present
export const readSandboxDashboardLogoUrl = () => {
  const found = readSandboxDashAssets().find((a) => String(a.filename || '').toLowerCase() === 'dashboard-logo.webp');
  return found?.url || '';
};

// Checks whether the dashboard is running in isolated demo/sandbox mode
export const isSandboxMode = () =>
  import.meta.env.MODE === 'demo' || import.meta.env.VITE_SANDBOX_MODE === 'true';

// Builds a non-expired mock JWT token string for local sandbox authentication
const buildSandboxJwt = (payload) => {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(
    JSON.stringify({
      ...payload,
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    })
  );
  return `${header}.${body}.sandbox-signature`;
};

// Normalizes a string into a lowercase URL-safe slug
const toSlug = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Normalizes a domain value by stripping protocol, www prefix, and path segments
const toCleanDomain = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/^www\./, '');

// Reads persisted sandbox site configs or falls back to initial seed data
export const readSandboxSites = () => {
  try {
    const raw = localStorage.getItem(SANDBOX_SITES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    return INITIAL_SANDBOX_SITES.map((s) => structuredClone(s));
  }
  const seeded = getDemoStore().sites.map((s) => structuredClone(s));
  try {
    localStorage.setItem(SANDBOX_SITES_KEY, JSON.stringify(seeded));
  } catch {
    return seeded;
  }
  return seeded;
};

// Persists updated sandbox site configs to localStorage
const writeSandboxSites = (sites) => {
  try {
    localStorage.setItem(SANDBOX_SITES_KEY, JSON.stringify(sites));
  } catch {
    return sites;
  }
  return sites;
};

// Resets sandbox site configs back to the original seed instances
export const resetSandboxSites = () => {
  const seeded = INITIAL_SANDBOX_SITES.map((s) => structuredClone(s));
  writeSandboxSites(seeded);
  return seeded;
};

// Reads persisted sandbox stock items from localStorage
const readSandboxStockItems = () => {
  try {
    const raw = localStorage.getItem(SANDBOX_STOCK_ITEMS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    return [];
  }
  return [];
};

// Persists sandbox stock items to localStorage
const writeSandboxStockItems = (items) => {
  try {
    localStorage.setItem(SANDBOX_STOCK_ITEMS_KEY, JSON.stringify(items));
  } catch {
    return items;
  }
  return items;
};

// Parses query parameters from both Axios config.params and URL search string
const getQueryParams = (config, rawUrl) => {
  const urlSearch = rawUrl.includes('?') ? Object.fromEntries(new URLSearchParams(rawUrl.split('?')[1])) : {};
  return { ...urlSearch, ...(config.params || {}) };
};

const COLLECTION_ROUTE_MAP = {
  '/products': 'products',
  '/store-products': 'store_products',
  '/plexi-products': 'plexi_products',
  '/items': 'items',
};

// Normalizes a sandbox stock item into the dashboard view shape
const toSandboxStockView = (item) => {
  const quantity = Number(item.quantity) || 0;
  const reorderLevel = Number(item.reorderLevel) || 0;
  const avgCost = Number(item.avgCost) || 0;
  return {
    ...item,
    quantity,
    reorderLevel,
    avgCost,
    stockValue: Math.round(Math.max(0, quantity) * avgCost * 100) / 100,
    isActive: item.isActive !== false,
    isLow: reorderLevel > 0 && quantity <= reorderLevel,
    fromPurchases: 0,
    byHand: quantity,
    linkedCount: Number(item.linkedCount) || 0,
  };
};

// Wraps a JSON payload into an Axios-compatible response object
const okResponse = (config, data, status = 200) => ({
  data,
  status,
  statusText: status === 201 ? 'Created' : 'OK',
  headers: { 'content-type': 'application/json' },
  config,
  request: {},
});

// Creates an Axios-compatible error object for sandbox validation failures
const errorResponse = (config, status, message) => {
  const err = new Error(message);
  err.config = config;
  err.response = {
    status,
    statusText: 'Error',
    data: { status: 'error', message },
    headers: { 'content-type': 'application/json' },
    config,
  };
  return Promise.reject(err);
};

// Safely parses request body data from Axios config
const parseBody = (data) => {
  if (!data) return {};
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return {};
    }
  }
  return data;
};

// Converts an uploaded File object to a base64 Data URL for sandbox previewing
const fileToDataUrl = (file) =>
  new Promise((resolve) => {
    if (!(file instanceof Blob)) {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });

const SANDBOX_OBJECT_ENDPOINTS = new Set([
  '/settings/site-config',
  '/site-config',
  '/settings/smtp',
  '/settings/imap',
  '/settings/r2-storage',
  '/settings/plexivia-sync',
  '/settings/tiktok-pixel',
  '/settings/google-analytics',
  '/settings/templates',
  '/cms-content',
  '/styles',
  '/courier/pathao/config',
  '/courier/pathao/webhook/config',
  '/courier/redx/config',
  '/capi-events/one-time-drip/status',
]);

// Draws a rounded rectangle path on a 2D canvas context
const roundRectPath = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Loads an image URL into an HTMLImageElement for canvas drawing
const loadCanvasImage = (src) =>
  new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

// Generates a 900x1200 PNG invoice Blob matching surokkhaOrderInvoice.js for sandbox/demo downloads
const renderSandboxInvoicePng = (order) =>
  new Promise(async (resolve) => {
    const items = Array.isArray(order.items) ? order.items.slice(0, 7) : [];
    const width = 900;
    const height = 1200;

    const sites = readSandboxSites();
    const matchedSite =
      sites.find(
        (s) =>
          s.slug === order.siteSlug ||
          s.name === order.siteName ||
          (s.orderPrefix && String(order.orderNumber || '').toUpperCase().startsWith(String(s.orderPrefix).toUpperCase()))
      ) || sites[0];
    const contactPhone = matchedSite?.contact?.phone || '01600905774';
    const contactEmail = matchedSite?.contact?.email || (matchedSite?.domain ? `support@${matchedSite.domain}` : '');
    const siteDomain = matchedSite?.domain || '';

    const siteSlug = String(matchedSite?.slug || order.siteSlug || '').toLowerCase();
    const collectionName = String(matchedSite?.catalogCollection || '').toLowerCase();
    const logoSrc =
      siteSlug === 'sst' || collectionName === 'store_products'
        ? surokkhaStoreLogo
        : siteSlug === 'kkt' || collectionName === 'kawaii_products'
          ? plexiviaLogo
          : surokkhaLogo;
    const logoImg = await loadCanvasImage(logoSrc);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(new Blob([], { type: 'image/png' }));
      return;
    }

    const maroon = '#4a0d22';
    const maroon2 = '#6b1530';
    const crimson = '#c0264b';
    const blush = '#fbf1f4';
    const line = '#ecdde2';
    const ink = 'rgba(0, 0, 0, 0.9)';
    const muted = 'rgba(0, 0, 0, 0.9)';
    const isPaid = String(order.paymentStatus || '').toLowerCase() === 'paid';
    const subtotal = Number(order.totals?.subtotal ?? order.totalAmount ?? 0);
    const delivery = Number(order.totals?.deliveryCharge ?? order.totals?.shippingFee ?? 0);
    const total = Number(order.totalAmount ?? 0);
    const itemCount = items.reduce((s, i) => s + Number(i.quantity || 1), 0);
    const fmt = (n) => `৳${Number(n || 0).toLocaleString('en-US')}`;
    const fmtDate = (v) => new Date(v || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);

    const topGrad = ctx.createLinearGradient(0, 0, width, 0);
    topGrad.addColorStop(0, maroon);
    topGrad.addColorStop(1, crimson);
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, width, 8);

    if (logoImg && logoImg.naturalHeight > 0) {
      const targetH = 54;
      const targetW = (logoImg.naturalWidth / logoImg.naturalHeight) * targetH;
      ctx.drawImage(logoImg, 56, 38, targetW, targetH);
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = maroon;
      ctx.font = 'bold 26px sans-serif';
      ctx.fillText(String(order.siteName || 'SUROKKHA').toUpperCase(), 56, 76);
    }

    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.font = '13px sans-serif';
    ctx.fillText('North Mugda Para', 56, 114);
    ctx.fillText('Dhaka 1214', 56, 133);
    ctx.fillStyle = ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText(contactPhone, 56, 152);
    ctx.fillStyle = muted;
    ctx.font = '13px sans-serif';
    ctx.fillText(contactEmail, 56, 171);

    ctx.textAlign = 'right';
    ctx.fillStyle = crimson;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('INVOICE', 844, 60);
    ctx.fillStyle = maroon;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(`#${order.orderNumber || order.id}`, 844, 94);
    ctx.fillStyle = muted;
    ctx.font = '14px sans-serif';
    ctx.fillText(`Issued ${fmtDate()}`, 844, 122);
    ctx.fillText(`Ordered ${fmtDate(order.createdAt)}`, 844, 144);

    ctx.fillStyle = blush;
    roundRectPath(ctx, 56, 204, 436, 162, 14);
    ctx.fill();
    roundRectPath(ctx, 512, 204, 332, 162, 14);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = crimson;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('DELIVER TO', 78, 232);
    ctx.fillText('ORDER DETAILS', 534, 232);

    ctx.fillStyle = ink;
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(order.billingInfo?.fullName || order.customerName || 'Guest Customer', 78, 262);
    ctx.fillStyle = muted;
    ctx.font = '15px sans-serif';
    ctx.fillText(order.billingInfo?.phone || 'N/A', 78, 288);
    ctx.fillStyle = ink;
    ctx.fillText(String(order.billingInfo?.address || 'Bangladesh').slice(0, 44), 78, 320);

    ctx.fillStyle = muted;
    ctx.fillText('Payment', 534, 266);
    ctx.fillText('Items', 534, 298);
    ctx.fillText('Source', 534, 330);

    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('Cash on Delivery', 822, 266);
    ctx.fillText(`${itemCount} ${itemCount === 1 ? 'item' : 'items'}`, 822, 298);
    ctx.fillText(order.isCustomOrder ? 'Custom order' : 'Online order', 822, 330);

    const tableHeaderY = 414;
    const itemsStartY = tableHeaderY + 38;
    const rowHeight = 50;

    ctx.textAlign = 'left';
    ctx.fillStyle = muted;
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('PRODUCT', 56, tableHeaderY);
    ctx.textAlign = 'center';
    ctx.fillText('QTY', 530, tableHeaderY);
    ctx.textAlign = 'right';
    ctx.fillText('UNIT PRICE', 685, tableHeaderY);
    ctx.fillText('TOTAL', 844, tableHeaderY);
    ctx.strokeStyle = maroon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, tableHeaderY + 14);
    ctx.lineTo(844, tableHeaderY + 14);
    ctx.stroke();

    items.forEach((item, idx) => {
      const y = itemsStartY + idx * rowHeight;
      const qty = Number(item.quantity || 1);
      const unit = Number(item.price ?? item.unitPrice ?? 0);
      const sub = Number(item.total ?? item.subtotal ?? unit * qty);
      ctx.textAlign = 'left';
      ctx.fillStyle = ink;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(String(item.title || item.name || 'Item').slice(0, 40), 56, y + 22);
      ctx.textAlign = 'center';
      ctx.font = '16px sans-serif';
      ctx.fillText(String(qty), 530, y + 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = muted;
      ctx.fillText(fmt(unit), 685, y + 22);
      ctx.fillStyle = ink;
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText(fmt(sub), 844, y + 22);
      ctx.strokeStyle = line;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(56, y + 42);
      ctx.lineTo(844, y + 42);
      ctx.stroke();
    });

    const bottomY = itemsStartY + Math.max(1, items.length) * rowHeight + 28;
    const boxGrad = ctx.createLinearGradient(56, bottomY, 436, bottomY + 144);
    boxGrad.addColorStop(0, maroon);
    boxGrad.addColorStop(1, maroon2);
    ctx.fillStyle = boxGrad;
    roundRectPath(ctx, 56, bottomY, 380, 144, 14);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(isPaid ? 'PAYMENT RECEIVED' : 'COLLECT ON DELIVERY', 80, bottomY + 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(isPaid ? 'Paid' : fmt(total), 80, bottomY + 82);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '14px sans-serif';
    ctx.fillText(isPaid ? 'Cash on Delivery · nothing to collect' : 'Courier: collect this exact amount in cash', 80, bottomY + 114);

    ctx.fillStyle = muted;
    ctx.font = '15px sans-serif';
    ctx.fillText('Subtotal', 466, bottomY + 28);
    ctx.fillText('Delivery fee', 466, bottomY + 58);
    ctx.textAlign = 'right';
    ctx.fillStyle = ink;
    ctx.fillText(fmt(subtotal), 844, bottomY + 28);
    ctx.fillText(fmt(delivery), 844, bottomY + 58);

    ctx.strokeStyle = maroon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(466, bottomY + 100);
    ctx.lineTo(844, bottomY + 100);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = maroon;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('Grand total', 466, bottomY + 132);
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(fmt(total), 844, bottomY + 134);

    const noteY = bottomY + 174;
    ctx.setLineDash([6, 5]);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    roundRectPath(ctx, 56, noteY, 788, 54, 12);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('Packed with care.', 80, noteY + 32);
    ctx.fillStyle = muted;
    ctx.font = '14px sans-serif';
    ctx.fillText('Sturdy sealed packaging so your order arrives intact.', 212, noteY + 32);

    const footerY = 1048;
    ctx.fillStyle = blush;
    ctx.fillRect(0, footerY, width, height - footerY);
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, footerY);
    ctx.lineTo(width, footerY);
    ctx.stroke();

    ctx.fillStyle = maroon;
    ctx.font = 'bold 21px Inter, system-ui, sans-serif';
    ctx.fillText(`Thank you for choosing ${order.siteName || 'Surokkha Shop'}`, 56, footerY + 60);
    ctx.fillStyle = muted;
    ctx.font = '14px sans-serif';
    ctx.fillText(`WhatsApp ${contactPhone} · ${contactEmail} · ${siteDomain}`, 56, footerY + 92);

    const qrX = 760;
    const qrY = footerY + 26;
    const cell = 6;
    ctx.fillStyle = maroon;
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 14; c++) {
        const isFinder = (r < 4 && c < 4) || (r < 4 && c > 9) || (r > 9 && c < 4);
        if (isFinder || ((r * 7 + c * 13) % 3 === 0)) {
          ctx.fillRect(qrX + c * cell, qrY + r * cell, cell - 1, cell - 1);
        }
      }
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = muted;
    ctx.font = '11px sans-serif';
    ctx.fillText('Chat with us', qrX + 42, footerY + 126);

    canvas.toBlob((blob) => resolve(blob || new Blob([], { type: 'image/png' })), 'image/png');
  });

// Computes net product selling amount for a sandbox order excluding shipping and after discounts
const getSandboxOrderProductAmount = (order) => {
  const totalAmount = Number(order?.totals?.total ?? order?.totalAmount ?? 0) || 0;
  const shippingFee = Number(order?.totals?.shippingFee ?? order?.totals?.deliveryCharge ?? order?.shippingTotalAmount ?? order?.shippingFee ?? 0) || 0;
  const discount = Number(order?.discountTotalAmount ?? order?.totals?.discount ?? 0) || 0;
  if (order?.totals?.subtotal != null) {
    return Math.max(0, Number(order.totals.subtotal) - discount);
  }
  if (order?.subtotal != null) {
    return Math.max(0, Number(order.subtotal) - discount);
  }
  return Math.max(0, totalAmount - shippingFee);
};

// Intercepts and fulfills API requests locally when running in sandbox/demo mode
export const handleSandboxApiRequest = async (config) => {
  const method = String(config.method || 'get').toLowerCase();
  const rawUrl = String(config.url || '');
  const pathname = rawUrl.split('?')[0].replace(/^\/api\/v[12]/, '');

  if (method === 'post' && pathname === '/auth/login') {
    const body = parseBody(config.data);
    const email = String(body.email || '').trim() || SANDBOX_USER_DEFAULT.email;
    const user = {
      ...SANDBOX_USER_DEFAULT,
      email,
    };
    const accessToken = buildSandboxJwt({ sub: user.id, role: user.role, email });
    const refreshToken = buildSandboxJwt({ sub: user.id, type: 'refresh' });
    return okResponse(config, {
      status: 'success',
      data: { user, accessToken, refreshToken },
    });
  }

  if (method === 'post' && pathname === '/auth/logout') {
    return okResponse(config, { status: 'success' });
  }

  if (method === 'get' && pathname === '/users/me') {
    let stored = SANDBOX_USER_DEFAULT;
    try {
      const parsed = JSON.parse(localStorage.getItem('user') || 'null');
      if (parsed) stored = { ...SANDBOX_USER_DEFAULT, ...parsed };
    } catch {
      stored = SANDBOX_USER_DEFAULT;
    }
    return okResponse(config, { status: 'success', data: stored });
  }

  if (method === 'put' && pathname === '/users/me') {
    const body = parseBody(config.data);
    let stored = SANDBOX_USER_DEFAULT;
    try {
      const parsed = JSON.parse(localStorage.getItem('user') || 'null');
      if (parsed) stored = { ...SANDBOX_USER_DEFAULT, ...parsed };
    } catch {
      stored = SANDBOX_USER_DEFAULT;
    }
    const nextPrefs =
      body.preferences && typeof body.preferences === 'object'
        ? { ...(stored.preferences || {}), ...body.preferences }
        : stored.preferences;
    const updated = {
      ...stored,
      ...(body.firstName !== undefined ? { firstName: String(body.firstName).trim() } : {}),
      ...(body.lastName !== undefined ? { lastName: String(body.lastName).trim() } : {}),
      ...(body.preferredName !== undefined ? { preferredName: String(body.preferredName).trim() } : {}),
      ...(body.phone !== undefined ? { phone: String(body.phone).trim() } : {}),
      ...(body.address !== undefined ? { address: String(body.address).trim() } : {}),
      ...(body.website !== undefined ? { website: String(body.website).trim() } : {}),
      preferences: nextPrefs,
    };
    try {
      localStorage.setItem('user', JSON.stringify(updated));
    } catch {
      return okResponse(config, { status: 'success', data: updated });
    }
    return okResponse(config, { status: 'success', data: updated });
  }

  const isStorefrontRoot = pathname === '/site-configs' || pathname === '/storefronts';

  if (isStorefrontRoot && method === 'get') {
    return okResponse(config, { status: 'success', data: readSandboxSites() });
  }

  if (isStorefrontRoot && method === 'post') {
    const body = parseBody(config.data);
    const sites = readSandboxSites();
    const name = String(body.name || '').trim();
    const domain = toCleanDomain(body.domain);
    const slug = toSlug(body.slug || name || domain);
    if (!name) return errorResponse(config, 400, 'Site name is required');
    if (!domain) return errorResponse(config, 400, 'A valid domain is required');
    if (sites.some((s) => s.slug === slug)) {
      return errorResponse(config, 409, `Slug "${slug}" already exists in SiteConfigModel`);
    }
    if (sites.some((s) => s.domain === domain)) {
      return errorResponse(config, 409, `Domain "${domain}" already exists`);
    }
    const prefix = String(body.orderPrefix || slug.slice(0, 2)).trim().toUpperCase() || 'ST';
    const dbName = String(body.instance?.dbName || `surokkha_${slug.replace(/-/g, '_')}`);
    const created = {
      _id: `sandbox-site-${Date.now()}`,
      slug,
      name,
      domain,
      sourceType: body.sourceType || 'White Label',
      catalogCollection: ['products', 'store_products', 'plexi_products', 'items'].includes(body.catalogCollection)
        ? body.catalogCollection
        : 'items',
      status: body.status === 'inactive' ? 'inactive' : 'active',
      orderPrefix: prefix,
      branding: { primaryLogo: '', darkLogo: '', favicon: '' },
      contact: {
        email: body.contact?.email || `support@${domain}`,
        phone: body.contact?.phone || '+880 1700-000000',
        whatsappNumber: body.contact?.whatsappNumber || '8801700000000',
        whatsappDefaultMessage: '',
        address: '',
        facebookUrl: `https://facebook.com/${slug}`,
        instagramUrl: '',
      },
      theme: {
        colors: {
          bgDark: '#0c1618',
          surface: '#122225',
          card: '#15272b',
          border: '#1e373d',
          borderLight: '#284a52',
          primary: '#58c1c3',
          accent: '#97cc6f',
          text: '#f5f7f7',
          muted: '#94afb5',
        },
        fontSans: 'Plus Jakarta Sans',
        fontDisplay: 'Space Grotesk',
        themeColor: '#0c1618',
      },
      cms: {
        announcement: `Welcome to ${name} — Discreet nationwide delivery`,
        promoMessages: [],
        copyright: `© 2026 ${name}. All rights reserved.`,
        about: `Official online storefront for ${name}.`,
      },
      slides: [
        {
          title: `Welcome to ${name} — Authentic Daily Essentials`,
          subtitle: 'Curated essentials delivered quickly across Bangladesh.',
          badge: 'New Storefront',
          image: `https://cdn.${domain}/banners/hero.webp`,
          ctaText: 'Shop Now',
          ctaLink: '/products',
        },
      ],
      seo: {
        title: `${name} | Official Online Store`,
        keywords: `${slug}, online store`,
        description: `Shop authentic products online from ${name} (${domain}).`,
        ogTitle: name,
        ogDescription: `Official online store for ${name}.`,
        ogImage: '',
        canonicalBaseUrl: `https://${domain}`,
        robotsDirective: 'index, follow',
      },
      pixel: {
        pixelId: '',
        oldPixelId: '',
        accessToken: '',
        testEventCode: '',
        tiktokPixelId: '',
        enabled: false,
      },
      instance: {
        dbName,
        apiBaseUrl: String(body.instance?.apiBaseUrl || `https://api.${domain}`).trim(),
        accountingSync: body.instance?.accountingSync || 'realtime',
        catalogRef: String(body.instance?.catalogRef || `Isolated database (${dbName}) connected to Central HQ Accounting.`),
      },
      telemetry: {
        capi24hSent: 0,
        capi24hFailed: 0,
        emq: 'New',
        catalogMatchText: 'New isolated instance · Ready for Pixel & Catalog binding',
      },
    };
    const next = [...sites, created];
    writeSandboxSites(next);
    return okResponse(config, { status: 'success', data: created }, 201);
  }

  const pixelTestMatch = pathname.match(/^\/(?:site-configs|storefronts)\/([^/]+)\/pixel\/test$/);
  if (pixelTestMatch && method === 'post') {
    const id = pixelTestMatch[1];
    const body = parseBody(config.data);
    const sites = readSandboxSites();
    const target = sites.find((s) => s._id === id || s.slug === id);
    if (!target) return errorResponse(config, 404, 'Storefront not found');
    const pixelId = String(body.pixelId || target.pixel?.pixelId || '').trim();
    const testCode = String(body.testEventCode ?? target.pixel?.testEventCode ?? '').trim();
    return okResponse(config, {
      status: 'success',
      message: 'Sandbox Meta CAPI connection verified.',
      data: {
        pixelId,
        eventsReceived: 1,
        fbtraceId: 'SANDBOX_TRACE_OK',
        verifiedAt: new Date().toISOString(),
        mode: testCode ? `TEST (${testCode})` : 'LIVE_PRODUCTION',
      },
    });
  }

  const uploadMatch = pathname.match(/^\/(?:site-configs|storefronts)\/([^/]+)\/upload$/);
  if (uploadMatch && method === 'post') {
    const id = uploadMatch[1];
    const sites = readSandboxSites();
    const target = sites.find((s) => s._id === id || s.slug === id);
    if (!target) return errorResponse(config, 404, 'Site config not found');
    const file = config.data instanceof FormData ? config.data.get('file') : null;
    const dataUrl = await fileToDataUrl(file);
    return okResponse(config, { status: 'success', url: dataUrl, data: target });
  }

  if (pathname === '/images/upload' && method === 'post') {
    const file = config.data instanceof FormData ? config.data.get('image') || config.data.get('file') : null;
    const dataUrl = await fileToDataUrl(file);
    return okResponse(config, {
      status: 'success',
      imageUrl: dataUrl,
      data: { imageUrl: dataUrl, thumbnailUrl: dataUrl },
    });
  }

  const statusMatch = pathname.match(/^\/(?:site-configs|storefronts)\/([^/]+)\/status$/);
  if (statusMatch && method === 'patch') {
    const id = statusMatch[1];
    const body = parseBody(config.data);
    const sites = readSandboxSites();
    const idx = sites.findIndex((s) => s._id === id || s.slug === id);
    if (idx === -1) return errorResponse(config, 404, 'Site config not found');
    const nextStatus =
      body.status === 'active' || body.status === 'inactive'
        ? body.status
        : sites[idx].status === 'active'
          ? 'inactive'
          : 'active';
    sites[idx] = { ...sites[idx], status: nextStatus };
    writeSandboxSites(sites);
    return okResponse(config, { status: 'success', data: sites[idx] });
  }

  const detailMatch = pathname.match(/^\/(?:site-configs|storefronts)\/([^/]+)$/);
  if (detailMatch) {
    const id = detailMatch[1];
    const sites = readSandboxSites();
    const idx = sites.findIndex((s) => s._id === id || s.slug === id);
    if (idx === -1) return errorResponse(config, 404, 'Site config not found');
    if (method === 'get') {
      return okResponse(config, { status: 'success', data: sites[idx] });
    }
    if (method === 'put') {
      const body = parseBody(config.data);
      const current = sites[idx];
      const updated = {
        ...current,
        ...body,
        domain: body.domain ? toCleanDomain(body.domain) : current.domain,
        branding: { ...current.branding, ...(body.branding || {}) },
        contact: { ...current.contact, ...(body.contact || {}) },
        theme: {
          ...current.theme,
          ...(body.theme || {}),
          colors: { ...current.theme?.colors, ...(body.theme?.colors || {}) },
        },
        cms: { ...current.cms, ...(body.cms || {}) },
        seo: { ...current.seo, ...(body.seo || {}) },
        pixel: { ...current.pixel, ...(body.pixel || {}) },
        instance: { ...current.instance, ...(body.instance || {}) },
        slides: Array.isArray(body.slides) ? body.slides : current.slides,
      };
      sites[idx] = updated;
      writeSandboxSites(sites);
      return okResponse(config, { status: 'success', data: updated });
    }
    if (method === 'delete') {
      const removed = sites.splice(idx, 1)[0];
      writeSandboxSites(sites);
      return okResponse(config, { status: 'success', data: removed });
    }
  }

  if (pathname === '/webmail/unread-count') {
    return okResponse(config, { status: 'success', data: { unreadCount: 3 } });
  }

  if (pathname === '/logs/notifications') {
    return okResponse(config, { status: 'success', data: [], unreadCount: 0 });
  }

  if (pathname === '/logs/mark-read') {
    return okResponse(config, { status: 'success', data: [] });
  }

  if (pathname === '/courier/providers') {
    return okResponse(config, { status: 'success', data: { couriers: [], enabledCouriers: ['pathao'] } });
  }

  if (pathname === '/settings/business') {
    const body = method === 'put' || method === 'patch' ? parseBody(config.data) : {};
    return okResponse(config, {
      status: 'success',
      data: {
        webmailForwardEmails: Array.isArray(body.webmailForwardEmails) ? body.webmailForwardEmails : [],
        webmailMailbox: 'support@surokkha.shop',
      },
    });
  }

  if (SANDBOX_OBJECT_ENDPOINTS.has(pathname)) {
    return okResponse(config, { status: 'success', data: {} });
  }

  if (pathname === '/users' && method === 'get') {
    return okResponse(config, {
      status: 'success',
      data: [
        {
          _id: 'sandbox-owner-01',
          name: 'Sandbox Owner',
          email: 'demo@surokkha.test',
          role: 'Owner',
          status: 'active',
        },
      ],
    });
  }

  if (pathname === '/dash/assets' && method === 'get') {
    return okResponse(config, { status: 'success', data: readSandboxDashAssets() });
  }

  if (pathname === '/dash/assets/upload-slot' && method === 'post') {
    const form = config.data;
    const file = form instanceof FormData ? form.get('file') : null;
    const rawTarget = form instanceof FormData ? String(form.get('targetFilename') || form.get('slotKey') || 'asset.webp') : 'asset.webp';
    const filename = rawTarget.trim() || 'asset.webp';
    const dataUrl = await fileToDataUrl(file);
    const asset = {
      filename,
      relativePath: `/uploads/assets/${filename}`,
      url: dataUrl,
      size: file?.size || 1024,
      sizeFormatted: `${Math.max(1, Math.round((file?.size || 1024) / 1024))} KB`,
      updatedAt: new Date().toISOString(),
    };
    const next = readSandboxDashAssets().filter((a) => String(a.filename || '').toLowerCase() !== filename.toLowerCase());
    next.unshift(asset);
    writeSandboxDashAssets(next);
    return okResponse(config, { status: 'success', message: `Saved as ${filename}`, data: asset });
  }

  if (pathname.startsWith('/dash/assets/') && method === 'delete') {
    const filename = decodeURIComponent(pathname.slice('/dash/assets/'.length));
    const next = readSandboxDashAssets().filter((a) => String(a.filename || '').toLowerCase() !== filename.toLowerCase());
    writeSandboxDashAssets(next);
    return okResponse(config, { status: 'success', message: `Asset "${filename}" deleted` });
  }

  if (pathname === '/dashboard/orders/daily' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const OFFSET_MS = 6 * 60 * 60 * 1000;
    const DAY_MS = 24 * 60 * 60 * 1000;
    const bdNow = new Date(Date.now() + OFFSET_MS);
    const todayMs = Date.UTC(bdNow.getUTCFullYear(), bdNow.getUTCMonth(), bdNow.getUTCDate());
    const range = String(q.range || '').trim();
    let startMs;
    let endMs;

    if (range === 'month') {
      const monthStartMs = Date.UTC(bdNow.getUTCFullYear(), bdNow.getUTCMonth(), 1);
      if (bdNow.getUTCDate() < 7) {
        startMs = monthStartMs - 4 * DAY_MS;
        endMs = todayMs + 3 * DAY_MS;
      } else {
        startMs = monthStartMs;
        endMs = todayMs;
      }
    } else {
      const rangeDaysMap = {
        today: 1,
        '7days': 7,
        '30days': 30,
        '3months': 90,
      };
      const parsedDays = rangeDaysMap[range] || Math.min(366, Math.max(1, parseInt(q.days || '30', 10) || 30));
      endMs = todayMs;
      startMs = todayMs - (parsedDays - 1) * DAY_MS;
    }

    const rows = [];
    for (let t = startMs; t <= endMs; t += DAY_MS) {
      const date = new Date(t).toISOString().slice(0, 10);
      if (t > todayMs) {
        rows.push({
          date,
          isFuture: true,
          count: null,
          placed: null,
          delivered: null,
          orderAmount: null,
          paidAmount: null,
          completedAmount: null,
        });
      } else {
        const dayIndex = Math.floor(t / DAY_MS);
        const seed = Math.abs((dayIndex * 1103515245 + 12345) % 2147483648);
        const placed = 6 + (seed % 18);
        const delivered = Math.max(1, Math.round(placed * (0.55 + ((seed >> 4) % 30) / 100)));
        const avgTicket = 850 + ((seed >> 8) % 650);
        const orderAmount = placed * avgTicket;
        const paidAmount = Math.round(orderAmount * (0.72 + ((seed >> 12) % 20) / 100));
        const completedAmount = Math.round(delivered * avgTicket * (0.9 + ((seed >> 16) % 10) / 100));
        rows.push({
          date,
          isFuture: false,
          count: placed,
          placed,
          delivered,
          orderAmount,
          paidAmount,
          completedAmount,
        });
      }
    }

    return okResponse(config, {
      status: 'success',
      data: rows,
    });
  }

  if (pathname === '/dashboard/orders/status-distribution' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const store = getDemoStore();
    const orderType = String(q.orderType || '').toLowerCase();
    const filtered = store.orders.filter((o) => {
      const isFake = String(o.status || '').toLowerCase() === 'fake';
      if (!o.active && !isFake) return false;
      if (orderType === 'lead') return Boolean(o.isLead);
      if (o.isLead) return false;
      if (orderType === 'custom') return Boolean(o.isCustomOrder || o.orderType === 'custom');
      if (orderType === 'instore') return o.orderType === 'instore';
      if (orderType === 'online' || orderType === 'regular') {
        return !o.isCustomOrder && o.orderType !== 'custom' && o.orderType !== 'instore';
      }
      return true;
    });
    const statusCounts = {};
    const statusAmounts = {};
    for (const o of filtered) {
      const st = String(o.status || 'pending').toLowerCase();
      statusCounts[st] = (statusCounts[st] || 0) + 1;
      statusAmounts[st] = (statusAmounts[st] || 0) + getSandboxOrderProductAmount(o);
    }
    return okResponse(config, {
      status: 'success',
      data: { statusCounts, statusAmounts },
    });
  }

  if (pathname === '/dashboard/kpi' || pathname.includes('/kpi')) {
    const store = getDemoStore();
    const completed = store.orders.filter((o) => o.active !== false && o.status === 'completed');
    const sales = completed.reduce((sum, o) => sum + getSandboxOrderProductAmount(o), 0);
    return okResponse(config, {
      status: 'success',
      data: {
        sales,
        completedOrders: completed.length,
        aov: completed.length ? Math.round(sales / completed.length) : 0,
        members: store.customers.length,
        trends: { sales: '12.4', orders: '8.2', aov: '4.1', members: '6.5' },
      },
    });
  }

  const matchedCollectionPrefix = Object.keys(COLLECTION_ROUTE_MAP).find(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (matchedCollectionPrefix) {
    const collectionKey = COLLECTION_ROUTE_MAP[matchedCollectionPrefix];
    const store = getDemoStore();
    const list = store.collections[collectionKey];
    const subId = pathname === matchedCollectionPrefix ? '' : pathname.slice(matchedCollectionPrefix.length + 1);

    if (!subId && method === 'get') {
      const q = getQueryParams(config, rawUrl);
      const limit = Math.max(1, parseInt(q.limit || '15', 10) || 15);
      const skip = q.skip !== undefined ? Math.max(0, parseInt(q.skip || '0', 10) || 0) : (Math.max(1, parseInt(q.page || '1', 10) || 1) - 1) * limit;
      const page = Math.floor(skip / limit) + 1;
      const search = String(q.search || q.q || '').trim().toLowerCase();
      const status = String(q.status || '').trim().toLowerCase();
      const catFilter = String(q.category || '').trim().toLowerCase();
      const brandFilter = String(q.brand || '').trim().toLowerCase();
      const stockStatus = String(q.stockStatus || '').trim().toLowerCase();
      const filtered = list.filter((p) => {
        if (status && status !== 'all' && String(p.status || '').toLowerCase() !== status) return false;
        if (catFilter && String(p.category?.name || '').toLowerCase() !== catFilter && String(p.category?.slug || '').toLowerCase() !== catFilter) return false;
        if (brandFilter && !(p.brand || []).some((b) => String(b).toLowerCase() === brandFilter)) return false;
        if (stockStatus && String(p.stockStatus || '').toLowerCase() !== stockStatus) return false;
        if (search && !`${p.title} ${p.sku} ${p.category?.name || ''}`.toLowerCase().includes(search)) return false;
        return true;
      });
      const sortParam = String(q.sort || '').trim().toLowerCase();
      const sorted = [...filtered].sort((a, b) => {
        const sellA = Number(a.offerPrice > 0 ? a.offerPrice : a.price) || 0;
        const sellB = Number(b.offerPrice > 0 ? b.offerPrice : b.price) || 0;
        if (sortParam === 'price-asc') return sellA - sellB;
        if (sortParam === 'price-desc') return sellB - sellA;
        if (sortParam === 'name-asc') return String(a.title || a.name || '').localeCompare(String(b.title || b.name || ''));
        if (sortParam === 'best-selling') return (Number(b.sold || 0) - Number(a.sold || 0));
        return 0;
      });
      const total = sorted.length;
      const sliced = sorted.slice(skip, skip + limit);
      return okResponse(config, {
        status: 'success',
        data: sliced,
        products: sliced,
        items: sliced,
        pagination: { total, total_products: total, page, current_page: page, limit, totalPages: Math.max(1, Math.ceil(total / limit)), total_pages: Math.max(1, Math.ceil(total / limit)) },
      });
    }

    if (!subId && method === 'post') {
      const body = parseBody(config.data);
      const now = new Date().toISOString();
      const created = {
        ...body,
        _id: `sbx-${collectionKey}-${Date.now()}`,
        id: `sbx-${collectionKey}-${Date.now()}`,
        createdAt: now,
        updatedAt: now,
      };
      list.unshift(created);
      return okResponse(config, { status: 'success', data: created }, 201);
    }

    if (subId && method === 'get') {
      const found = list.find((p) => p.id === subId || p._id === subId || p.slug === subId);
      if (!found) return errorResponse(config, 404, 'Product not found.');
      return okResponse(config, { status: 'success', data: found });
    }

    if (subId && method === 'put') {
      const body = parseBody(config.data);
      const idx = list.findIndex((p) => p.id === subId || p._id === subId);
      if (idx === -1) return errorResponse(config, 404, 'Product not found.');
      list[idx] = { ...list[idx], ...body, updatedAt: new Date().toISOString() };
      return okResponse(config, { status: 'success', data: list[idx] });
    }

    if (subId && method === 'delete') {
      const idx = list.findIndex((p) => p.id === subId || p._id === subId);
      if (idx !== -1) list.splice(idx, 1);
      return okResponse(config, { status: 'success', message: 'Deleted' });
    }
  }

  if (pathname === '/categories' && method === 'get') {
    return okResponse(config, { status: 'success', data: getDemoStore().categories });
  }

  if (pathname === '/categories' && method === 'post') {
    const body = parseBody(config.data);
    const store = getDemoStore();
    const created = {
      _id: `cat-${Date.now()}`,
      id: `cat-${Date.now()}`,
      did: `CAT-${String(store.categories.length + 1).padStart(3, '0')}`,
      name: String(body.name || 'New Category'),
      slug: toSlug(body.slug || body.name || 'category'),
      description: String(body.description || ''),
      imageUrl: 'https://picsum.photos/seed/cat-new/300/300',
      parent: body.parent || null,
    };
    store.categories.push(created);
    return okResponse(config, { status: 'success', data: created }, 201);
  }

  if (pathname.startsWith('/categories/') && method === 'delete') {
    const did = pathname.slice('/categories/'.length);
    const store = getDemoStore();
    store.categories = store.categories.filter((c) => c.did !== did && c._id !== did && c.id !== did);
    return okResponse(config, { status: 'success', message: 'Deleted' });
  }

  if (pathname === '/brands' && method === 'get') {
    return okResponse(config, { status: 'success', data: getDemoStore().brands });
  }

  if (pathname === '/orders/status-counts' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const store = getDemoStore();
    const isCustom = q.orderType === 'custom';
    const base = store.orders.filter((o) => o.active && (isCustom ? o.isCustomOrder : !o.isCustomOrder));
    const counts = { all: base.length };
    for (const o of base) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return okResponse(config, { status: 'success', data: counts });
  }

  if (pathname === '/orders' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const store = getDemoStore();
    const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    const limit = Math.max(1, parseInt(q.limit || '15', 10) || 15);
    const search = String(q.search || '').trim().toLowerCase();
    const statuses = q.status ? String(q.status).toLowerCase().split(',').map((s) => s.trim()).filter(Boolean) : [];
    const paymentStatuses = q.paymentStatus ? String(q.paymentStatus).toLowerCase().split(',').map((s) => s.trim()).filter(Boolean) : [];
    const showTrash = q.active === 'false' || q.active === false;
    const isCustom = q.orderType === 'custom';

    let filtered = store.orders.filter((o) => {
      if (showTrash ? o.active : !o.active) return false;
      if (q.orderType === 'lead' || q.isLead === 'true') {
        if (!o.isLead) return false;
      } else if (o.isLead) {
        return false;
      }
      if (q.orderType === 'custom' && !o.isCustomOrder) return false;
      if (q.orderType === 'instore' && o.orderType !== 'instore') return false;
      if ((!q.orderType || q.orderType === 'regular' || q.orderType === 'online') && (o.isCustomOrder || o.orderType === 'instore')) return false;
      if (statuses.length > 0 && !statuses.includes(String(o.status || '').toLowerCase())) return false;
      if (paymentStatuses.length > 0 && !paymentStatuses.includes(String(o.paymentStatus || '').toLowerCase())) return false;
      if (search) {
        const hay = `${o.orderNumber} ${o.billingInfo?.fullName} ${o.billingInfo?.phone} ${o.orderNotes}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    if (q.sortBy === 'orderNumber') {
      const dir = q.sortDir === 'asc' ? 1 : -1;
      filtered = [...filtered].sort((a, b) => a.orderNumber.localeCompare(b.orderNumber) * dir);
    }

    const total = filtered.length;
    const sliced = filtered.slice((page - 1) * limit, page * limit);
    return okResponse(config, {
      status: 'success',
      data: sliced,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }

  if (pathname === '/orders/new-order' && method === 'post') {
    const body = parseBody(config.data);
    const store = getDemoStore();
    const isCustom = body.orderType === 'custom' || Boolean(body.isCustomOrder);
    const now = new Date().toISOString();
    const orderPrefix = String(body.orderPrefix || readSandboxSites()[0]?.orderPrefix || 'OR').trim().toUpperCase();
    const created = {
      ...body,
      _id: `sbx-ord-${Date.now()}`,
      id: `sbx-ord-${Date.now()}`,
      orderNumber: `${isCustom ? 'CU' : orderPrefix}${1000 + store.orders.length + 1}`,
      orderType: isCustom ? 'custom' : 'regular',
      isCustomOrder: isCustom,
      status: body.status || 'pending',
      paymentStatus: body.paymentStatus || 'pending',
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    store.orders = annotateSandboxReturningCustomers([created, ...store.orders]);
    return okResponse(config, { status: 'success', data: created }, 201);
  }

  if (pathname === '/orders/bulk-update' && method === 'post') {
    const body = parseBody(config.data);
    const ids = new Set(body.ids || []);
    const store = getDemoStore();
    store.orders = annotateSandboxReturningCustomers(
      store.orders.map((o) => {
        if (!ids.has(o._id) && !ids.has(o.id)) return o;
        return {
          ...o,
          ...(body.status ? { status: String(body.status).toLowerCase() } : {}),
          ...(body.paymentStatus ? { paymentStatus: String(body.paymentStatus).toLowerCase() } : {}),
        };
      })
    );
    return okResponse(config, { status: 'success', message: 'Updated' });
  }

  if (pathname === '/orders/bulk-delete' && method === 'post') {
    const body = parseBody(config.data);
    const ids = new Set(body.ids || []);
    const store = getDemoStore();
    store.orders = annotateSandboxReturningCustomers(
      store.orders.map((o) => (ids.has(o._id) || ids.has(o.id) ? { ...o, active: false } : o))
    );
    return okResponse(config, { status: 'success', message: 'Deleted' });
  }

  if (pathname.startsWith('/orders/') && pathname.endsWith('/invoice-image') && method === 'get') {
    const subId = pathname.slice('/orders/'.length, -'/invoice-image'.length);
    const store = getDemoStore();
    const order = store.orders.find((o) => o._id === subId || o.id === subId || o.orderNumber === subId);
    if (!order) return errorResponse(config, 404, 'Order not found.');
    const blob = await renderSandboxInvoicePng(order);
    return {
      data: blob,
      status: 200,
      statusText: 'OK',
      headers: { 'content-type': 'image/png' },
      config,
      request: {},
    };
  }

  if (pathname.startsWith('/orders/') && !pathname.includes('/spam')) {
    const subId = pathname.slice('/orders/'.length).split('/')[0];
    const store = getDemoStore();
    const idx = store.orders.findIndex((o) => o._id === subId || o.id === subId || o.orderNumber === subId);
    if (method === 'get') {
      if (idx === -1) return errorResponse(config, 404, 'Order not found.');
      return okResponse(config, { status: 'success', data: store.orders[idx] });
    }
    if (method === 'put') {
      if (idx === -1) return errorResponse(config, 404, 'Order not found.');
      const body = parseBody(config.data);
      const updated = {
        ...store.orders[idx],
        ...body,
        ...(body.status ? { status: String(body.status).toLowerCase() } : {}),
        ...(body.paymentStatus ? { paymentStatus: String(body.paymentStatus).toLowerCase() } : {}),
        updatedAt: new Date().toISOString(),
      };
      store.orders[idx] = updated;
      store.orders = annotateSandboxReturningCustomers(store.orders);
      return okResponse(config, { status: 'success', data: store.orders[idx] });
    }
    if (method === 'delete') {
      if (idx !== -1) {
        store.orders[idx] = { ...store.orders[idx], active: false };
        store.orders = annotateSandboxReturningCustomers(store.orders);
      }
      return okResponse(config, { status: 'success', message: 'Deleted' });
    }
  }

  if ((pathname === '/customers/lookup' || pathname === '/customers/search') && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const term = String(q.phone || q.q || q.email || '').trim().toLowerCase();
    const store = getDemoStore();
    const matches = store.customers.filter(
      (c) => c.phone.includes(term) || c.fullName.toLowerCase().includes(term) || c.email.toLowerCase().includes(term)
    );
    return okResponse(config, {
      status: 'success',
      data: pathname.endsWith('/lookup') ? matches[0] || null : matches.slice(0, 15),
    });
  }

  if (pathname === '/customers' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const store = getDemoStore();
    const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    const limit = Math.max(1, parseInt(q.limit || '15', 10) || 15);
    const search = String(q.search || '').trim().toLowerCase();
    const filtered = store.customers.filter((c) => {
      if (!search) return true;
      return `${c.fullName} ${c.phone} ${c.email} ${c.did}`.toLowerCase().includes(search);
    });
    const total = filtered.length;
    const sliced = filtered.slice((page - 1) * limit, page * limit);
    return okResponse(config, {
      status: 'success',
      data: sliced,
      pagination: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }

  if (pathname.startsWith('/customers/')) {
    const id = pathname.slice('/customers/'.length);
    const store = getDemoStore();
    const idx = store.customers.findIndex((c) => c._id === id || c.id === id);
    if (method === 'get') {
      if (idx === -1) return errorResponse(config, 404, 'Customer not found.');
      const cust = store.customers[idx];
      const custOrders = store.orders.filter((o) => o.customer?._id === cust._id);
      return okResponse(config, { status: 'success', data: { ...cust, orders: custOrders } });
    }
    if (method === 'delete') {
      if (idx !== -1) store.customers.splice(idx, 1);
      return okResponse(config, { status: 'success', message: 'Deleted' });
    }
  }

  if (pathname === '/members' && method === 'get') {
    const q = getQueryParams(config, rawUrl);
    const store = getDemoStore();
    const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    const limit = Math.max(1, parseInt(q.limit || '20', 10) || 20);
    const search = String(q.q || q.search || '').trim().toLowerCase();
    const filtered = store.members.filter((m) => {
      if (!search) return true;
      return `${m.fullName} ${m.phone} ${m.email} ${m.did}`.toLowerCase().includes(search);
    });
    const total = filtered.length;
    const sliced = filtered.slice((page - 1) * limit, page * limit);
    return okResponse(config, {
      status: 'success',
      data: sliced,
      meta: { total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  }

  if (pathname.startsWith('/members/')) {
    const id = pathname.slice('/members/'.length);
    const store = getDemoStore();
    const idx = store.members.findIndex((m) => m._id === id || m.id === id);
    if (method === 'get') {
      if (idx === -1) return errorResponse(config, 404, 'Member not found.');
      const member = store.members[idx];
      const memberOrders = store.orders.filter((o) => o.billingInfo?.phone === member.phone);
      return okResponse(config, { status: 'success', data: { ...member, orders: memberOrders } });
    }
    if (method === 'put') {
      if (idx === -1) return errorResponse(config, 404, 'Member not found.');
      const body = parseBody(config.data);
      store.members[idx] = { ...store.members[idx], ...body };
      return okResponse(config, { status: 'success', data: store.members[idx] });
    }
    if (method === 'delete') {
      if (idx !== -1) store.members.splice(idx, 1);
      return okResponse(config, { status: 'success', message: 'Deleted' });
    }
  }

  if (pathname === '/stock-items' && method === 'get') {
    const params = config.params || {};
    const search = String(params.search || '').trim().toLowerCase();
    const status = String(params.status || 'active');
    const allRows = readSandboxStockItems().map(toSandboxStockView);
    let rows = allRows.filter((r) => {
      if (status === 'active' && !r.isActive) return false;
      if (status === 'inactive' && r.isActive) return false;
      if (status === 'low' && !(r.isActive && r.isLow)) return false;
      if (search && !`${r.shortName} ${r.name}`.toLowerCase().includes(search)) return false;
      return true;
    });
    rows = rows.sort((a, b) => String(a.shortName || '').localeCompare(String(b.shortName || '')));
    const active = allRows.filter((r) => r.isActive);
    const summary = {
      items: active.length,
      units: active.reduce((s, r) => s + r.quantity, 0),
      value: Math.round(active.reduce((s, r) => s + r.stockValue, 0) * 100) / 100,
      low: active.filter((r) => r.isLow).length,
    };
    return okResponse(config, {
      status: 'success',
      data: rows,
      items: rows,
      summary,
      pagination: { total: rows.length, page: 1, limit: 50, totalPages: 1 },
    });
  }

  if (pathname === '/stock-items' && method === 'post') {
    const body = parseBody(config.data);
    const shortName = String(body.shortName || '').trim().toUpperCase();
    if (!shortName) return errorResponse(config, 400, 'Short name is required.');
    const items = readSandboxStockItems();
    if (items.some((i) => String(i.shortName || '').toUpperCase() === shortName)) {
      return errorResponse(config, 409, `Short name ${shortName} already exists.`);
    }
    const now = new Date().toISOString();
    const created = {
      id: `sbx-stock-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      shortName,
      name: String(body.name || '').trim(),
      unit: String(body.unit || 'pcs').trim() || 'pcs',
      packs: Array.isArray(body.packs) ? body.packs : [],
      quantity: Math.round(Number(body.openingQuantity) || 0),
      avgCost: Number(body.openingCost) || 0,
      lastCost: Number(body.openingCost) || 0,
      reorderLevel: Number(body.reorderLevel) || 0,
      notes: String(body.notes || ''),
      isActive: body.isActive !== false,
      createdAt: now,
      updatedAt: now,
    };
    items.push(created);
    writeSandboxStockItems(items);
    return okResponse(config, { status: 'success', data: toSandboxStockView(created) }, 201);
  }

  if (pathname.startsWith('/stock-items/') && pathname.endsWith('/adjust') && method === 'post') {
    const id = pathname.slice('/stock-items/'.length, -'/adjust'.length);
    const body = parseBody(config.data);
    const items = readSandboxStockItems();
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return errorResponse(config, 404, 'Stock item not found.');
    const nextQty = Math.round(Number(body.quantity) ?? items[idx].quantity);
    items[idx] = { ...items[idx], quantity: nextQty, updatedAt: new Date().toISOString() };
    writeSandboxStockItems(items);
    return okResponse(config, { status: 'success', data: toSandboxStockView(items[idx]) });
  }

  if (pathname.startsWith('/stock-items/') && method === 'put') {
    const id = pathname.slice('/stock-items/'.length);
    const body = parseBody(config.data);
    const items = readSandboxStockItems();
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return errorResponse(config, 404, 'Stock item not found.');
    items[idx] = {
      ...items[idx],
      ...body,
      shortName: body.shortName ? String(body.shortName).trim().toUpperCase() : items[idx].shortName,
      updatedAt: new Date().toISOString(),
    };
    writeSandboxStockItems(items);
    return okResponse(config, { status: 'success', data: toSandboxStockView(items[idx]) });
  }

  if (pathname.startsWith('/stock-items/') && method === 'delete') {
    const id = pathname.slice('/stock-items/'.length);
    const items = readSandboxStockItems().filter((i) => i.id !== id);
    writeSandboxStockItems(items);
    return okResponse(config, { status: 'success', message: 'Deleted' });
  }

  if (pathname === '/accounts/balance') {
    return okResponse(config, {
      status: 'success',
      data: {
        openingBalance: 125000,
        receipts: 482500,
        investmentsTaken: 0,
        billsPaid: 214000,
        investmentReturns: 0,
        totalIn: 482500,
        totalOut: 214000,
        closingBalance: 393500,
        receivable: 42000,
        payable: 18500,
        outstandingInvestment: 0,
        businessAsset: 417000,
        timeline: [],
      },
    });
  }

  if (pathname === '/reports/summary') {
    const store = getDemoStore();
    const completed = store.orders.filter((o) => o.active !== false && o.status === 'completed');
    const totalSales = completed.reduce((sum, o) => sum + getSandboxOrderProductAmount(o), 0);
    const totalOrders = completed.length;
    const totalExpenses = 214000;
    return okResponse(config, {
      status: 'success',
      data: {
        totalSales,
        totalOrders,
        totalExpenses,
        netProfit: totalSales - totalExpenses,
      },
    });
  }

  if (pathname === '/product-analytics') {
    return okResponse(config, {
      status: 'success',
      data: [],
      funnel: {
        views: { unique: 1240, total: 1890 },
        addToCart: { unique: 310, total: 420 },
        checkout: { unique: 165, total: 192 },
        orders: 132,
        revenue: 482500,
        rates: {
          viewToCart: 25,
          cartToCheckout: 53.2,
          checkoutToOrder: 80,
          viewToOrder: 10.6,
        },
        previous: {
          views: { unique: 1080, total: 1620 },
          addToCart: { unique: 270, total: 360 },
          checkout: { unique: 148, total: 170 },
          orders: 122,
          revenue: 429000,
        },
      },
      summary: {
        totalRevenue: 482500,
        totalOrders: 132,
        averageOrderValue: 3655,
        totalCustomers: 98,
      },
      topProducts: [],
      ordersByStatus: [],
    });
  }

  if (pathname === '/product-analytics/live') {
    return okResponse(config, {
      status: 'success',
      data: {
        activeNow: 4,
        todayStart: new Date().toISOString(),
        visitors: {},
        hourly: [],
        recent: [],
      },
    });
  }

  if (pathname === '/product-analytics/trend') {
    return okResponse(config, {
      status: 'success',
      data: { hourly: false, byProduct: [] },
    });
  }

  if (pathname === '/capi-events/report') {
    return okResponse(config, {
      status: 'success',
      data: {
        summary: { total: 215, sent: 215, failed: 0, skipped: 0 },
        byEvent: [],
        bySite: [],
        timeline: [],
      },
    });
  }

  if (pathname === '/blog/overview') {
    return okResponse(config, {
      status: 'success',
      data: {
        counts: { all: 0, published: 0, scheduled: 0, draft: 0, trash: 0 },
        totalViews: 0,
        avgReadingMinutes: 0,
        pendingComments: 0,
        dailyViews: [],
        topPosts: [],
        recent: [],
      },
    });
  }

  if (pathname === '/blog/seo/overview') {
    return okResponse(config, {
      status: 'success',
      data: {
        healthScore: 92,
        pages: 0,
        indexedPosts: 0,
        notFoundCount: 0,
        keywordCount: 0,
        issues: [],
        topKeywords: [],
      },
    });
  }

  if (pathname === '/blog/seo/audit') {
    return okResponse(config, {
      status: 'success',
      data: [],
      meta: { errors: 0, warnings: 0, passed: 0, pages: 0, crawledAt: null },
    });
  }

  if (pathname === '/blog/seo/sitemap') {
    return okResponse(config, {
      status: 'success',
      data: {
        url: 'https://surokkha.shop/sitemap.xml',
        sections: [
          { key: 'posts', title: 'Blog Posts', urls: 0, enabled: true },
          { key: 'categories', title: 'Categories', urls: 0, enabled: true },
        ],
        robots: 'User-agent: *\nAllow: /\nSitemap: https://surokkha.shop/sitemap.xml',
        defaultRobots: 'User-agent: *\nAllow: /\nSitemap: https://surokkha.shop/sitemap.xml',
        lastGeneratedAt: null,
      },
    });
  }

  if (pathname === '/blog/seo/settings') {
    return okResponse(config, {
      status: 'success',
      data: {
        meta: {
          siteName: 'Surokkha Shop',
          separator: '|',
          postTitleTemplate: '%post_title% %sep% %site_name%',
          postDescriptionTemplate: '%excerpt%',
          homeTitle: 'Surokkha Shop Blog',
          homeDescription: 'Guides and wellness tips from Surokkha Shop.',
          noindexCategories: false,
          noindexTags: true,
        },
        social: {
          defaultImage: '',
          twitterCard: 'summary_large_image',
          twitterHandle: '',
          facebookPage: '',
        },
        structuredData: {
          postType: 'Article',
          organizationName: 'Surokkha Shop',
          logoUrl: '',
          breadcrumbs: true,
        },
      },
    });
  }

  return okResponse(config, {
    status: 'success',
    data: [],
    items: [],
    pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
  });
};
