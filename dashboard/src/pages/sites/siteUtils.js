export const CATALOG_COLLECTION_OPTIONS = [
  { value: 'products', label: 'Products Collection (products · /api/v1/products)' },
  { value: 'store_products', label: 'Store Products Collection (store_products · /api/v1/store-products)' },
  { value: 'kawaii_products', label: 'KawaiiKutir Products Collection (kawaii_products · /api/v1/kawaii-products)' },
  { value: 'items', label: 'Items Collection (items · /api/v1/items)' },
];

// Formats a stored catalogCollection key into a human-readable display label
export const getCatalogCollectionLabel = (collection) => {
  if (collection === 'store_products') return 'Store Products';
  if (collection === 'kawaii_products') return 'KawaiiKutir Products';
  if (collection === 'products') return 'Products';
  return 'Items';
};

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
  'Noto Sans Bengali',
];

export const BRANDING_SLOTS = [
  { key: 'primaryLogo', label: 'Primary Logo', hint: 'Header & light background logo (PNG/WebP/SVG)' },
  { key: 'darkLogo', label: 'Dark / Footer Logo', hint: 'Footer & dark background logo (PNG/WebP/SVG)' },
  { key: 'invoiceLogo', label: 'Invoice Logo', hint: 'A4 invoice, WhatsApp invoice & email logo (light background PNG/WebP)' },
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

// Creates a blank bilingual trust item entry for the journal CMS
export const createEmptyTrustItem = () => ({
  titleEn: '',
  titleBn: '',
  descriptionEn: '',
  descriptionBn: '',
});

// Normalizes the bilingual journal and editorial pages CMS object into form state
export const buildJournalCmsForm = (journal) => {
  const src = journal && typeof journal === 'object' ? journal : {};
  const about = src.about && typeof src.about === 'object' ? src.about : {};
  const privacy = src.privacy && typeof src.privacy === 'object' ? src.privacy : {};
  const contact = src.contact && typeof src.contact === 'object' ? src.contact : {};
  const rawTrust = Array.isArray(src.trustItems) ? src.trustItems : [];
  const trustItems = Array.from({ length: Math.max(3, rawTrust.length) }, (_unused, idx) => {
    const item = rawTrust[idx] && typeof rawTrust[idx] === 'object' ? rawTrust[idx] : {};
    return {
      titleEn: String(item.titleEn || ''),
      titleBn: String(item.titleBn || ''),
      descriptionEn: String(item.descriptionEn || ''),
      descriptionBn: String(item.descriptionBn || ''),
    };
  });
  return {
    brandTaglineEn: String(src.brandTaglineEn || ''),
    brandTaglineBn: String(src.brandTaglineBn || ''),
    heroEyebrowEn: String(src.heroEyebrowEn || ''),
    heroEyebrowBn: String(src.heroEyebrowBn || ''),
    heroTitleBeforeEn: String(src.heroTitleBeforeEn || ''),
    heroTitleBeforeBn: String(src.heroTitleBeforeBn || ''),
    heroTitleAccentEn: String(src.heroTitleAccentEn || ''),
    heroTitleAccentBn: String(src.heroTitleAccentBn || ''),
    heroTitleAfterEn: String(src.heroTitleAfterEn || ''),
    heroTitleAfterBn: String(src.heroTitleAfterBn || ''),
    heroCopyEn: String(src.heroCopyEn || ''),
    heroCopyBn: String(src.heroCopyBn || ''),
    heroPrimaryCtaEn: String(src.heroPrimaryCtaEn || ''),
    heroPrimaryCtaBn: String(src.heroPrimaryCtaBn || ''),
    heroSecondaryCtaEn: String(src.heroSecondaryCtaEn || ''),
    heroSecondaryCtaBn: String(src.heroSecondaryCtaBn || ''),
    heroNoteLeadEn: String(src.heroNoteLeadEn || ''),
    heroNoteLeadBn: String(src.heroNoteLeadBn || ''),
    heroNoteTailEn: String(src.heroNoteTailEn || ''),
    heroNoteTailBn: String(src.heroNoteTailBn || ''),
    heroLabelEyebrowEn: String(src.heroLabelEyebrowEn || ''),
    heroLabelEyebrowBn: String(src.heroLabelEyebrowBn || ''),
    heroLabelTitleEn: String(src.heroLabelTitleEn || ''),
    heroLabelTitleBn: String(src.heroLabelTitleBn || ''),
    featuredEyebrowEn: String(src.featuredEyebrowEn || ''),
    featuredEyebrowBn: String(src.featuredEyebrowBn || ''),
    featuredHeadingEn: String(src.featuredHeadingEn || ''),
    featuredHeadingBn: String(src.featuredHeadingBn || ''),
    featuredIntroEn: String(src.featuredIntroEn || ''),
    featuredIntroBn: String(src.featuredIntroBn || ''),
    browseEyebrowEn: String(src.browseEyebrowEn || ''),
    browseEyebrowBn: String(src.browseEyebrowBn || ''),
    browseHeadingEn: String(src.browseHeadingEn || ''),
    browseHeadingBn: String(src.browseHeadingBn || ''),
    newsletterEyebrowEn: String(src.newsletterEyebrowEn || ''),
    newsletterEyebrowBn: String(src.newsletterEyebrowBn || ''),
    newsletterHeadingEn: String(src.newsletterHeadingEn || ''),
    newsletterHeadingBn: String(src.newsletterHeadingBn || ''),
    newsletterCopyEn: String(src.newsletterCopyEn || ''),
    newsletterCopyBn: String(src.newsletterCopyBn || ''),
    trustItems,
    about: {
      eyebrowEn: String(about.eyebrowEn || ''),
      eyebrowBn: String(about.eyebrowBn || ''),
      headingEn: String(about.headingEn || ''),
      headingBn: String(about.headingBn || ''),
      introEn: String(about.introEn || ''),
      introBn: String(about.introBn || ''),
      whyHeadingEn: String(about.whyHeadingEn || ''),
      whyHeadingBn: String(about.whyHeadingBn || ''),
      whyBodyEn: String(about.whyBodyEn || ''),
      whyBodyBn: String(about.whyBodyBn || ''),
      standardHeadingEn: String(about.standardHeadingEn || ''),
      standardHeadingBn: String(about.standardHeadingBn || ''),
      standardBodyEn: String(about.standardBodyEn || ''),
      standardBodyBn: String(about.standardBodyBn || ''),
    },
    privacy: {
      eyebrowEn: String(privacy.eyebrowEn || ''),
      eyebrowBn: String(privacy.eyebrowBn || ''),
      headingEn: String(privacy.headingEn || ''),
      headingBn: String(privacy.headingBn || ''),
      introEn: String(privacy.introEn || ''),
      introBn: String(privacy.introBn || ''),
      collectHeadingEn: String(privacy.collectHeadingEn || ''),
      collectHeadingBn: String(privacy.collectHeadingBn || ''),
      collectBodyEn: String(privacy.collectBodyEn || ''),
      collectBodyBn: String(privacy.collectBodyBn || ''),
      notDoHeadingEn: String(privacy.notDoHeadingEn || ''),
      notDoHeadingBn: String(privacy.notDoHeadingBn || ''),
      notDoBodyEn: String(privacy.notDoBodyEn || ''),
      notDoBodyBn: String(privacy.notDoBodyBn || ''),
      questionsHeadingEn: String(privacy.questionsHeadingEn || ''),
      questionsHeadingBn: String(privacy.questionsHeadingBn || ''),
      questionsBeforeEn: String(privacy.questionsBeforeEn || ''),
      questionsBeforeBn: String(privacy.questionsBeforeBn || ''),
      email: String(privacy.email || ''),
      questionsAfterEn: String(privacy.questionsAfterEn || ''),
      questionsAfterBn: String(privacy.questionsAfterBn || ''),
    },
    contact: {
      eyebrowEn: String(contact.eyebrowEn || ''),
      eyebrowBn: String(contact.eyebrowBn || ''),
      headingEn: String(contact.headingEn || ''),
      headingBn: String(contact.headingBn || ''),
      introEn: String(contact.introEn || ''),
      introBn: String(contact.introBn || ''),
      boxHeadingEn: String(contact.boxHeadingEn || ''),
      boxHeadingBn: String(contact.boxHeadingBn || ''),
      email: String(contact.email || ''),
      sendCtaEn: String(contact.sendCtaEn || ''),
      sendCtaBn: String(contact.sendCtaBn || ''),
      storeNoteEn: String(contact.storeNoteEn || ''),
      storeNoteBn: String(contact.storeNoteBn || ''),
    },
  };
};

// Extracts a valid 6-digit hex color for native HTML color pickers
export const toSafePickerHex = (value, fallback = '#000000') => {
  if (typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value.trim())) {
    return value.trim();
  }
  return fallback;
};

// Extracts a list of storefronts regardless of API response wrapper shape
export const extractStorefrontsList = (res) => {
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

// Builds a short 2-letter monogram fallback from a storefront name
export const getBrandInitials = (name) => {
  const cleaned = String(name || 'ST').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};
