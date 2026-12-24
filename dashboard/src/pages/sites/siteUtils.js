export const CATALOG_COLLECTION_OPTIONS = [
  { value: 'products', label: 'Products Collection (products · /api/v1/products)' },
  { value: 'store_products', label: 'Store Products Collection (store_products · /api/v1/store-products)' },
  { value: 'plexi_products', label: 'Plexi Products Collection (plexi_products · /api/v1/plexi-products)' },
  { value: 'items', label: 'Items Collection (items · /api/v1/items)' },
];

// Formats a stored catalogCollection key into a human-readable display label
export const getCatalogCollectionLabel = (collection) => {
  if (collection === 'store_products') return 'Store Products';
  if (collection === 'plexi_products') return 'Plexi Products';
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
