import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import {
  SiteConfig,
  buildGoogleFontsUrl,
  getFallbackSiteConfig,
  isLiveHost,
  mergeSiteConfig,
  normalizeDomain,
  resolveDomainFromRequest,
} from './src/config/tenants.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const API_BASE_URL = (
  process.env.VITE_API_BASE_URL ||
  process.env.API_BASE_URL ||
  'https://api.plexivia.online'
).replace(/\/$/, '');
const CACHE_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 2_500;
const EXTRA_META_PIXELS_BY_DOMAIN: Record<string, string[]> = {
  'plexivia.online': ['29635397252744193'],
  'surokkhastore.shop': ['29635397252744193'],
};

// Collects unique numeric Meta Pixel IDs active for the current request domain
const resolvePixelIdsForHost = (config: SiteConfig, rawHost: string): string[] => {
  const ids = new Set<string>();
  const primaryId = (config.pixel.pixelId || '').replace(/[^0-9]/g, '');
  if (config.pixel.enabled && primaryId) {
    ids.add(primaryId);
  }
  const hostDomain = normalizeDomain(rawHost);
  const configDomain = normalizeDomain(config.domain);
  const extras = [
    ...(EXTRA_META_PIXELS_BY_DOMAIN[hostDomain] || []),
    ...(EXTRA_META_PIXELS_BY_DOMAIN[configDomain] || []),
  ];
  extras.forEach((raw) => {
    const clean = raw.replace(/[^0-9]/g, '');
    if (clean) ids.add(clean);
  });
  return Array.from(ids);
};

interface CacheEntry {
  config: SiteConfig;
  expiresAt: number;
}

const siteConfigCache = new Map<string, CacheEntry>();

app.use(express.json());

// Escapes HTML attribute and text characters to prevent markup injection
const escapeHtml = (value?: string): string => {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Serializes an object to JSON safely for inline script tags
const safeSerializeJson = (data: unknown): string => {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
};

// Resolves a relative media asset path into an absolute URL for meta tags
const resolveAssetUrl = (assetPath: string, origin: string): string => {
  if (!assetPath) return '';
  if (/^https?:\/\//i.test(assetPath) || assetPath.startsWith('data:')) {
    return assetPath;
  }
  const cleanPath = assetPath.startsWith('/') ? assetPath : `/${assetPath}`;
  if (cleanPath.startsWith('/assets/')) {
    return `${origin}${cleanPath}`;
  }
  return `${API_BASE_URL}${cleanPath}`;
};

// Fetches and caches live site configuration from the backend with a strict timeout
const fetchSiteConfigForDomain = async (domain: string): Promise<SiteConfig> => {
  const now = Date.now();
  const cached = siteConfigCache.get(domain);
  if (cached && cached.expiresAt > now) {
    return cached.config;
  }

  const fallback = getFallbackSiteConfig(domain);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(
      `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(domain)}`,
      {
        headers: {
          Accept: 'application/json',
          'X-Tenant-Domain': domain,
        },
        signal: controller.signal,
      }
    );
    clearTimeout(timer);

    if (response.ok) {
      const payload = (await response.json()) as { data?: Partial<SiteConfig> | null };
      const merged = mergeSiteConfig(fallback, payload?.data || null);
      siteConfigCache.set(domain, { config: merged, expiresAt: now + CACHE_TTL_MS });
      return merged;
    }
  } catch {
    clearTimeout(timer);
  }

  siteConfigCache.set(domain, { config: fallback, expiresAt: now + CACHE_TTL_MS });
  return fallback;
};

// Builds server-side meta tags, fonts, theme variables, and optional Meta Pixel snippet
const buildSiteMetaHtml = (config: SiteConfig, req: express.Request): string => {
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || config.domain);
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const origin = `${proto}://${rawHost.split(',')[0].trim()}`;
  const pageUrl = `${origin}${req.originalUrl || '/'}`;

  const title = config.seo.title || config.name;
  const description = config.seo.description || config.cms.about || config.name;
  const keywords = config.seo.keywords || '';
  const ogTitle = config.seo.ogTitle || title;
  const ogDescription = config.seo.ogDescription || description;
  const ogImage = resolveAssetUrl(
    config.seo.ogImage || config.branding.primaryLogo || config.branding.favicon,
    origin
  );
  const favicon = resolveAssetUrl(config.branding.favicon || '/assets/fav.png?v=2', origin);
  const themeColor = config.theme.themeColor || config.theme.colors.bgDark || '#0C1618';
  const fontsUrl = buildGoogleFontsUrl(config.theme.fontSans, config.theme.fontDisplay);

  const lines: string[] = [
    `<title>${escapeHtml(title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
  ];

  if (keywords) {
    lines.push(`<meta name="keywords" content="${escapeHtml(keywords)}" />`);
  }

  lines.push(
    `<meta property="og:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta property="og:description" content="${escapeHtml(ogDescription)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${escapeHtml(pageUrl)}" />`
  );

  if (ogImage) {
    lines.push(`<meta property="og:image" content="${escapeHtml(ogImage)}" />`);
  }

  lines.push(
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeHtml(ogTitle)}" />`,
    `<meta name="twitter:description" content="${escapeHtml(ogDescription)}" />`
  );

  if (ogImage) {
    lines.push(`<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`);
  }

  if (favicon) {
    lines.push(
      `<link rel="icon" type="image/png" href="${escapeHtml(favicon)}" />`,
      `<link rel="apple-touch-icon" href="${escapeHtml(favicon)}" />`
    );
  }

  lines.push(`<meta name="theme-color" content="${escapeHtml(themeColor)}" />`);

  if (fontsUrl) {
    lines.push(
      `<link rel="preconnect" href="https://fonts.googleapis.com" />`,
      `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />`,
      `<link id="tenant-google-fonts" href="${escapeHtml(fontsUrl)}" rel="stylesheet" />`
    );
  }

  const c = config.theme.colors;
  const fontSansStack = `'${escapeHtml(config.theme.fontSans)}', system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`;
  const fontDisplayStack = `'${escapeHtml(config.theme.fontDisplay)}', '${escapeHtml(config.theme.fontSans)}', sans-serif`;
  lines.push(
    `<style id="tenant-theme-vars">:root{--color-plexivia-dark:${escapeHtml(c.bgDark)};--color-plexivia-surface:${escapeHtml(c.surface)};--color-plexivia-card:${escapeHtml(c.card)};--color-plexivia-border:${escapeHtml(c.border)};--color-plexivia-border-light:${escapeHtml(c.borderLight)};--color-plexivia-cyan:${escapeHtml(c.primary)};--color-plexivia-green:${escapeHtml(c.accent)};--color-plexivia-white:${escapeHtml(c.text)};--color-plexivia-muted:${escapeHtml(c.muted)};--font-sans:${fontSansStack};--font-display:${fontDisplayStack};}</style>`
  );

  const pixelIds = isLiveHost(rawHost) ? resolvePixelIdsForHost(config, rawHost) : [];
  if (pixelIds.length > 0) {
    const initCalls = pixelIds.map((id) => `fbq('init','${id}');`).join('');
    lines.push(
      `<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');${initCalls}fbq('track','PageView');</script>`
    );
  }

  return lines.join('\n    ');
};

// Builds noscript tracking pixels placed inside body for active Meta Pixel IDs
const buildPixelNoscriptHtml = (config: SiteConfig, req: express.Request): string => {
  const rawHost = String(req.headers['x-forwarded-host'] || req.headers.host || config.domain);
  const pixelIds = isLiveHost(rawHost) ? resolvePixelIdsForHost(config, rawHost) : [];
  if (pixelIds.length === 0) return '';
  const imgs = pixelIds
    .map(
      (id) =>
        `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${id}&ev=PageView&noscript=1" />`
    )
    .join('');
  return `<noscript>${imgs}</noscript>`;
};

// Injects tenant metadata and window.__SITE_CONFIG__ bootstrap into an HTML template
const injectSiteConfigIntoHtml = (
  template: string,
  config: SiteConfig,
  req: express.Request
): string => {
  const metaHtml = buildSiteMetaHtml(config, req);
  const bootstrapHtml = `<script>window.__SITE_CONFIG__ = ${safeSerializeJson(config)};</script>`;
  const noscriptHtml = buildPixelNoscriptHtml(config, req);

  let html = template;
  if (html.includes('<!--SITE_META-->')) {
    html = html.replace('<!--SITE_META-->', metaHtml);
  } else {
    html = html.replace('</head>', `    ${metaHtml}\n  </head>`);
  }

  if (html.includes('<!--SITE_BOOTSTRAP-->')) {
    html = html.replace('<!--SITE_BOOTSTRAP-->', bootstrapHtml);
  } else {
    html = html.replace('</head>', `    ${bootstrapHtml}\n  </head>`);
  }

  if (noscriptHtml) {
    html = html.replace(/(<body\b[^>]*>)/i, `$1\n    ${noscriptHtml}`);
  }

  return html;
};

// Health check endpoint
const OFFER_UPSTREAM_BASE = (
  process.env.OFFER_API_BASE_URL || 'https://api.surokkha.store/store/v1'
).replace(/\/$/, '');

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'PLEXIVIA Multi-Tenant Storefront' });
});

// Proxies /offer landing API calls to StoreWeb upstream to prevent cross-domain CORS blocks
app.use('/offer-api', async (req, res) => {
  try {
    const upstreamUrl = `${OFFER_UPSTREAM_BASE}${req.url}`;
    const headers: Record<string, string> = {};
    if (req.headers['content-type']) headers['content-type'] = String(req.headers['content-type']);
    if (req.headers.authorization) headers.authorization = String(req.headers.authorization);
    const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
    const upstreamRes = await fetch(upstreamUrl, {
      method: req.method,
      headers,
      body: hasBody && req.body !== undefined ? JSON.stringify(req.body) : undefined,
    });
    const text = await upstreamRes.text();
    const contentType = upstreamRes.headers.get('content-type') || 'application/json';
    res.status(upstreamRes.status).set('Content-Type', contentType).send(text);
  } catch {
    res.status(502).json({ message: 'Upstream offer API unavailable' });
  }
});

// Starts Vite middleware in dev or serves the production build with dynamic tenant HTML injection
const startServer = async () => {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true, host: '0.0.0.0', port: PORT },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      if (req.method !== 'GET') {
        return next();
      }
      try {
        const queryDomain = typeof req.query.domain === 'string' ? req.query.domain : undefined;
        const headerHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
        const domain = resolveDomainFromRequest(headerHost, queryDomain);
        const config = await fetchSiteConfigForDomain(domain);

        const templatePath = path.resolve(process.cwd(), 'index.html');
        const rawTemplate = fs.readFileSync(templatePath, 'utf-8');
        const injected = injectSiteConfigIntoHtml(rawTemplate, config, req);
        const transformed = await vite.transformIndexHtml(req.originalUrl, injected);

        res.status(200).set({ 'Content-Type': 'text/html' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    const templatePath = path.join(distPath, 'index.html');
    const prodTemplate = fs.existsSync(templatePath) ? fs.readFileSync(templatePath, 'utf-8') : '';

    app.use(express.static(distPath, { index: false }));

    app.get('*', async (req, res, next) => {
      try {
        const queryDomain = typeof req.query.domain === 'string' ? req.query.domain : undefined;
        const headerHost = String(req.headers['x-forwarded-host'] || req.headers.host || '');
        const domain = resolveDomainFromRequest(headerHost, queryDomain);
        const config = await fetchSiteConfigForDomain(domain);

        const html = injectSiteConfigIntoHtml(prodTemplate, config, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Multi-tenant storefront server listening on port ${PORT}`);
  });
};

startServer();
