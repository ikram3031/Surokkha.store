import { API_BASE_URL, PRODUCTS_PAGE_LIMIT, SITE_DOMAIN, SITE_SLUG } from '../config';
import { Category, Product, ProductVariant, Review } from '../types';

export interface DynamicSiteSlide {
  title: string;
  subtitle: string;
  badge: string;
  image: string;
  ctaText: string;
  ctaLink: string;
}

export interface DynamicSiteConfig {
  name: string;
  domain: string;
  slug: string;
  orderPrefix: string;
  branding: {
    primaryLogo: string;
    darkLogo: string;
    favicon: string;
  };
  contact: {
    email: string;
    phone: string;
    whatsappNumber: string;
    address: string;
    facebookUrl: string;
    instagramUrl: string;
  };
  cms: {
    announcement: string;
    promoMessages: string[];
    copyright: string;
    about: string;
  };
  slides: DynamicSiteSlide[];
  theme?: {
    colors?: {
      primary?: string;
      secondary?: string;
      accent?: string;
      button?: string;
      text?: string;
      background?: string;
      sectionBackground?: string;
      bgDark?: string;
      surface?: string;
      card?: string;
    };
  };
  seo: {
    title: string;
    description: string;
  };
}

const DEFAULT_FALLBACK_IMAGE = '/assets/Products/BunnyPlush_Raw (1).png';

// Resolves a relative or absolute asset URL against the API base URL
export const resolveAssetUrl = (raw?: string): string => {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (val.startsWith('http://') || val.startsWith('https://') || val.startsWith('data:')) {
    return val;
  }
  if (val.startsWith('/uploads/')) {
    return `${API_BASE_URL}${val}`;
  }
  return val.startsWith('/') ? val : `/${val}`;
};

// Maps a backend product record into the KawaiiKutir Product shape
const mapBackendProduct = (raw: Record<string, any>): Product => {
  const id = String(raw.id || raw._id || raw.did || raw.slug || '');
  const title = String(raw.name || raw.title || 'Kawaii Item').trim();
  const variantsRaw = Array.isArray(raw.variants) ? raw.variants : [];
  const variants: ProductVariant[] = variantsRaw.map((v: Record<string, any>, idx: number) => ({
    id: String(v._id || v.sku || `${id}-v-${idx}`),
    name: String(v.size || v.name || `Option ${idx + 1}`),
    image: resolveAssetUrl(v.imageUrl || v.image) || undefined,
    inStock: String(v.stockStatus || 'instock') !== 'outofstock',
  }));

  const firstVariantPrice = variantsRaw[0] ? Number(variantsRaw[0].offerPrice ?? variantsRaw[0].price ?? 0) : 0;
  const firstVariantReg = variantsRaw[0] ? Number(variantsRaw[0].price ?? 0) : 0;
  const basePrice = raw.type === 'variant' && firstVariantPrice > 0
    ? firstVariantPrice
    : Number(raw.offerPrice ?? raw.price ?? 0);
  const regularPrice = raw.type === 'variant' && firstVariantReg > 0
    ? firstVariantReg
    : Number(raw.price ?? basePrice);

  const mainImg = resolveAssetUrl(raw.imageUrl || raw.thumbnailUrl) || DEFAULT_FALLBACK_IMAGE;
  const galleryImgs = Array.isArray(raw.gallery)
    ? raw.gallery.map((g: string) => resolveAssetUrl(g)).filter(Boolean)
    : [];
  const images = Array.from(new Set([mainImg, ...galleryImgs]));

  const firstCat = Array.isArray(raw.categories) && raw.categories[0]
    ? raw.categories[0]
    : raw.category;
  const categoryId = typeof firstCat === 'object' && firstCat !== null
    ? String(firstCat.slug || firstCat.name || 'all').toLowerCase()
    : String(firstCat || 'all').toLowerCase();

  return {
    id,
    title,
    subtitle: String(raw.shortDescription || raw.subtitle || raw.description || '').slice(0, 110),
    category: (categoryId || 'all') as Product['category'],
    price: basePrice,
    originalPrice: regularPrice > basePrice ? regularPrice : undefined,
    rating: Number(raw.rating ?? 4.9),
    reviewCount: Number(raw.reviewCount ?? 0),
    images,
    placeholderColor: '#fce7f3',
    description: String(raw.longDescription || raw.description || ''),
    features: Array.isArray(raw.features) ? raw.features : [],
    inStock: raw.isActive !== false && String(raw.stockStatus || 'instock') !== 'outofstock',
    stockCount: Number(raw.stockCount ?? 15),
    isNew: Boolean(raw.isNew),
    isBestseller: Boolean(raw.isBestseller),
    variants: variants.length > 0 ? variants : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    reviews: Array.isArray(raw.reviews) ? raw.reviews : [],
  };
};

// Performs a JSON fetch with safe error handling returning null on failure
const safeFetchJson = async <T>(url: string, init?: RequestInit): Promise<T | null> => {
  try {
    const res = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        'x-tenant-domain': SITE_DOMAIN,
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
};

// Fetches dynamic storefront site configuration from the backend
export const fetchSiteConfig = async (): Promise<Partial<DynamicSiteConfig> | null> => {
  const payload = await safeFetchJson<{ status?: string; data?: Partial<DynamicSiteConfig> }>(
    `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(SITE_DOMAIN)}`
  );
  return payload?.data || null;
};

// Fetches a paginated list of products from the backend
export const fetchProductsPage = async (
  skip = 0,
  limit = PRODUCTS_PAGE_LIMIT
): Promise<{ products: Product[]; hasMore: boolean }> => {
  const payload = await safeFetchJson<{
    status?: string;
    data?: Record<string, any>[];
    products?: Record<string, any>[];
    total?: number;
  }>(`${API_BASE_URL}/api/v1/kawaii-products?skip=${skip}&limit=${limit}&site=${encodeURIComponent(SITE_SLUG)}`);

  const rawList = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.products)
      ? payload.products
      : [];

  if (rawList.length === 0) {
    return { products: [], hasMore: false };
  }

  const mapped = rawList.map(mapBackendProduct);
  const total = typeof payload?.total === 'number' ? payload.total : skip + mapped.length;
  return {
    products: mapped,
    hasMore: mapped.length === limit && skip + mapped.length < total,
  };
};

// Fetches dynamic categories from the backend
export const fetchCategories = async (): Promise<Category[]> => {
  const payload = await safeFetchJson<{ data?: Record<string, any>[]; categories?: Record<string, any>[] }>(
    `${API_BASE_URL}/api/v1/categories?skip=0&limit=50`
  );
  const rawList = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.categories)
      ? payload.categories
      : [];

  return rawList.map((cat) => ({
    id: String(cat.slug || cat.name || cat._id || '').toLowerCase() as Category['id'],
    name: String(cat.name || 'Category'),
    icon: String(cat.icon || '🌸'),
    count: Number(cat.productCount ?? cat.count ?? 0),
    description: String(cat.description || ''),
    bannerImage: resolveAssetUrl(cat.image || cat.bannerImage) || DEFAULT_FALLBACK_IMAGE,
  }));
};

// Fetches dynamic customer reviews from the backend
export const fetchReviews = async (): Promise<Review[]> => {
  const payload = await safeFetchJson<{ data?: Record<string, any>[]; reviews?: Record<string, any>[] }>(
    `${API_BASE_URL}/api/v1/reviews?skip=0&limit=12`
  );
  const rawList = Array.isArray(payload?.data)
    ? payload.data
    : Array.isArray(payload?.reviews)
      ? payload.reviews
      : [];

  return rawList.map((rev, idx) => ({
    id: String(rev._id || rev.id || idx),
    userName: String(rev.customerName || rev.userName || rev.author || 'Customer'),
    avatar: resolveAssetUrl(rev.avatar) || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    rating: Number(rev.rating ?? 5),
    date: String(rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : rev.date || 'Recently'),
    comment: String(rev.comment || rev.review || ''),
    verifiedPurchase: Boolean(rev.verifiedPurchase ?? true),
    image: resolveAssetUrl(rev.image) || undefined,
  }));
};

// Submits a newsletter subscription email to the backend
export const subscribeNewsletter = async (email: string): Promise<boolean> => {
  const res = await safeFetchJson<{ status?: string }>(
    `${API_BASE_URL}/api/v1/subscribers`,
    {
      method: 'POST',
      body: JSON.stringify({ email, site: SITE_SLUG, domain: SITE_DOMAIN }),
    }
  );
  return Boolean(res);
};

// Submits a storefront order to the backend
export const submitStorefrontOrder = async (orderPayload: Record<string, any>): Promise<Record<string, any> | null> => {
  return safeFetchJson<Record<string, any>>(
    `${API_BASE_URL}/api/v1/orders`,
    {
      method: 'POST',
      body: JSON.stringify({
        ...orderPayload,
        siteSlug: SITE_SLUG,
        clientDomain: SITE_DOMAIN,
      }),
    }
  );
};
