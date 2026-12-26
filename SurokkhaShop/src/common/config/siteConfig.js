// Normalizes a phone number to local 01XXXXXXXXX Bangladeshi format
export const formatLocalPhone = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '01600905774';
  if (digits.startsWith('8801')) return digits.slice(2);
  if (digits.startsWith('1') && digits.length === 10) return `0${digits}`;
  return digits;
};

// Builds a normalized WhatsApp URL with country code 88 added once
export const getWhatsappUrl = (phone, text) => {
  const local = formatLocalPhone(phone);
  const base = `https://wa.me/88${local}`;
  if (typeof text === 'string' && text.length > 0) {
    return `${base}?text=${encodeURIComponent(text)}`;
  }
  return base;
};

// Builds a normalized telephone link with +88 country code
export const getTelUrl = (phone) => {
  const local = formatLocalPhone(phone);
  return `tel:+88${local}`;
};

// Resolves site configuration for Surokkha Shop with health and wellness defaults
export const getSiteConfig = () => {
  const siteKey = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_KEY) || 'ssh';

  const domain = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SITE_DOMAIN) || 'surokkha.shop';

  const brandName = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_BRAND_NAME) || 'Surokkha Shop';

  const orderPrefix = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ORDER_PREFIX) || 'SH';

  const pixelId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_META_PIXEL_ID) || '';

  const domainVerification = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FACEBOOK_DOMAIN_VERIFICATION) || '';

  const gaMeasurementId = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_GA_MEASUREMENT_ID) || 'G-3JHW9WK6GG';

  const apiBaseUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || 'https://api.surokkha.shop';

  const supportEmail = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPPORT_EMAIL) || 'support@surokkha.shop';

  const supportPhone = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_SUPPORT_PHONE) || '01600905774';

  const whatsappNumber = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_WHATSAPP_NUMBER) || '01600905774';

  const facebookUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FACEBOOK_URL) || 'https://www.facebook.com/plexivia.online.bd';

  const instagramUrl = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_INSTAGRAM_URL) || 'https://instagram.com/surokkha.shop';

  const siteTitle = 'সুরক্ষা | Surokkha Shop – স্বাস্থ্য ও সুস্থতা এবং পার্সোনাল কেয়ার অনলাইন শপ';

  const siteDescription =
    'সুরক্ষা (Surokkha Shop) – বাংলাদেশে প্রিমিয়াম স্বাস্থ্য, সুস্থতা ও পার্সোনাল কেয়ার পণ্য অনলাইনে কিনুন। ক্যাশ অন ডেলিভারি এবং সারা দেশে দ্রুত হোম ডেলিভারি।';

  const siteDescriptionEn =
    'Surokkha Shop – Premium health, wellness and personal care essentials online in Bangladesh.';

  const slogan = 'স্বাস্থ্য ও সুস্থতায় আপনার বিশ্বস্ত সঙ্গী';

  const sloganEn = 'Your Trusted Partner in Health & Wellness';

  const categories = ['Personal Care', 'Skin Care', 'Health & Wellness', 'Daily Essentials', 'Wellness Combo'];

  const categoriesBn = ['পার্সোনাল কেয়ার', 'স্কিন কেয়ার', 'স্বাস্থ্য ও সুস্থতা', 'দৈনন্দিন প্রয়োজনীয়', 'ওয়েলনেস কম্বো'];

  const meta = {
    title: siteTitle,
    description: siteDescription,
    keywords: 'স্বাস্থ্য ও সুস্থতা, পার্সোনাল কেয়ার, স্কিন কেয়ার, Health & Wellness, Personal Care, Wellness Essentials',
    ogImage: 'https://surokkha.shop/fav.png',
  };

  return {
    siteKey,
    domain,
    brandName,
    orderPrefix,
    pixelId,
    domainVerification,
    gaMeasurementId,
    apiBaseUrl,
    supportEmail,
    supportPhone,
    whatsappNumber,
    facebookUrl,
    instagramUrl,
    siteTitle,
    siteDescription,
    siteDescriptionEn,
    slogan,
    sloganEn,
    categories,
    categoriesBn,
    meta,
    branding: {
      primaryLogo: '',
      darkLogo: '',
      favicon: '',
    },
  };
};

export const SITE_CONFIG = getSiteConfig();

// Returns the active site support phone number in local 01XXXXXXXXX display format
export const getSitePhoneDisplay = () => formatLocalPhone(SITE_CONFIG.supportPhone || SITE_CONFIG.whatsappNumber);

// Returns the active site WhatsApp URL with optional pre-filled message text
export const getSiteWhatsappUrl = (text) => getWhatsappUrl(SITE_CONFIG.whatsappNumber || SITE_CONFIG.supportPhone, text);

// Returns the active site telephone link URL
export const getSiteTelUrl = () => getTelUrl(SITE_CONFIG.supportPhone || SITE_CONFIG.whatsappNumber);

// Merges runtime storefront configuration from the backend into the active SITE_CONFIG object
export const updateSiteConfig = (remote) => {
  if (!remote || typeof remote !== 'object') return SITE_CONFIG;
  if (typeof remote.slug === 'string' && remote.slug.trim()) {
    SITE_CONFIG.siteKey = remote.slug.trim();
  }
  if (typeof remote.domain === 'string' && remote.domain.trim()) {
    SITE_CONFIG.domain = remote.domain.trim();
  }
  if (typeof remote.name === 'string' && remote.name.trim()) {
    SITE_CONFIG.brandName = remote.name.trim();
  }
  if (typeof remote.orderPrefix === 'string' && remote.orderPrefix.trim()) {
    SITE_CONFIG.orderPrefix = remote.orderPrefix.trim();
  }
  const remotePixelId = remote.pixel?.pixelId || remote.trackingConfig?.meta?.pixelId;
  if (typeof remotePixelId === 'string' && remotePixelId.trim()) {
    SITE_CONFIG.pixelId = remotePixelId.trim();
  }
  if (remote.contact && typeof remote.contact === 'object') {
    if (typeof remote.contact.email === 'string' && remote.contact.email.trim()) {
      SITE_CONFIG.supportEmail = remote.contact.email.trim();
    }
    if (typeof remote.contact.phone === 'string' && remote.contact.phone.trim()) {
      SITE_CONFIG.supportPhone = formatLocalPhone(remote.contact.phone.trim());
    }
    if (typeof remote.contact.whatsappNumber === 'string' && remote.contact.whatsappNumber.trim()) {
      SITE_CONFIG.whatsappNumber = formatLocalPhone(remote.contact.whatsappNumber.trim());
    }
    if (typeof remote.contact.facebookUrl === 'string' && remote.contact.facebookUrl.trim()) {
      SITE_CONFIG.facebookUrl = remote.contact.facebookUrl.trim();
    }
    if (typeof remote.contact.instagramUrl === 'string' && remote.contact.instagramUrl.trim()) {
      SITE_CONFIG.instagramUrl = remote.contact.instagramUrl.trim();
    }
  }
  if (remote.seo && typeof remote.seo === 'object') {
    if (typeof remote.seo.title === 'string' && remote.seo.title.trim()) {
      SITE_CONFIG.siteTitle = remote.seo.title.trim();
      SITE_CONFIG.meta.title = remote.seo.title.trim();
    }
    if (typeof remote.seo.description === 'string' && remote.seo.description.trim()) {
      SITE_CONFIG.siteDescription = remote.seo.description.trim();
      SITE_CONFIG.meta.description = remote.seo.description.trim();
    }
    if (typeof remote.seo.keywords === 'string' && remote.seo.keywords.trim()) {
      SITE_CONFIG.meta.keywords = remote.seo.keywords.trim();
    }
    if (typeof remote.seo.ogImage === 'string' && remote.seo.ogImage.trim()) {
      SITE_CONFIG.meta.ogImage = remote.seo.ogImage.trim();
    }
  }
  if (remote.branding && typeof remote.branding === 'object') {
    SITE_CONFIG.branding = {
      primaryLogo: typeof remote.branding.primaryLogo === 'string' ? remote.branding.primaryLogo.trim() : SITE_CONFIG.branding.primaryLogo,
      darkLogo: typeof remote.branding.darkLogo === 'string' ? remote.branding.darkLogo.trim() : SITE_CONFIG.branding.darkLogo,
      favicon: typeof remote.branding.favicon === 'string' ? remote.branding.favicon.trim() : SITE_CONFIG.branding.favicon,
    };
  }
  return SITE_CONFIG;
};

export default SITE_CONFIG;
