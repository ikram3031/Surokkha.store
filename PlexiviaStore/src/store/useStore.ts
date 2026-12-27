import { create } from 'zustand';
import {
  Product,
  ProductCategory,
  CartItem,
  UserProfile,
  PageView,
  Address,
  OrderRecord,
  SiteWideDirectOffer,
} from '../types';
import {
  getCheckoutSessionId,
  getTrackingMeta,
  resetCheckoutSession,
  trackAddToCart,
  trackOrdered,
} from '../utils/analytics';
import { getDeliveryCharge } from '../utils/deliveryCharge';
import { buildRouteUrl, parseRouteFromLocation } from '../utils/router';

export interface CategoryInfo {
  id: ProductCategory;
  name: string;
  itemCount: number;
  image: string;
  subcategories?: Array<{ id: string; name: string }>;
}
import {
  CatalogCollection,
  getBrowserTenantDomain,
  getFallbackSiteConfig,
  mergeSiteConfig,
} from '../config/tenants';
import {
  apiGetItems,
  apiGetStoreUtils,
  apiGetPromo,
  apiGetCategories,
  apiCreateOrder,
  apiSubmitContact,
  apiLogin,
  apiRegister,
  resolveMediaUrl,
  CreateOrderPayload,
} from '../services/api';

// Resolves the active catalog collection from runtime site config or tenant fallback
export const getActiveCatalogCollection = (): CatalogCollection => {
  const fallback = getFallbackSiteConfig(getBrowserTenantDomain());
  if (typeof window !== 'undefined' && window.__SITE_CONFIG__) {
    return mergeSiteConfig(fallback, window.__SITE_CONFIG__).catalogCollection;
  }
  return fallback.catalogCollection;
};

// Extracts a usable image URL string from a string or media object
const pickImageUrl = (entry: unknown): string => {
  if (typeof entry === 'string' && entry.trim()) return entry.trim();
  if (entry && typeof entry === 'object') {
    const obj = entry as Record<string, unknown>;
    const candidate = obj.url || obj.imageUrl || obj.src || obj.preview;
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return '';
};

// Maps a backend item or product API payload into the storefront Product shape
export const mapApiItemToProduct = (p: any): Product => {
  const firstVariant =
    p?.type === 'variant' && Array.isArray(p.variants) && p.variants.length > 0
      ? p.variants[0]
      : null;

  const basePrice = Number(
    firstVariant ? firstVariant.price : p?.price ?? p?.sellingPrice ?? p?.regularPrice ?? 0
  );
  const rawOffer = firstVariant
    ? firstVariant.offerPrice
    : p?.offerPrice ?? p?.salePrice ?? null;
  const hasOffer = rawOffer != null && Number(rawOffer) > 0 && Number(rawOffer) < basePrice;
  const effectivePrice = hasOffer ? Number(rawOffer) : basePrice;
  const firstCategory = Array.isArray(p?.categories) ? p.categories[0] : null;
  const categoryName =
    (typeof p?.category === 'object' ? p.category?.name : '') ||
    (typeof firstCategory === 'object'
      ? firstCategory?.name
      : typeof firstCategory === 'string'
      ? firstCategory
      : '') ||
    (typeof p?.category === 'string' ? p.category : '') ||
    'General';

  const rawImage =
    pickImageUrl(p?.imageUrl) ||
    pickImageUrl(p?.thumbnailUrl) ||
    pickImageUrl(p?.thumbnail) ||
    pickImageUrl(p?.image) ||
    (Array.isArray(p?.gallery) ? pickImageUrl(p.gallery[0]) : '') ||
    (Array.isArray(p?.images) ? pickImageUrl(p.images[0]) : '') ||
    '';

  return {
    id: String(p?._id || p?.id || p?.did || ''),
    slug: p?.slug || undefined,
    name: p?.name || p?.title || 'Item',
    category: categoryName,
    price: effectivePrice,
    originalPrice: hasOffer ? basePrice : undefined,
    priceFormatted: `৳ ${effectivePrice.toLocaleString()}`,
    image: resolveMediaUrl(rawImage),
    description: p?.description || p?.shortDescription || '',
    features: Array.isArray(p?.features)
      ? p.features
      : p?.specifications && typeof p.specifications === 'object'
      ? Object.entries(p.specifications).map(([k, v]) => `${k}: ${v}`)
      : [],
    inStock: p?.stockStatus ? p.stockStatus === 'instock' : p?.inStock !== false,
    featured: Boolean(p?.isFeatured || p?.featured),
    freeDelivery: p?.freeDelivery === true,
    directOffer: p?.directOffer || null,
  };
};

// Computes whether the current cart qualifies for free delivery via Direct Offers or order threshold
export const isCartFreeDelivery = (
  cart: CartItem[],
  subtotal: number,
  siteWideOffers: SiteWideDirectOffer[] = [],
  isLoggedIn = false
): boolean => {
  if (subtotal <= 0) return true;
  if (cart.some((item) => item.quantity > 0 && item.product.freeDelivery === true)) return true;
  const hasSiteWideFree = siteWideOffers.some(
    (offer) =>
      offer.freeDelivery &&
      (!offer.membersOnly || isLoggedIn) &&
      subtotal >= (Number(offer.minOrderAmount) || 0)
  );
  return hasSiteWideFree || subtotal >= 2000;
};

export interface CheckoutFormData {
  fullName: string;
  email?: string;
  phone: string;
  address: string;
  district: string;
  thana?: string;
  postalCode?: string;
  paymentMethod: 'cod' | 'bkash' | 'card' | string;
  notes?: string;
  couponCode?: string;
}

// Returns responsive pagination limit: 20 on desktop, 10 on mobile
const getProductsPageSize = () =>
  typeof window !== 'undefined' && window.innerWidth >= 1024 ? 20 : 10;

const RECENTLY_VIEWED_STORAGE_KEY = 'plexivia_recently_viewed';
const MAX_RECENTLY_VIEWED = 12;

// Reads recently viewed product IDs from localStorage with safe fallback
const readRecentlyViewedIds = (): string[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENTLY_VIEWED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((id): id is string => typeof id === 'string' && id.length > 0)
      .slice(0, MAX_RECENTLY_VIEWED);
  } catch {
    return [];
  }
};

const INITIAL_ADDRESSES: Address[] = [];

const INITIAL_ORDERS: OrderRecord[] = [];

interface StoreState {
  activePage: PageView;
  selectedProductId: string | null;
  selectedCategory: string;
  searchQuery: string;
  navigateTo: (page: PageView, productId?: string, category?: string) => void;
  syncRouteFromLocation: () => void;

  products: Product[];
  featuredProducts: Product[];
  siteWideOffers: SiteWideDirectOffer[];
  categories: CategoryInfo[];
  productsTotal: number;
  productsSkip: number;
  hasMoreProducts: boolean;
  isLoadingProducts: boolean;
  isLoadingMoreProducts: boolean;
  isLoadingCategories: boolean;
  fetchProducts: (collectionOverride?: CatalogCollection) => Promise<void>;
  loadMoreProducts: (collectionOverride?: CatalogCollection) => Promise<void>;
  fetchCategories: () => Promise<void>;

  // Cart State
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  getCartSubtotal: () => number;
  getCartItemCount: () => number;

  // Checkout & Orders
  isPlacingOrder: boolean;
  orders: OrderRecord[];
  submitOrder: (formData: CheckoutFormData) => Promise<{
    success: boolean;
    orderId?: string;
    message?: string;
  } | null>;

  // Contact Form Submission
  isSubmittingContact: boolean;
  submitContactMessage: (data: {
    name: string;
    email: string;
    phone?: string;
    subject?: string;
    message: string;
  }) => Promise<{
    success: boolean;
    message?: string;
  }>;

  // Wishlist State
  wishlist: string[];
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Recently Viewed State
  recentlyViewedIds: string[];
  recordRecentlyViewed: (productId: string) => void;

  // User Profile & Addresses State
  user: UserProfile | null;
  isLoggedIn: boolean;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string, phone?: string) => Promise<void>;
  logout: () => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  changePassword: (currentPassword: string, newPassword: string) => {
    success: boolean;
    message: string;
  };
  addresses: Address[];
  addAddress: (address: Omit<Address, 'id'>) => void;
  updateAddress: (id: string, updates: Partial<Address>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;

  // Modals & Drawers
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;

  // Micro feedback
  notification: string | null;
  showNotification: (msg: string) => void;
}

const initialRoute = parseRouteFromLocation();

export const useStore = create<StoreState>((set, get) => ({
  activePage: initialRoute.page,
  selectedProductId: initialRoute.productId,
  selectedCategory: initialRoute.category ?? 'All',
  searchQuery: '',
  navigateTo: (page, productId, category) => {
    const nextCategory = category !== undefined ? category : get().selectedCategory;
    const matchedProduct =
      page === 'product-details' && productId
        ? get().products.find((p) => p.id === productId || p.slug === productId) ||
          get().featuredProducts.find((p) => p.id === productId || p.slug === productId)
        : undefined;
    const urlIdentifier = matchedProduct?.slug || productId;
    const nextUrl = buildRouteUrl(page, urlIdentifier, nextCategory);

    if (typeof window !== 'undefined') {
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (currentUrl !== nextUrl) {
        window.history.pushState({ page, productId: productId || null, category: nextCategory }, '', nextUrl);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    set({
      activePage: page,
      selectedProductId: productId || null,
      selectedCategory: nextCategory,
      isMobileMenuOpen: false,
    });
  },
  syncRouteFromLocation: () => {
    const parsed = parseRouteFromLocation();
    set({
      activePage: parsed.page,
      selectedProductId: parsed.productId,
      selectedCategory: parsed.category !== undefined ? parsed.category : get().selectedCategory,
      isMobileMenuOpen: false,
    });
  },

  products: [],
  featuredProducts: [],
  siteWideOffers: [],
  categories: [],
  productsTotal: 0,
  productsSkip: 0,
  hasMoreProducts: false,
  isLoadingProducts: true,
  isLoadingMoreProducts: false,
  isLoadingCategories: true,
  fetchProducts: async (collectionOverride) => {
    set({ isLoadingProducts: true });
    try {
      const collection = collectionOverride || getActiveCatalogCollection();
      const pageSize = getProductsPageSize();
      const [res, utilsRes, promoRes] = await Promise.all([
        apiGetItems({ skip: 0, limit: pageSize }, collection),
        apiGetStoreUtils().catch(() => null),
        apiGetPromo().catch(() => null),
      ]);
      const siteWideOffers = Array.isArray(promoRes?.data?.siteWideOffers)
        ? promoRes.data.siteWideOffers
        : get().siteWideOffers;
      const rawList = res?.data || (Array.isArray(res) ? res : []);
      const mapped: Product[] = Array.isArray(rawList) ? rawList.map(mapApiItemToProduct) : [];
      const inStockMapped = mapped.filter((p) => p.inStock);
      const total = Number(res?.pagination?.total ?? mapped.length);

      const rawFeatured = utilsRes?.data?.featured || utilsRes?.featured || [];
      const featuredIds: string[] = Array.isArray(rawFeatured)
        ? rawFeatured
            .map((v: any) => (typeof v === 'string' ? v : String(v?._id || v?.id || '')))
            .filter(Boolean)
        : [];

      const byId = new Map<string, Product>();
      inStockMapped.forEach((p) => byId.set(String(p.id), p));
      const resolvedFeatured = featuredIds
        .map((id) => byId.get(id))
        .filter((p): p is Product => Boolean(p));

      set({
        products: inStockMapped,
        featuredProducts: resolvedFeatured,
        siteWideOffers,
        productsTotal: total,
        productsSkip: mapped.length,
        hasMoreProducts: mapped.length < total,
        isLoadingProducts: false,
      });
    } catch {
      set({
        products: [],
        featuredProducts: [],
        productsTotal: 0,
        productsSkip: 0,
        hasMoreProducts: false,
        isLoadingProducts: false,
      });
    }
  },
  loadMoreProducts: async (collectionOverride) => {
    const state = get();
    if (state.isLoadingMoreProducts || state.isLoadingProducts || !state.hasMoreProducts) {
      return;
    }
    set({ isLoadingMoreProducts: true });
    try {
      const collection = collectionOverride || getActiveCatalogCollection();
      const pageSize = getProductsPageSize();
      const res = await apiGetItems(
        { skip: state.productsSkip, limit: pageSize },
        collection
      );
      const rawList = res?.data || (Array.isArray(res) ? res : []);
      const mapped: Product[] = Array.isArray(rawList) ? rawList.map(mapApiItemToProduct) : [];
      const inStockMapped = mapped.filter((p) => p.inStock);
      const existingIds = new Set(state.products.map((p) => String(p.id)));
      const merged = [
        ...state.products,
        ...inStockMapped.filter((p) => !existingIds.has(String(p.id))),
      ];
      const nextSkip = state.productsSkip + mapped.length;
      const total = Number(res?.pagination?.total ?? merged.length);
      set({
        products: merged,
        productsTotal: total,
        productsSkip: nextSkip,
        hasMoreProducts: mapped.length > 0 && nextSkip < total,
        isLoadingMoreProducts: false,
      });
    } catch {
      set({ isLoadingMoreProducts: false });
    }
  },
  fetchCategories: async () => {
    set({ isLoadingCategories: true });
    try {
      const res = await apiGetCategories(0, 24);
      const rawList = res?.data || (Array.isArray(res) ? res : []);
      const list = Array.isArray(rawList) ? rawList : [];
      const childrenByParent = new Map<string, Array<{ id: string; name: string }>>();
      list.forEach((c: any) => {
        const parentId = typeof c.parent === 'object' ? c.parent?._id || c.parent?.id : c.parent;
        if (parentId) {
          const key = String(parentId);
          const group = childrenByParent.get(key) || [];
          group.push({ id: String(c._id || c.id || c.name), name: c.name || 'Category' });
          childrenByParent.set(key, group);
        }
      });
      const parents = list.filter((c: any) => {
        const parentId = typeof c.parent === 'object' ? c.parent?._id || c.parent?.id : c.parent;
        return !parentId;
      });
      const mapped: CategoryInfo[] = parents.map((c: any) => {
        const rawId = String(c._id || c.id || c.name);
        return {
          id: (c.name || rawId) as any,
          name: c.name || 'Category',
          itemCount: Number(c.productCount || c.itemCount || 0),
          image: resolveMediaUrl(c.imageUrl || c.image || ''),
          subcategories: childrenByParent.get(rawId) || [],
        };
      });
      set({ categories: mapped, isLoadingCategories: false });
    } catch {
      set({ categories: [], isLoadingCategories: false });
    }
  },

  // Cart
  cart: [],
  isCartOpen: false,
  setIsCartOpen: (open) => set({ isCartOpen: open }),
  addToCart: (product, quantity = 1) => {
    set((state) => {
      const existing = state.cart.find((item) => item.product.id === product.id);
      let updatedCart: CartItem[];
      if (existing) {
        updatedCart = state.cart.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      } else {
        updatedCart = [...state.cart, { product, quantity }];
      }
      return { cart: updatedCart, isCartOpen: true };
    });
    get().showNotification(`Added ${product.name} to cart`);
    trackAddToCart(product, quantity);
  },
  removeFromCart: (productId) => {
    set((state) => ({
      cart: state.cart.filter((item) => item.product.id !== productId),
    }));
  },
  updateQuantity: (productId, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(productId);
      return;
    }
    set((state) => ({
      cart: state.cart.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      ),
    }));
  },
  clearCart: () => set({ cart: [] }),
  getCartSubtotal: () => {
    return get().cart.reduce(
      (sum, item) => sum + item.product.price * item.quantity,
      0
    );
  },
  getCartItemCount: () => {
    return get().cart.reduce((sum, item) => sum + item.quantity, 0);
  },

  // Checkout & Orders
  isPlacingOrder: false,
  orders: INITIAL_ORDERS,
  // Submits a checkout order while preventing concurrent duplicate submissions
  submitOrder: async (formData: CheckoutFormData) => {
    if (get().isPlacingOrder) return null;
    const { cart, getCartSubtotal, siteWideOffers, isLoggedIn } = get();
    const subtotal = getCartSubtotal();
    const shippingCost = isCartFreeDelivery(cart, subtotal, siteWideOffers, isLoggedIn)
      ? 0
      : getDeliveryCharge(formData.district, formData.thana);
    const total = subtotal + shippingCost;

    const activeDomain = getBrowserTenantDomain();
    const activeCatalogCollection = getActiveCatalogCollection();
    const activeItemType: 'item' | 'product' =
      activeCatalogCollection === 'items' ? 'item' : 'product';
    const activeOrderPrefix =
      (typeof window !== 'undefined' && window.__SITE_CONFIG__?.orderPrefix) ||
      getFallbackSiteConfig(activeDomain).orderPrefix;
    const activeSiteSlug =
      (typeof window !== 'undefined' && window.__SITE_CONFIG__?.slug) ||
      getFallbackSiteConfig(activeDomain).slug;

    const payload: CreateOrderPayload = {
      setNewOrderAsLead: true,
      checkoutSessionId: getCheckoutSessionId(),
      billingInfo: {
        fullName: formData.fullName.trim(),
        phone: formData.phone,
        email: (formData.email || '').trim(),
        address: formData.address.trim(),
        district: formData.district,
        thana: (formData.thana || '').trim(),
        city: formData.district,
        postalCode: (formData.postalCode || '').trim(),
      },
      items: cart.map((item) => ({
        itemId: item.product.id,
        productId: item.product.id,
        itemType: activeItemType,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        subtotal: item.product.price * item.quantity,
        image: item.product.image,
      })),
      paymentMethod: formData.paymentMethod,
      subtotal,
      shippingCost,
      shippingFee: shippingCost,
      shippingTotalAmount: shippingCost,
      total,
      notes: formData.notes,
      couponCode: formData.couponCode,
      clientDomain: activeDomain,
      ...(activeOrderPrefix ? { orderPrefix: activeOrderPrefix } : {}),
      siteKey: activeSiteSlug,
      ...getTrackingMeta(),
    };

    set({ isPlacingOrder: true });
    try {
      const res = await apiCreateOrder(payload);
      const orderId = String(
        res.data?.orderNumber || res.orderNumber || res.data?.order?.orderNumber || ''
      ).trim();
      if (!orderId) {
        throw new Error('Order number missing from server response');
      }

      trackOrdered(orderId, cart, total);
      resetCheckoutSession();

      const todayLabel = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      });

      const newOrder: OrderRecord = {
        id: `ord-${Date.now()}`,
        orderNumber: orderId,
        trackingCode: `TRK-${orderId}`,
        date: todayLabel,
        status: 'Confirmed',
        paymentMethod: formData.paymentMethod,
        subtotal,
        shippingCost,
        total,
        shippingAddress: `${formData.address}, ${formData.thana ? `${formData.thana}, ` : ''}${formData.district} ${formData.postalCode || ''}`.trim(),
        items: cart.map((item) => ({
          productId: item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          price: item.product.price,
          image: item.product.image,
        })),
        timeline: [
          {
            step: 'Order Confirmed',
            description: 'Your order has been received and confirmed.',
            date: `${todayLabel} · Just now`,
            completed: true,
          },
          {
            step: 'Packed & Processing',
            description: 'Preparing items at our fulfillment center.',
            date: 'Pending',
            completed: false,
          },
          {
            step: 'Shipped',
            description: 'Awaiting courier dispatch.',
            date: 'Pending',
            completed: false,
          },
          {
            step: 'Out for Delivery',
            description: 'Courier will notify you on arrival.',
            date: 'Pending',
            completed: false,
          },
          {
            step: 'Delivered',
            description: 'Package delivery confirmation.',
            date: 'Estimated 2–3 days',
            completed: false,
          },
        ],
      };

      set((state) => ({
        orders: [newOrder, ...state.orders],
        isPlacingOrder: false,
      }));
      get().clearCart();
      return {
        success: true,
        orderId,
        message: res.message || 'Order placed successfully!',
      };
    } catch (err: any) {
      set({ isPlacingOrder: false });
      throw err;
    }
  },

  // Contact Form Submission
  isSubmittingContact: false,
  submitContactMessage: async (data) => {
    set({ isSubmittingContact: true });
    try {
      const res = await apiSubmitContact(data);
      set({ isSubmittingContact: false });
      return {
        success: true,
        message: res.message || 'Thank you! Your message has been sent successfully.',
      };
    } catch (err: any) {
      set({ isSubmittingContact: false });
      throw err;
    }
  },

  // Wishlist
  wishlist: [],
  toggleWishlist: (productId) => {
    const isPresent = get().wishlist.includes(productId);
    const product = get().products.find((p) => p.id === productId);
    if (isPresent) {
      set((state) => ({
        wishlist: state.wishlist.filter((id) => id !== productId),
      }));
      if (product) get().showNotification(`Removed ${product.name} from wishlist`);
    } else {
      set((state) => ({
        wishlist: [...state.wishlist, productId],
      }));
      if (product) get().showNotification(`Saved ${product.name} to wishlist`);
    }
  },
  isInWishlist: (productId) => {
    return get().wishlist.includes(productId);
  },

  // Recently Viewed
  recentlyViewedIds: readRecentlyViewedIds(),
  recordRecentlyViewed: (productId) => {
    if (!productId) return;
    const next = [
      productId,
      ...get().recentlyViewedIds.filter((id) => id !== productId),
    ].slice(0, MAX_RECENTLY_VIEWED);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(RECENTLY_VIEWED_STORAGE_KEY, JSON.stringify(next));
      } catch {
      }
    }
    set({ recentlyViewedIds: next });
  },

  // User Profile & Addresses
  user: null,
  isLoggedIn: false,
  isProfileOpen: false,
  setIsProfileOpen: (open) => set({ isProfileOpen: open }),
  login: async (email, password) => {
    const res = await apiLogin(email, password);
    const data = res.data || res;
    const token = data.token || data.accessToken || res.token;
    if (token && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('_px_token', token);
      } catch {
        // ignore storage errors
      }
    }
    const u = data.user || data;
    set({
      user: {
        name: u.name || u.fullName || email.split('@')[0],
        email: u.email || email,
        phone: u.phone || undefined,
        avatar: u.avatar || undefined,
      },
      isLoggedIn: true,
      isProfileOpen: false,
    });
  },
  register: async (name, email, password, phone) => {
    const res = await apiRegister({ name, email, password, phone });
    const data = res.data || res;
    const token = data.token || data.accessToken || res.token;
    if (token && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('_px_token', token);
      } catch {
        // ignore storage errors
      }
    }
    const u = data.user || data;
    set({
      user: {
        name: u.name || name,
        email: u.email || email,
        phone: u.phone || phone || undefined,
      },
      isLoggedIn: true,
      isProfileOpen: false,
    });
  },
  logout: () => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem('_px_token');
      } catch {
        // ignore storage errors
      }
    }
    set({
      user: null,
      isLoggedIn: false,
      isProfileOpen: false,
    });
  },
  updateProfile: (updates) => {
    set((state) => ({
      user: state.user ? { ...state.user, ...updates } : null,
    }));
    get().showNotification('Profile updated successfully');
  },
  changePassword: (currentPassword, newPassword) => {
    if (!currentPassword || newPassword.length < 6) {
      return {
        success: false,
        message: 'New password must be at least 6 characters long.',
      };
    }
    get().showNotification('Password changed successfully');
    return {
      success: true,
      message: 'Your password has been updated.',
    };
  },
  addresses: INITIAL_ADDRESSES,
  addAddress: (address) => {
    const id = `addr-${Date.now()}`;
    set((state) => {
      const updatedExisting = address.isDefault
        ? state.addresses.map((a) => ({ ...a, isDefault: false }))
        : state.addresses;
      return {
        addresses: [...updatedExisting, { ...address, id }],
      };
    });
    get().showNotification('New address saved');
  },
  updateAddress: (id, updates) => {
    set((state) => ({
      addresses: state.addresses.map((addr) => {
        if (addr.id === id) {
          return { ...addr, ...updates };
        }
        return updates.isDefault ? { ...addr, isDefault: false } : addr;
      }),
    }));
    get().showNotification('Address updated');
  },
  deleteAddress: (id) => {
    set((state) => {
      const remaining = state.addresses.filter((a) => a.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return { addresses: remaining };
    });
    get().showNotification('Address removed');
  },
  setDefaultAddress: (id) => {
    set((state) => ({
      addresses: state.addresses.map((a) => ({
        ...a,
        isDefault: a.id === id,
      })),
    }));
    get().showNotification('Default delivery address updated');
  },

  // Modals
  isMobileMenuOpen: false,
  setIsMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),
  isSearchOpen: false,
  setIsSearchOpen: (open) => set({ isSearchOpen: open }),

  // Micro feedback
  notification: null,
  showNotification: (msg) => {
    set({ notification: msg });
    setTimeout(() => {
      set({ notification: null });
    }, 2500);
  },
}));
