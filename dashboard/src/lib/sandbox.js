const SANDBOX_SITES_KEY = 'sandbox_storefronts_v3';
const SANDBOX_STOCK_ITEMS_KEY = 'sandbox_stock_items_v1';
const SANDBOX_PRODUCTS_KEY = 'sandbox_products_v1';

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
  const seeded = INITIAL_SANDBOX_SITES.map((s) => structuredClone(s));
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

// Reads persisted sandbox products from localStorage
const readSandboxProducts = () => {
  try {
    const raw = localStorage.getItem(SANDBOX_PRODUCTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    return [];
  }
  return [];
};

// Persists sandbox products to localStorage
const writeSandboxProducts = (items) => {
  try {
    localStorage.setItem(SANDBOX_PRODUCTS_KEY, JSON.stringify(items));
  } catch {
    return items;
  }
  return items;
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

  if (pathname === '/dashboard/kpi' || pathname.includes('/kpi')) {
    return okResponse(config, {
      status: 'success',
      data: {
        sales: 482500,
        completedOrders: 132,
        aov: 3655,
        members: 98,
        trends: {
          sales: '12.4',
          orders: '8.2',
          aov: '4.1',
          members: '6.5',
        },
      },
    });
  }

  if (pathname === '/products' && method === 'get') {
    const all = readSandboxProducts();
    return okResponse(config, {
      status: 'success',
      data: all,
      products: all,
      pagination: { total: all.length, page: 1, limit: 50, totalPages: 1 },
    });
  }

  if (pathname === '/products' && method === 'post') {
    const body = parseBody(config.data);
    const now = new Date().toISOString();
    const created = {
      ...body,
      _id: `sbx-prod-${Date.now()}`,
      id: `sbx-prod-${Date.now()}`,
      createdAt: now,
      updatedAt: now,
    };
    const items = readSandboxProducts();
    items.unshift(created);
    writeSandboxProducts(items);
    return okResponse(config, { status: 'success', data: created }, 201);
  }

  if (pathname.startsWith('/products/') && method === 'get') {
    const id = pathname.slice('/products/'.length);
    const found = readSandboxProducts().find((p) => p.id === id || p._id === id);
    if (!found) return errorResponse(config, 404, 'Product not found.');
    return okResponse(config, { status: 'success', data: found });
  }

  if (pathname.startsWith('/products/') && method === 'put') {
    const id = pathname.slice('/products/'.length);
    const body = parseBody(config.data);
    const items = readSandboxProducts();
    const idx = items.findIndex((p) => p.id === id || p._id === id);
    if (idx === -1) return errorResponse(config, 404, 'Product not found.');
    items[idx] = { ...items[idx], ...body, updatedAt: new Date().toISOString() };
    writeSandboxProducts(items);
    return okResponse(config, { status: 'success', data: items[idx] });
  }

  if (pathname.startsWith('/products/') && method === 'delete') {
    const id = pathname.slice('/products/'.length);
    const items = readSandboxProducts().filter((p) => p.id !== id && p._id !== id);
    writeSandboxProducts(items);
    return okResponse(config, { status: 'success', message: 'Deleted' });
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
    return okResponse(config, {
      status: 'success',
      data: {
        totalSales: 482500,
        totalOrders: 132,
        totalExpenses: 214000,
        netProfit: 268500,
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
