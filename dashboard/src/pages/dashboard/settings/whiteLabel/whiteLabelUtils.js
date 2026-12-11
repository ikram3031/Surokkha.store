export const SITE_CONFIGS_API = '/api/v1/site-configs';

export const CATALOG_COLLECTION_OPTIONS = [
  { value: 'items', label: 'Items Collection (/api/v1/items — Store / Plexivia)' },
  { value: 'products', label: 'Products Collection (/api/v1/products — Surokkha Main)' },
];

export const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Marcellus',
  'Manrope',
  'Jost',
  'Inter',
  'Poppins',
  'DM Sans',
  'Outfit',
];

export const THEME_COLOR_FIELDS = [
  { key: 'bgDark', label: 'Background Dark', fallback: '#0b0b0f', group: 'colors' },
  { key: 'surface', label: 'Surface', fallback: '#14141b', group: 'colors' },
  { key: 'card', label: 'Card', fallback: '#1a1a24', group: 'colors' },
  { key: 'border', label: 'Border', fallback: '#2a2a38', group: 'colors' },
  { key: 'borderLight', label: 'Border Light', fallback: '#3a3a4d', group: 'colors' },
  { key: 'primary', label: 'Primary', fallback: '#c1121f', group: 'colors' },
  { key: 'accent', label: 'Accent', fallback: '#d4af37', group: 'colors' },
  { key: 'text', label: 'Text', fallback: '#f5f5f7', group: 'colors' },
  { key: 'muted', label: 'Muted Text', fallback: '#9ca3af', group: 'colors' },
  { key: 'themeColor', label: 'Browser Theme Color', fallback: '#0b0b0f', group: 'root' },
];

export const BRANDING_SLOTS = [
  { key: 'primaryLogo', label: 'Primary Logo', hint: 'Header & light background logo (PNG/WebP/SVG)' },
  { key: 'darkLogo', label: 'Dark / Footer Logo', hint: 'Footer & dark background logo (PNG/WebP/SVG)' },
  { key: 'favicon', label: 'Favicon', hint: 'Browser tab icon (ICO/PNG/SVG, 64x64)' },
];

// Creates a blank hero slide entry with a stable local key
export const createEmptySlide = () => ({
  _key: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  title: '',
  subtitle: '',
  badge: '',
  image: '',
  ctaText: '',
  ctaLink: '',
});

// Extracts a valid 6-digit hex color for native HTML color pickers
export const toSafePickerHex = (value, fallback = '#000000') => {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
};

// Normalizes a site config document from the API into an editable form object
export const toEditableConfig = (doc) => {
  const colors = doc?.theme?.colors || {};
  return {
    _id: doc?._id || '',
    name: doc?.name || '',
    domain: doc?.domain || '',
    slug: doc?.slug || '',
    sourceType: doc?.sourceType || 'White Label',
    catalogCollection: doc?.catalogCollection === 'products' ? 'products' : 'items',
    status: doc?.status === 'inactive' ? 'inactive' : 'active',
    orderPrefix: doc?.orderPrefix || '',
    branding: {
      primaryLogo: doc?.branding?.primaryLogo || '',
      darkLogo: doc?.branding?.darkLogo || '',
      favicon: doc?.branding?.favicon || '',
    },
    contact: {
      email: doc?.contact?.email || '',
      phone: doc?.contact?.phone || '',
      whatsappNumber: doc?.contact?.whatsappNumber || '',
      whatsappDefaultMessage: doc?.contact?.whatsappDefaultMessage || '',
      address: doc?.contact?.address || '',
      facebookUrl: doc?.contact?.facebookUrl || '',
      instagramUrl: doc?.contact?.instagramUrl || '',
    },
    theme: {
      colors: {
        bgDark: colors.bgDark || '',
        surface: colors.surface || '',
        card: colors.card || '',
        border: colors.border || '',
        borderLight: colors.borderLight || '',
        primary: colors.primary || '',
        accent: colors.accent || '',
        text: colors.text || '',
        muted: colors.muted || '',
      },
      fontSans: doc?.theme?.fontSans || 'Plus Jakarta Sans',
      fontDisplay: doc?.theme?.fontDisplay || 'Space Grotesk',
      themeColor: doc?.theme?.themeColor || '',
    },
    cms: {
      announcement: doc?.cms?.announcement || '',
      promoMessages: Array.isArray(doc?.cms?.promoMessages) ? doc.cms.promoMessages : [],
      copyright: doc?.cms?.copyright || '',
      about: doc?.cms?.about || '',
    },
    slides: Array.isArray(doc?.slides)
      ? doc.slides.map((slide, idx) => ({
          _key: `${doc?._id || 'slide'}-${idx}`,
          title: slide?.title || '',
          subtitle: slide?.subtitle || '',
          badge: slide?.badge || '',
          image: slide?.image || '',
          ctaText: slide?.ctaText || '',
          ctaLink: slide?.ctaLink || '',
        }))
      : [],
    seo: {
      title: doc?.seo?.title || '',
      keywords: doc?.seo?.keywords || '',
      description: doc?.seo?.description || '',
      ogTitle: doc?.seo?.ogTitle || '',
      ogDescription: doc?.seo?.ogDescription || '',
      ogImage: doc?.seo?.ogImage || '',
    },
    pixel: {
      pixelId: doc?.pixel?.pixelId || '',
      accessToken: doc?.pixel?.accessToken || '',
      testEventCode: doc?.pixel?.testEventCode || '',
      enabled: Boolean(doc?.pixel?.enabled),
    },
  };
};

// Converts editable form state into the PUT /api/v1/site-configs/:id payload
export const toSavePayload = (form) => ({
  name: form.name.trim(),
  domain: form.domain.trim().toLowerCase(),
  catalogCollection: form.catalogCollection === 'products' ? 'products' : 'items',
  orderPrefix: form.orderPrefix.trim(),
  branding: {
    primaryLogo: form.branding.primaryLogo.trim(),
    darkLogo: form.branding.darkLogo.trim(),
    favicon: form.branding.favicon.trim(),
  },
  contact: {
    email: form.contact.email.trim(),
    phone: form.contact.phone.trim(),
    whatsappNumber: form.contact.whatsappNumber.trim(),
    whatsappDefaultMessage: form.contact.whatsappDefaultMessage.trim(),
    address: form.contact.address.trim(),
    facebookUrl: form.contact.facebookUrl.trim(),
    instagramUrl: form.contact.instagramUrl.trim(),
  },
  theme: {
    colors: { ...form.theme.colors },
    fontSans: form.theme.fontSans.trim(),
    fontDisplay: form.theme.fontDisplay.trim(),
    themeColor: form.theme.themeColor.trim(),
  },
  cms: {
    announcement: form.cms.announcement.trim(),
    promoMessages: form.cms.promoMessages,
    copyright: form.cms.copyright.trim(),
    about: form.cms.about.trim(),
  },
  slides: form.slides.map(({ _key, ...rest }) => ({
    title: rest.title.trim(),
    subtitle: rest.subtitle.trim(),
    badge: rest.badge.trim(),
    image: rest.image.trim(),
    ctaText: rest.ctaText.trim(),
    ctaLink: rest.ctaLink.trim(),
  })),
  seo: {
    title: form.seo.title.trim(),
    keywords: form.seo.keywords.trim(),
    description: form.seo.description.trim(),
    ogTitle: form.seo.ogTitle.trim(),
    ogDescription: form.seo.ogDescription.trim(),
    ogImage: form.seo.ogImage.trim(),
  },
  pixel: {
    pixelId: form.pixel.pixelId.trim(),
    accessToken: form.pixel.accessToken.trim(),
    testEventCode: form.pixel.testEventCode.trim(),
    enabled: Boolean(form.pixel.enabled),
  },
});

// Extracts a list of site configs regardless of wrapper shape
export const extractSiteConfigsList = (res) => {
  const payload = res?.data?.data ?? res?.data ?? [];
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload.items)) return payload.items;
  if (Array.isArray(payload.configs)) return payload.configs;
  return [];
};

// Extracts an uploaded file URL from the upload endpoint response
export const extractUploadedUrl = (res) => {
  const root = res?.data ?? {};
  const nested = root?.data ?? {};
  return root.url || root.path || root.fileUrl || nested.url || nested.path || nested.fileUrl || '';
};

// Builds a short 2-letter monogram fallback from a brand name
export const getBrandInitials = (name) => {
  const cleaned = String(name || 'WL').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};
