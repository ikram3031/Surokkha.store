export interface SiteBranding {
  primaryLogo: string;
  darkLogo: string;
  favicon: string;
}

export interface SiteContact {
  email: string;
  phone: string;
  whatsappNumber: string;
  whatsappDefaultMessage: string;
  address: string;
  facebookUrl: string;
  instagramUrl: string;
}

export interface SiteThemeColors {
  bgDark: string;
  surface: string;
  card: string;
  border: string;
  borderLight: string;
  primary: string;
  accent: string;
  text: string;
  muted: string;
}

export interface SiteTheme {
  colors: SiteThemeColors;
  fontSans: string;
  fontDisplay: string;
  themeColor: string;
}

export interface HeaderPromoItem {
  text: string;
  link: string;
}

export interface SiteCms {
  announcement: string;
  promoMessages: string[];
  headerPromos?: HeaderPromoItem[];
  copyright: string;
  about: string;
}

export interface SiteSlide {
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  ctaText: string;
  ctaLink: string;
}

export interface SiteSeo {
  title: string;
  keywords: string;
  description: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
}

export interface SitePixel {
  pixelId: string;
  enabled: boolean;
  enableBrowserPixel?: boolean;
  enableCapi?: boolean;
  advancedMatching?: boolean;
}

export interface SiteTrackingConfig {
  meta?: {
    pixelId?: string;
    oldPixelId?: string;
    enabled?: boolean;
    enableBrowserPixel?: boolean;
    enableCapi?: boolean;
    advancedMatching?: boolean;
  };
  tiktok?: {
    pixelId?: string;
  };
}

export type CatalogCollection = 'items' | 'products' | 'plexi_products' | 'store_products';

export interface SiteConfig {
  name: string;
  domain: string;
  slug: string;
  status: 'active' | 'inactive' | string;
  orderPrefix: string;
  catalogCollection: CatalogCollection;
  branding: SiteBranding;
  contact: SiteContact;
  theme: SiteTheme;
  cms: SiteCms;
  slides: SiteSlide[];
  seo: SiteSeo;
  pixel: SitePixel;
  trackingConfig?: SiteTrackingConfig;
}

export const PLEXIVIA_CONFIG: SiteConfig = {
  name: 'Plexivia.online',
  domain: 'plexivia.online',
  slug: 'plx',
  status: 'active',
  orderPrefix: '',
  catalogCollection: 'plexi_products',
  branding: {
    primaryLogo: '/assets/plexiStore.png',
    darkLogo: '/assets/plexiStore.png',
    favicon: '/assets/fav.png?v=2',
  },
  contact: {
    email: 'support@plexivia.online',
    phone: '+8801600905774',
    whatsappNumber: '8801600905774',
    whatsappDefaultMessage: 'Hi Plexivia, I have a question about your products or my order.',
    address: 'Dhaka, Bangladesh',
    facebookUrl: 'https://www.facebook.com/plexivia.online',
    instagramUrl: 'https://www.instagram.com/plexivia.online',
  },
  theme: {
    colors: {
      bgDark: '#0C1618',
      surface: '#182E33',
      card: '#15272B',
      border: '#1E373D',
      borderLight: '#284A52',
      primary: '#58C1C3',
      accent: '#97CC6F',
      text: '#F5F7F7',
      muted: '#94AFB5',
    },
    fontSans: 'Plus Jakarta Sans',
    fontDisplay: 'Space Grotesk',
    themeColor: '#0C1618',
  },
  cms: {
    announcement: '',
    promoMessages: [],
    headerPromos: [],
    copyright: '© 2026 Plexivia.online. All rights reserved.',
    about: '',
  },
  slides: [],
  seo: {
    title: 'Plexivia.online',
    keywords: 'plexivia, bags, wallets, keychains, t-shirts, online store bangladesh',
    description: 'Modern, responsive e-commerce store for Plexivia.online.',
    ogTitle: 'Plexivia.online',
    ogDescription: 'Modern, responsive e-commerce store for Plexivia.online.',
    ogImage: '/assets/plexiStore.png',
  },
  pixel: {
    pixelId: '',
    enabled: false,
    enableBrowserPixel: false,
  },
};

export const SUROKKHA_CONFIG: SiteConfig = {
  name: 'SurokkhaShop.store',
  domain: 'surokkhashop.store',
  slug: 'sst',
  status: 'active',
  orderPrefix: '',
  catalogCollection: 'products',
  branding: {
    primaryLogo: '/assets/surokkha_logo_dark.png',
    darkLogo: '/assets/surokkha_logo_dark.png',
    favicon: '/assets/fav.png?v=2',
  },
  contact: {
    email: 'support@surokkhashop.store',
    phone: '+8801600905774',
    whatsappNumber: '8801600905774',
    whatsappDefaultMessage: 'Hi SurokkhaShop, I have a question about your products or my order.',
    address: 'Dhaka, Bangladesh',
    facebookUrl: 'https://www.facebook.com/surokkhashop.store',
    instagramUrl: 'https://www.instagram.com/surokkhashop.store',
  },
  theme: {
    colors: {
      bgDark: '#110d0f',
      surface: '#1c1416',
      card: '#261b1e',
      border: '#3a2a2e',
      borderLight: '#4e383d',
      primary: '#e11d48',
      accent: '#e6c27a',
      text: '#fbf5ec',
      muted: '#bdb2b5',
    },
    fontSans: 'Manrope',
    fontDisplay: 'Marcellus',
    themeColor: '#110d0f',
  },
  cms: {
    announcement: '',
    promoMessages: [],
    headerPromos: [],
    copyright: '© 2026 SurokkhaShop.store. All rights reserved.',
    about: '',
  },
  slides: [],
  seo: {
    title: 'SurokkhaShop.store',
    keywords: 'surokkhashop, personal care, discreet delivery, cash on delivery bangladesh',
    description:
      '100% genuine everyday care essentials delivered across Bangladesh in plain discreet packaging with cash on delivery.',
    ogTitle: 'SurokkhaShop.store',
    ogDescription:
      '100% genuine everyday care essentials delivered across Bangladesh in plain discreet packaging with cash on delivery.',
    ogImage: '',
  },
  pixel: {
    pixelId: '',
    enabled: false,
    enableBrowserPixel: false,
  },
};

export const SUROKKHA_SHOP_CONFIG: SiteConfig = {
  ...SUROKKHA_CONFIG,
  name: 'Surokkha Shop',
  domain: 'surokkha.shop',
  slug: 'ssh',
  orderPrefix: 'SH',
  contact: {
    ...SUROKKHA_CONFIG.contact,
    email: 'support@surokkha.shop',
    facebookUrl: 'https://www.facebook.com/surokkha.shop',
    instagramUrl: 'https://www.instagram.com/surokkha.shop',
  },
  cms: {
    ...SUROKKHA_CONFIG.cms,
    copyright: '© 2026 Surokkha Shop. All rights reserved.',
  },
  seo: {
    ...SUROKKHA_CONFIG.seo,
    title: 'Surokkha Shop',
    ogTitle: 'Surokkha Shop',
  },
};

export const SUROKKHA_STORE_CONFIG: SiteConfig = {
  ...SUROKKHA_CONFIG,
  name: 'Surokkha Store',
  domain: 'surokkhastore.shop',
  slug: 'sst',
  orderPrefix: 'SST',
  catalogCollection: 'store_products',
  contact: {
    ...SUROKKHA_CONFIG.contact,
    email: 'support@surokkhastore.shop',
    facebookUrl: 'https://www.facebook.com/surokkhastore.shop',
    instagramUrl: 'https://www.instagram.com/surokkhastore.shop',
  },
  cms: {
    ...SUROKKHA_CONFIG.cms,
    copyright: '© 2026 Surokkha Store. All rights reserved.',
  },
  seo: {
    ...SUROKKHA_CONFIG.seo,
    title: 'Surokkha Store',
    ogTitle: 'Surokkha Store',
  },
};

export const DEFAULT_FALLBACK_CONFIG: SiteConfig = PLEXIVIA_CONFIG;

export const TENANT_PRESETS: Record<string, SiteConfig> = {
  'plexivia.online': PLEXIVIA_CONFIG,
  'surokkhashop.store': SUROKKHA_CONFIG,
  'surokkha.shop': SUROKKHA_SHOP_CONFIG,
  'surokkhastore.shop': SUROKKHA_STORE_CONFIG,
};

const LOCAL_SUBDOMAIN_MAP: Record<string, string> = {
  'surokkhashop.localhost': 'surokkhashop.store',
  'surokkha.localhost': 'surokkha.shop',
  'surokkhastore.localhost': 'surokkhastore.shop',
  'plexivia.localhost': 'plexivia.online',
};

// Normalizes a raw domain, host, origin, or URL into a bare lowercase hostname
export const normalizeDomain = (raw?: string): string => {
  if (typeof raw !== 'string') return '';
  return raw
    .split(',')[0]
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[/?#].*$/, '')
    .replace(/:\d+$/, '')
    .replace(/^www\./, '')
    .replace(/\.+$/, '');
};

// Returns true when the given hostname represents a live non-localhost deployment
export const isLiveHost = (rawHost?: string): boolean => {
  const host = normalizeDomain(rawHost);
  if (
    !host ||
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.localhost')
  ) {
    return false;
  }
  return true;
};

// Maps a local development subdomain like surokkha.localhost to its canonical tenant domain
const mapLocalAlias = (normalized: string): string => {
  if (!normalized) return '';
  if (LOCAL_SUBDOMAIN_MAP[normalized]) {
    return LOCAL_SUBDOMAIN_MAP[normalized];
  }
  if (normalized.endsWith('.localhost')) {
    const slug = normalized.replace(/\.localhost$/, '');
    const matched = Object.values(TENANT_PRESETS).find((preset) => preset.slug === slug);
    if (matched) return matched.domain;
  }
  return normalized;
};

// Resolves the canonical tenant domain from request host and optional query parameter
export const resolveDomainFromRequest = (host?: string, queryDomain?: string): string => {
  const normalizedQuery = mapLocalAlias(normalizeDomain(queryDomain));
  if (normalizedQuery) {
    return normalizedQuery;
  }
  const normalizedHost = mapLocalAlias(normalizeDomain(host));
  if (
    !normalizedHost ||
    normalizedHost === 'localhost' ||
    normalizedHost === '127.0.0.1' ||
    normalizedHost === '0.0.0.0' ||
    normalizedHost === '[::1]'
  ) {
    return DEFAULT_FALLBACK_CONFIG.domain;
  }
  return normalizedHost;
};

// Returns the built-in code-level fallback SiteConfig for a given domain
export const getFallbackSiteConfig = (domain?: string): SiteConfig => {
  const resolved = resolveDomainFromRequest(domain);
  const preset = TENANT_PRESETS[resolved];
  if (preset) {
    return {
      ...preset,
      branding: { ...preset.branding },
      contact: { ...preset.contact },
      theme: { ...preset.theme, colors: { ...preset.theme.colors } },
      cms: {
        ...preset.cms,
        promoMessages: [...preset.cms.promoMessages],
        headerPromos: (preset.cms.headerPromos || []).map((p) => ({ ...p })),
      },
      slides: preset.slides.map((s) => ({ ...s })),
      seo: { ...preset.seo },
      pixel: { ...preset.pixel },
    };
  }
  return {
    ...DEFAULT_FALLBACK_CONFIG,
    domain: resolved || DEFAULT_FALLBACK_CONFIG.domain,
    branding: { ...DEFAULT_FALLBACK_CONFIG.branding },
    contact: { ...DEFAULT_FALLBACK_CONFIG.contact },
    theme: {
      ...DEFAULT_FALLBACK_CONFIG.theme,
      colors: { ...DEFAULT_FALLBACK_CONFIG.theme.colors },
    },
    cms: {
      ...DEFAULT_FALLBACK_CONFIG.cms,
      promoMessages: [...DEFAULT_FALLBACK_CONFIG.cms.promoMessages],
      headerPromos: (DEFAULT_FALLBACK_CONFIG.cms.headerPromos || []).map((p) => ({ ...p })),
    },
    slides: DEFAULT_FALLBACK_CONFIG.slides.map((s) => ({ ...s })),
    seo: { ...DEFAULT_FALLBACK_CONFIG.seo },
    pixel: { ...DEFAULT_FALLBACK_CONFIG.pixel },
  };
};

// Picks a non-empty string value from remote over fallback
const pickStr = (remote: unknown, fallback: string): string => {
  if (typeof remote === 'string' && remote.trim().length > 0) {
    return remote.trim();
  }
  return fallback;
};

// Deep-merges non-empty remote SiteConfig fields over a code-level fallback config
export const mergeSiteConfig = (
  base: SiteConfig,
  remote?: Partial<SiteConfig> | null
): SiteConfig => {
  if (!remote || typeof remote !== 'object') {
    return base;
  }

  const remotePromos = Array.isArray(remote.cms?.promoMessages)
    ? remote.cms.promoMessages.map((m) => String(m || '').trim()).filter(Boolean)
    : [];

  const remoteSlides = Array.isArray(remote.slides)
    ? remote.slides
        .filter((s) => s && (s.title || s.image))
        .map((s) => ({
          title: String(s.title || '').trim(),
          subtitle: String(s.subtitle || '').trim(),
          badge: String(s.badge || '').trim(),
          image: String(s.image || '').trim(),
          ctaText: String(s.ctaText || '').trim() || 'Shop Now',
          ctaLink: String(s.ctaLink || '').trim() || 'shop',
        }))
    : [];

  const mergedCatalogCollection: CatalogCollection =
    remote.catalogCollection === 'items' ||
    remote.catalogCollection === 'products' ||
    remote.catalogCollection === 'plexi_products' ||
    remote.catalogCollection === 'store_products'
      ? remote.catalogCollection
      : base.catalogCollection;

  const hasRemoteCms = Boolean(remote.cms && typeof remote.cms === 'object');
  const remoteHeaderPromos: HeaderPromoItem[] = Array.isArray(remote.cms?.headerPromos)
    ? remote.cms.headerPromos
        .map((item) => ({
          text: String(item?.text || '').trim(),
          link: String(item?.link || '').trim(),
        }))
        .filter((item) => item.text)
    : [];
  const mergedAnnouncement = hasRemoteCms
    ? String(remote.cms?.announcement || '').trim()
    : base.cms.announcement;
  const mergedPromoMessages =
    remoteHeaderPromos.length > 0
      ? remoteHeaderPromos.map((item) => item.text)
      : remotePromos.length > 0
        ? remotePromos
        : hasRemoteCms
          ? mergedAnnouncement
              .split(/[·|\n]/)
              .map((m) => m.trim())
              .filter(Boolean)
          : [...base.cms.promoMessages];
  const mergedHeaderPromos: HeaderPromoItem[] =
    remoteHeaderPromos.length > 0
      ? remoteHeaderPromos
      : mergedPromoMessages.map((text) => ({ text, link: '' }));

  const remoteMeta = remote.trackingConfig?.meta;
  const mergedPixelId =
    typeof remote.pixel?.pixelId === 'string'
      ? remote.pixel.pixelId.trim()
      : typeof remoteMeta?.pixelId === 'string'
        ? remoteMeta.pixelId.trim()
        : '';
  const mergedPixelEnabled =
    typeof remote.pixel?.enabled === 'boolean'
      ? remote.pixel.enabled
      : typeof remoteMeta?.enabled === 'boolean'
        ? remoteMeta.enabled
        : false;
  const mergedBrowserPixel =
    typeof remoteMeta?.enableBrowserPixel === 'boolean'
      ? remoteMeta.enableBrowserPixel
      : typeof remote.pixel?.enableBrowserPixel === 'boolean'
        ? remote.pixel.enableBrowserPixel
        : true;
  const mergedEnableCapi =
    typeof remoteMeta?.enableCapi === 'boolean'
      ? remoteMeta.enableCapi
      : typeof remote.pixel?.enableCapi === 'boolean'
        ? remote.pixel.enableCapi
        : true;
  const mergedAdvancedMatching =
    typeof remoteMeta?.advancedMatching === 'boolean'
      ? remoteMeta.advancedMatching
      : typeof remote.pixel?.advancedMatching === 'boolean'
        ? remote.pixel.advancedMatching
        : true;

  return {
    name: pickStr(remote.name, base.name),
    domain: pickStr(remote.domain, base.domain),
    slug: pickStr(remote.slug, base.slug),
    status: pickStr(remote.status, base.status),
    orderPrefix: pickStr(remote.orderPrefix, base.orderPrefix),
    catalogCollection: mergedCatalogCollection,
    branding: {
      primaryLogo: pickStr(remote.branding?.primaryLogo, base.branding.primaryLogo),
      darkLogo: pickStr(remote.branding?.darkLogo, base.branding.darkLogo),
      favicon: pickStr(remote.branding?.favicon, base.branding.favicon),
    },
    contact: {
      email: pickStr(remote.contact?.email, base.contact.email),
      phone: pickStr(remote.contact?.phone, base.contact.phone),
      whatsappNumber: pickStr(remote.contact?.whatsappNumber, base.contact.whatsappNumber),
      whatsappDefaultMessage: pickStr(
        remote.contact?.whatsappDefaultMessage,
        base.contact.whatsappDefaultMessage
      ),
      address: pickStr(remote.contact?.address, base.contact.address),
      facebookUrl: typeof remote.contact?.facebookUrl === 'string' ? remote.contact.facebookUrl.trim() : base.contact.facebookUrl,
      instagramUrl: typeof remote.contact?.instagramUrl === 'string' ? remote.contact.instagramUrl.trim() : base.contact.instagramUrl,
    },
    theme: {
      colors: {
        bgDark: pickStr(remote.theme?.colors?.bgDark, base.theme.colors.bgDark),
        surface: pickStr(remote.theme?.colors?.surface, base.theme.colors.surface),
        card: pickStr(remote.theme?.colors?.card, base.theme.colors.card),
        border: pickStr(remote.theme?.colors?.border, base.theme.colors.border),
        borderLight: pickStr(remote.theme?.colors?.borderLight, base.theme.colors.borderLight),
        primary: pickStr(remote.theme?.colors?.primary, base.theme.colors.primary),
        accent: pickStr(remote.theme?.colors?.accent, base.theme.colors.accent),
        text: pickStr(remote.theme?.colors?.text, base.theme.colors.text),
        muted: pickStr(remote.theme?.colors?.muted, base.theme.colors.muted),
      },
      fontSans: pickStr(remote.theme?.fontSans, base.theme.fontSans),
      fontDisplay: pickStr(remote.theme?.fontDisplay, base.theme.fontDisplay),
      themeColor: pickStr(remote.theme?.themeColor, base.theme.themeColor),
    },
    cms: {
      announcement: mergedAnnouncement,
      promoMessages: mergedPromoMessages,
      headerPromos: mergedHeaderPromos,
      copyright: pickStr(remote.cms?.copyright, base.cms.copyright),
      about: pickStr(remote.cms?.about, base.cms.about),
    },
    slides: Array.isArray(remote.slides) ? remoteSlides : base.slides.map((s) => ({ ...s })),
    seo: {
      title: pickStr(remote.seo?.title, base.seo.title),
      keywords: pickStr(remote.seo?.keywords, base.seo.keywords),
      description: pickStr(remote.seo?.description, base.seo.description),
      ogTitle: pickStr(remote.seo?.ogTitle, base.seo.ogTitle),
      ogDescription: pickStr(remote.seo?.ogDescription, base.seo.ogDescription),
      ogImage: pickStr(remote.seo?.ogImage, base.seo.ogImage),
    },
    pixel: {
      pixelId: mergedPixelId,
      enabled: mergedPixelEnabled,
      enableBrowserPixel: mergedBrowserPixel,
      enableCapi: mergedEnableCapi,
      advancedMatching: mergedAdvancedMatching,
    },
    trackingConfig: remote.trackingConfig,
  };
};

// Formats a Google Fonts family query parameter from a font family name
const formatGoogleFontParam = (fontName: string): string => {
  const clean = fontName.replace(/['"]/g, '').split(',')[0].trim();
  if (!clean) return '';
  const encoded = clean.replace(/\s+/g, '+');
  if (clean.toLowerCase() === 'marcellus') {
    return `family=${encoded}`;
  }
  return `family=${encoded}:wght@300;400;500;600;700;800`;
};

// Builds a Google Fonts stylesheet URL from fontSans and fontDisplay settings
export const buildGoogleFontsUrl = (fontSans?: string, fontDisplay?: string): string => {
  const families = new Set<string>();
  const sansParam = formatGoogleFontParam(fontSans || DEFAULT_FALLBACK_CONFIG.theme.fontSans);
  const displayParam = formatGoogleFontParam(
    fontDisplay || DEFAULT_FALLBACK_CONFIG.theme.fontDisplay
  );
  if (sansParam) families.add(sansParam);
  if (displayParam) families.add(displayParam);
  if (families.size === 0) return '';
  return `https://fonts.googleapis.com/css2?${Array.from(families).join('&')}&display=swap`;
};

// Resolves the current browser tenant domain from query params or window.location.hostname
export const getBrowserTenantDomain = (): string => {
  if (typeof window === 'undefined') {
    return DEFAULT_FALLBACK_CONFIG.domain;
  }
  const queryDomain = new URLSearchParams(window.location.search).get('domain') || undefined;
  return resolveDomainFromRequest(window.location.hostname, queryDomain);
};
