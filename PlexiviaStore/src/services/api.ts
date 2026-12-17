import { CatalogCollection, getBrowserTenantDomain } from '../config/tenants';

export const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'https://api.plexivia.online';

// Builds CORS-safe request headers without triggering preflights on public GET calls
export const getTenantHeaders = (
  extra: Record<string, string> = {}
): Record<string, string> => {
  return { ...extra };
};

// Resolves a relative media path into a full URL against API_BASE_URL
export const resolveMediaUrl = (path?: string): string => {
  if (!path) return '';
  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('data:') ||
    path.startsWith('blob:') ||
    path.startsWith('/assets/')
  ) {
    return path;
  }
  const cleanBase = API_BASE_URL.replace(/\/$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
};

// Returns the active tenant primary logo URL with a default fallback
export const getDynamicLogoUrl = (): string => {
  if (typeof window !== 'undefined' && window.__SITE_CONFIG__?.branding?.primaryLogo) {
    return resolveMediaUrl(window.__SITE_CONFIG__.branding.primaryLogo);
  }
  return '/assets/plexiStore.png';
};

export interface ApiResponse<T> {
  status?: string;
  success?: boolean;
  message?: string;
  data: T;
  pagination?: {
    total: number;
    page: number;
    pages: number;
    limit: number;
  };
}

export interface OrderItemPayload {
  productId?: string;
  itemId?: string;
  itemType?: 'item' | 'product';
  name: string;
  quantity: number;
  price: number;
  subtotal: number;
  image?: string;
}

export interface CreateOrderPayload {
  billingInfo: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    district: string;
    postalCode?: string;
  };
  items: OrderItemPayload[];
  paymentMethod: 'cod' | 'bkash' | 'card' | string;
  subtotal: number;
  shippingCost: number;
  total: number;
  notes?: string;
  couponCode?: string;
  orderPrefix?: string;
  clientDomain?: string;
  siteKey?: string;
  fbp?: string;
  fbc?: string | null;
  externalId?: string;
}

export interface ContactPayload {
  name: string;
  email: string;
  phone?: string;
  subject?: string;
  message: string;
}

export interface SpecialOfferLeadPayload {
  sessionId: string;
  eventId: string;
  eventType: 'Lead';
  skipIfSpam: boolean;
  fullName: string;
  phone: string;
  address: string;
  district: string;
  cartTotal?: number;
  items?: Array<{
    slug?: string;
    name: string;
    quantity: number;
    unitPrice: number;
  }>;
  fbp?: string;
  fbc?: string | null;
  externalId?: string;
  sourceUrl?: string;
  customData?: {
    content_name?: string;
  };
}

// Fetches public tenant site configuration from backend API
export const apiGetSiteConfig = async (domain?: string) => {
  const targetDomain = domain || getBrowserTenantDomain();
  const res = await fetch(
    `${API_BASE_URL}/api/v1/site-config?domain=${encodeURIComponent(targetDomain)}`,
    {
      headers: getTenantHeaders({ Accept: 'application/json' }),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch site config: ${res.statusText}`);
  }
  return res.json();
};

// Fetches public catalog items or products from backend API using skip/limit pagination
export const apiGetItems = async (
  params?: {
    category?: string;
    search?: string;
    limit?: number;
    skip?: number;
    page?: number;
  },
  collection: CatalogCollection = 'items'
) => {
  const searchParams = new URLSearchParams();
  if (params?.category && params.category !== 'All') {
    searchParams.append('category', params.category);
  }
  if (params?.search) {
    searchParams.append('search', params.search);
  }
  const safeLimit = params?.limit && params.limit > 0 ? Math.min(params.limit, 24) : 12;
  searchParams.append('limit', String(safeLimit));
  if (typeof params?.skip === 'number' && params.skip >= 0) {
    searchParams.append('skip', String(params.skip));
  } else if (params?.page && params.page > 0) {
    searchParams.append('skip', String((params.page - 1) * safeLimit));
  } else {
    searchParams.append('skip', '0');
  }

  const endpoint = collection === 'products' ? 'products' : 'items';
  const queryStr = searchParams.toString() ? `?${searchParams.toString()}` : '';
  const res = await fetch(`${API_BASE_URL}/api/v1/${endpoint}${queryStr}`, {
    headers: getTenantHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${endpoint}: ${res.statusText}`);
  }
  return res.json();
};

// Fetches single item or product details by ID, DID, or slug
export const apiGetItemById = async (
  id: string,
  collection: CatalogCollection = 'items'
) => {
  const endpoint = collection === 'products' ? 'products' : 'items';
  const res = await fetch(`${API_BASE_URL}/api/v1/${endpoint}/${encodeURIComponent(id)}`, {
    headers: getTenantHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${endpoint === 'products' ? 'product' : 'item'}: ${res.statusText}`);
  }
  return res.json();
};

export const apiGetProducts = apiGetItems;
export const apiGetProductById = apiGetItemById;

// Fetches dashboard-configured product showcases (featured, onSale, bestSeller)
export const apiGetStoreUtils = async () => {
  const res = await fetch(`${API_BASE_URL}/api/v1/store-utils`, {
    headers: getTenantHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch store utils: ${res.statusText}`);
  }
  return res.json();
};

// Fetches paginated category list from backend API
export const apiGetCategories = async (skip = 0, limit = 24) => {
  const res = await fetch(
    `${API_BASE_URL}/api/v1/categories?skip=${encodeURIComponent(String(skip))}&limit=${encodeURIComponent(String(limit))}`,
    {
      headers: getTenantHeaders(),
    }
  );
  if (!res.ok) {
    throw new Error(`Failed to fetch categories: ${res.statusText}`);
  }
  return res.json();
};

// Submits a new customer checkout order to backend API
export const apiCreateOrder = async (payload: CreateOrderPayload) => {
  const res = await fetch(`${API_BASE_URL}/api/v1/orders/new-order`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to place order');
  }
  return data;
};

// Submits customer contact form message
export const apiSubmitContact = async (payload: ContactPayload) => {
  const res = await fetch(`${API_BASE_URL}/api/v1/contact`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to send message');
  }
  return data;
};

// Submits customer newsletter subscription
export const apiSubscribeNewsletter = async (email: string) => {
  const res = await fetch(`${API_BASE_URL}/api/v1/subscribers`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to subscribe');
  }
  return data;
};

// Authenticates an existing customer via backend customer-auth API
export const apiLogin = async (email: string, password: string) => {
  const res = await fetch(`${API_BASE_URL}/api/v1/customer-auth/login`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Invalid email or password');
  }
  return data;
};

// Registers a new customer account via backend customer-auth API
export const apiRegister = async (payload: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}) => {
  const res = await fetch(`${API_BASE_URL}/api/v1/customer-auth/register`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      ...(payload.phone ? { phone: payload.phone.trim() } : {}),
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Registration failed');
  }
  return data;
};

// Checks whether a phone number is flagged on the backend spam list
export const apiCheckLeadSpam = async (phone: string): Promise<{ isSpam: boolean }> => {
  const res = await fetch(`${API_BASE_URL}/api/v1/checkout-leads/check-spam`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ phone }),
  });
  const data = await res.json().catch(() => ({}));
  return { isSpam: Boolean(data?.isSpam) };
};

// Fires server-side InitiateCheckout CAPI event when a user starts the special-offer form
export const apiTrackSpecialOfferInitiateCheckout = async (payload: {
  sessionId: string;
  fbp?: string;
  fbc?: string | null;
  externalId?: string;
  sourceUrl?: string;
  contentName?: string;
}): Promise<void> => {
  try {
    await fetch(`${API_BASE_URL}/api/v1/checkout-leads`, {
      method: 'POST',
      headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        sessionId: payload.sessionId,
        initiateCheckout: true,
        fbp: payload.fbp,
        fbc: payload.fbc,
        externalId: payload.externalId,
        sourceUrl: payload.sourceUrl,
        customData: {
          content_name: payload.contentName || 'Special Offer Lead',
        },
      }),
      keepalive: true,
    });
  } catch {
    return;
  }
};

// Submits a special-offer lead to backend checkout-leads and triggers server CAPI Lead
export const apiSubmitSpecialOfferLead = async (
  payload: SpecialOfferLeadPayload
): Promise<{ saved: boolean; isSpam?: boolean }> => {
  const res = await fetch(`${API_BASE_URL}/api/v1/checkout-leads`, {
    method: 'POST',
    headers: getTenantHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || data.error || 'Failed to submit lead');
  }
  return { saved: Boolean(data?.saved), isSpam: Boolean(data?.isSpam) };
};
