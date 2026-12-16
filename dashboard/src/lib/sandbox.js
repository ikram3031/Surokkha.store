const SANDBOX_SITES_KEY = 'sandbox_site_configs_v1';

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

const INITIAL_SANDBOX_SITES = [
  {
    _id: 'sandbox-site-shop',
    slug: 'shop',
    name: 'Surokkha Shop',
    domain: 'surokkha.shop',
    sourceType: 'Converted Store',
    catalogCollection: 'products',
    status: 'active',
    orderPrefix: 'SH',
    branding: {
      primaryLogo: '',
      darkLogo: '',
      favicon: '',
    },
    contact: {
      email: 'support@surokkha.shop',
      phone: '+880 1700-000101',
      whatsappNumber: '8801700000101',
      whatsappDefaultMessage: 'Hello Surokkha Shop support',
      address: 'House 14, Road 7, Dhanmondi, Dhaka 1209',
      facebookUrl: 'https://facebook.com/surokkhashop',
      instagramUrl: 'https://instagram.com/surokkhashop',
    },
    theme: {
      colors: {
        bgDark: '#0b0b0f',
        surface: '#14141b',
        card: '#1a1a24',
        border: '#2a2a38',
        borderLight: '#3a3a4d',
        primary: '#c1121f',
        accent: '#d4af37',
        text: '#f5f5f7',
        muted: '#9ca3af',
      },
      fontSans: 'Manrope',
      fontDisplay: 'Marcellus',
      themeColor: '#0b0b0f',
    },
    cms: {
      announcement: 'Discreet nationwide delivery across Bangladesh · Cash on delivery available',
      promoMessages: ['Free shipping on orders above ৳1,500'],
      copyright: '© 2026 Surokkha Shop. All rights reserved.',
      about: 'Authentic everyday personal care and wellness essentials delivered discreetly.',
    },
    slides: [
      {
        title: 'Everyday Health, Personal Hygiene & Daily Essentials Delivered Fast',
        subtitle: '100% authentic curated collections with discreet nationwide delivery.',
        badge: 'Primary Storefront',
        image: 'https://cdn.surokkha.shop/banners/hero-main-v2.webp',
        ctaText: 'Explore Essentials',
        ctaLink: '/collections/daily-essentials',
      },
    ],
    seo: {
      title: 'Surokkha Shop | Authentic Personal Care & Daily Essentials in Bangladesh',
      keywords: 'personal care, daily essentials, health, wellness, bangladesh',
      description: 'Shop 100% authentic Beauty, Health, Men & Women Personal Care and Daily Essentials with discreet nationwide delivery.',
      ogTitle: 'Surokkha Shop',
      ogDescription: 'Authentic Personal Care & Daily Essentials in Bangladesh.',
      ogImage: '',
      canonicalBaseUrl: 'https://surokkha.shop',
      robotsDirective: 'index, follow',
    },
    pixel: {
      pixelId: '2225748248325264',
      oldPixelId: '1565104865301894',
      accessToken: 'SANDBOX_CAPI_TOKEN_SUROKKHA_SHOP',
      testEventCode: '',
      tiktokPixelId: 'C9SHOP882100TT',
      enabled: true,
    },
    instance: {
      dbName: 'surokkha_shop',
      apiBaseUrl: 'https://api.surokkha.shop/v1',
      accountingSync: 'realtime',
      catalogRef: 'Independent product catalog & inventory (surokkha_shop). Syncs order revenue and courier COD settlements directly to Central Accounting.',
    },
    telemetry: {
      capi24hSent: 209,
      capi24hFailed: 0,
      emq: '7.0/10',
      catalogMatchText: 'Primary Storefront Funnel · Lead EMQ 9.3/10 · 43 Mid-Range Drip Active',
    },
  },
  {
    _id: 'sandbox-site-store',
    slug: 'store',
    name: 'Plexivia Store',
    domain: 'plexivia.online',
    sourceType: 'White Label',
    catalogCollection: 'items',
    status: 'active',
    orderPrefix: 'PX',
    branding: {
      primaryLogo: '',
      darkLogo: '',
      favicon: '',
    },
    contact: {
      email: 'care@plexivia.online',
      phone: '+880 1700-000202',
      whatsappNumber: '8801700000202',
      whatsappDefaultMessage: 'Hello Plexivia Store care team',
      address: 'Level 5, Banani Commercial Area, Dhaka 1213',
      facebookUrl: 'https://facebook.com/plexivia.online',
      instagramUrl: 'https://instagram.com/plexivia.online',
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
      announcement: 'Authentic Beauty, Health & Personal Care Essentials for Him & Her',
      promoMessages: ['Same-day Dhaka dispatch before 4 PM'],
      copyright: '© 2026 Plexivia Store. All rights reserved.',
      about: 'Curated beauty, health, and personal hygiene storefront powered by Plexivia.',
    },
    slides: [
      {
        title: 'Authentic Beauty, Health & Personal Care Essentials for Him & Her',
        subtitle: 'Fast and discreet home delivery across Bangladesh.',
        badge: 'Live Storefront',
        image: 'https://cdn.plexivia.online/banners/plexivia-hero.webp',
        ctaText: 'Shop Products',
        ctaLink: '/products',
      },
    ],
    seo: {
      title: 'Plexivia Store | Beauty, Health & Personal Hygiene Online Shop',
      keywords: 'beauty, health, personal hygiene, online shop, bangladesh',
      description: 'Authentic Beauty, Health & Personal Care essentials for Men & Women. Fast & discreet home delivery across Bangladesh.',
      ogTitle: 'Plexivia Store',
      ogDescription: 'Beauty, Health & Personal Hygiene Online Shop.',
      ogImage: '',
      canonicalBaseUrl: 'https://plexivia.online',
      robotsDirective: 'index, follow',
    },
    pixel: {
      pixelId: '2642398762860982',
      oldPixelId: '',
      accessToken: 'SANDBOX_CAPI_TOKEN_PLEXIVIA_STORE',
      testEventCode: '',
      tiktokPixelId: '',
      enabled: true,
    },
    instance: {
      dbName: 'plexivia_store',
      apiBaseUrl: 'https://api.plexivia.online/v1',
      accountingSync: 'realtime',
      catalogRef: '48 active catalog SKUs with 97% match rate (128/132 orders >= 800 BDT) synced to Meta Commerce Manager.',
    },
    telemetry: {
      capi24hSent: 6,
      capi24hFailed: 0,
      emq: '7.4/10',
      catalogMatchText: 'Catalog Match: 97% (128/132 orders >= 800 BDT)',
    },
  },
];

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

  if (pathname === '/site-configs' && method === 'get') {
    return okResponse(config, { status: 'success', data: readSandboxSites() });
  }

  if (pathname === '/site-configs' && method === 'post') {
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
      catalogCollection: body.catalogCollection === 'products' ? 'products' : 'items',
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
        apiBaseUrl: `https://api.${domain}/v1`,
        accountingSync: 'realtime',
        catalogRef: `Isolated database (${dbName}) connected to Central HQ Accounting.`,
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

  const uploadMatch = pathname.match(/^\/site-configs\/([^/]+)\/upload$/);
  if (uploadMatch && method === 'post') {
    const id = uploadMatch[1];
    const sites = readSandboxSites();
    const target = sites.find((s) => s._id === id || s.slug === id);
    if (!target) return errorResponse(config, 404, 'Site config not found');
    const file = config.data instanceof FormData ? config.data.get('file') : null;
    const dataUrl = await fileToDataUrl(file);
    return okResponse(config, { status: 'success', url: dataUrl, data: target });
  }

  const statusMatch = pathname.match(/^\/site-configs\/([^/]+)\/status$/);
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

  const detailMatch = pathname.match(/^\/site-configs\/([^/]+)$/);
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

  if (pathname === '/stock-items' && method === 'get') {
    return okResponse(config, {
      status: 'success',
      data: [],
      items: [],
      summary: { items: 0, units: 0, value: 0, low: 0 },
      pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
    });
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
