import { create } from 'zustand';
import { SITE_CONFIG } from '../config/siteConfig';
import { getDeliveryCharge } from '../utils/deliveryCharge';
import {
  trackPageView,
  trackAddToCart,
  trackAddComboToCart,
  syncMetaUserProperties
} from '../utils/analytics';
import { sendOrder, trackOrderPlaced, noteCartAction } from '../checkout-core';
import { fetchCurrentCustomer, getCustomerToken, SESSION_EVENT } from '../utils/customerAuth';
import {
  hasProductVariants,
  getEffectiveUnitPrice,
  resolveVariant,
  isVariantOutOfStock,
} from '../utils/pricing';

const API_BASE_URL = SITE_CONFIG.apiBaseUrl;

// Slugs the /shop/<slug> route reads as a category rather than a product.
// The dashboard's own categories arrive later over the network, so fetchCategories adds them here;
// these few are the ones the shop has always had, kept so a category link works before that call lands.
const SHOP_CATEGORY_SLUGS = new Set(['all', 'wellness', 'personal-care', 'combo', 'combo-pack']);
export const registerShopCategorySlugs = (cats = []) => {
  cats.forEach((c) => { if (c?.slug) SHOP_CATEGORY_SLUGS.add(c.slug); });
};
export const isShopCategorySlug = (segment) => SHOP_CATEGORY_SLUGS.has(segment);

// Parse initial view and slug from real browser URL pathname
export const parseRouteFromLocation = () => {
  if (typeof window === 'undefined') return { view: 'home', slug: 'mo-smart-pack-18-pcs' };
  const pathname = window.location.pathname.replace(/\/$/, '') || '/';

  if (pathname === '/' || pathname === '') {
    return { view: 'home', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/offers' || pathname === '/shop/offers' || pathname === '/shop/combo' || pathname === '/combo' || pathname === '/products/combo' || pathname.startsWith('/offers')) {
    return { view: 'combo', slug: 'mo-combo-pack' };
  }
  if (pathname === '/shop' || pathname === '/products' || pathname === '/store') {
    return { view: 'shop', slug: 'all' };
  }
  if (pathname === '/cart') {
    return { view: 'home', slug: 'mo-smart-pack-18-pcs', openCart: true };
  }
  if (pathname === '/checkout') {
    return { view: 'checkout', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/confirmation') {
    return { view: 'confirmation', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/terms' || pathname === '/terms-and-conditions' || pathname === '/terms-conditions' || pathname === '/tos') {
    return { view: 'terms', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/privacy' || pathname === '/privacy-policy') {
    return { view: 'privacy', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/refund' || pathname === '/return-and-refund' || pathname === '/return-refund' || pathname === '/refund-policy' || pathname === '/returns') {
    return { view: 'refund', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/faq' || pathname === '/faqs' || pathname === '/help') {
    return { view: 'faq', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/contact' || pathname === '/contact-us' || pathname === '/support') {
    return { view: 'contact', slug: 'mo-smart-pack-18-pcs' };
  }
  if (pathname === '/account' || pathname === '/login' || pathname === '/register' || pathname === '/signup') {
    return { view: 'account', slug: 'mo-smart-pack-18-pcs' };
  }

  // Handle /product/:slug or /products/:slug dynamically
  if (pathname.startsWith('/product/') || pathname.startsWith('/products/')) {
    const parts = pathname.split('/').filter(Boolean);
    const slug = parts[1];
    if (slug) return { view: 'product', slug };
  }

  // Items are part of the one catalogue: their pages live under /product/:slug like everything else
  if (pathname.startsWith('/item/') || pathname.startsWith('/items/')) {
    const parts = pathname.split('/').filter(Boolean);
    const slug = parts[1];
    if (slug) return { view: 'product', slug };
  }
  if (pathname === '/items' || pathname === '/item') {
    return { view: 'shop', slug: 'all' };
  }

  // Handle /shop/:category/:slug or /shop/:slug dynamically
  if (pathname.startsWith('/shop/')) {
    const parts = pathname.split('/').filter(Boolean);
    if (parts.length >= 3) {
      const slug = parts[2];
      return { view: 'product', slug };
    } else if (parts.length === 2) {
      const segment = parts[1];
      if (!isShopCategorySlug(segment)) {
        return { view: 'product', slug: segment };
      }
      return { view: 'shop', slug: segment };
    }
  }

  // Any other path is not a page of this shop
  return { view: 'notfound', slug: null };
};

const initialRoute = parseRouteFromLocation();

// Initialize and persist default language (always Bangla)
export const getInitialLanguage = () => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('surokkha_lang', 'bn');
    } catch (e) { }
  }
  return 'bn';
};

// Simple (non-variable) Items can only be ordered once; Products and variable Items allow multiple qty
export const isSingleQtyItem = (prod) => {
  if (!prod) return false;
  const isItem = prod.itemType === 'item' || prod.type === 'item';
  const hasVariants = Array.isArray(prod.variants) && prod.variants.length > 0;
  return isItem && !hasVariants;
};

// Category slugs a product belongs to, using the dashboard categories; a parent category also holds its sub-categories' products
export const productCategorySlugs = (p, allCategories = []) => {
  const byId = new Map();
  allCategories.forEach((c) => byId.set(String(c._id || c.id), c));
  const slugs = new Set();
  const own = Array.isArray(p?.categories) && p.categories.length > 0 ? p.categories : [{ slug: p?.categorySlug }];
  own.forEach((c) => {
    let cur = c && (byId.get(String(c._id || c.id)) || c);
    for (let depth = 0; cur && depth < 5; depth += 1) {
      if (cur.slug) slugs.add(cur.slug);
      cur = cur.parent ? byId.get(String(cur.parent?._id || cur.parent)) : null;
    }
  });
  return slugs;
};

// Checks whether a product belongs to a perfume category by slug or category name
export const isPerfumeCategory = (p, allCategories = []) => {
  const slugs = productCategorySlugs(p, allCategories);
  for (const s of slugs) {
    if (/perfume/i.test(String(s || ''))) return true;
  }
  const cats = Array.isArray(p?.categories) ? p.categories : [];
  if (cats.some((c) => /perfume/i.test(String(c?.slug || c?.name || '')))) return true;
  return /perfume/i.test(String(p?.categorySlug || p?.category?.slug || p?.category?.name || p?.category || ''));
};

// Matches a product against a shop category, including non-perfume products collection items in sexual-wellness
export const matchesShopCategory = (p, categorySlug, allCategories = []) => {
  if (!categorySlug || categorySlug === 'all') return true;
  const slugs = productCategorySlugs(p, allCategories);
  if (slugs.has(categorySlug)) return true;
  if (categorySlug === 'sexual-wellness' && p?.itemType !== 'item' && !isPerfumeCategory(p, allCategories)) {
    return true;
  }
  return false;
};

// The real store categories that have at least one product, parents followed by their sub-categories, biggest first
export const buildShopCategories = (allCategories = [], productList = []) => {
  const counts = new Map();
  productList.forEach((p) => {
    const slugs = productCategorySlugs(p, allCategories);
    if (p?.itemType !== 'item' && !isPerfumeCategory(p, allCategories)) {
      slugs.add('sexual-wellness');
    }
    slugs.forEach((s) => counts.set(s, (counts.get(s) || 0) + 1));
  });
  const withCount = allCategories
    .map((c) => ({ id: String(c._id || c.id), parent: c.parent ? String(c.parent?._id || c.parent) : null, slug: c.slug, name: c.name, name_bn: c.name_bn || c.name, count: counts.get(c.slug) || 0 }))
    .filter((c) => c.slug && c.count > 0);
  const ids = new Set(withCount.map((c) => c.id));
  const byCount = (a, b) => b.count - a.count || a.name.localeCompare(b.name);
  const tops = withCount.filter((c) => !c.parent || !ids.has(c.parent)).sort(byCount);
  return tops.flatMap((top) => [{ ...top, depth: 0 }, ...withCount.filter((c) => c.parent === top.id).sort(byCount).map((c) => ({ ...c, depth: 1 }))]);
};

// How many live orders contain this product (from /store-utils/popularity); 0 when unknown
export const popularityOf = (p, popularity = {}) => {
  if (!p) return 0;
  const hit = popularity[String(p.mongoId || p._id || '')] || popularity[String(p.did || '')];
  return hit ? Number(hit.orders) || 0 : 0;
};

// Most-ordered first; equal counts keep their current order
const sortKeysByPopularity = (keys, products, popularity) =>
  [...keys].sort((a, b) => popularityOf(products[b], popularity) - popularityOf(products[a], popularity));

export const TRIAL_PACK_SLUG = 'surokkha-trial-pack';
export const TRIAL_PACK_2_SLUG = 'surokkha-trial-pack-2';
export const TRIAL_PACK_SLUGS = [TRIAL_PACK_SLUG, TRIAL_PACK_2_SLUG];

// Checks whether a given product slug belongs to a Surokkha Trial Pack
// Group Offer pieces live in the products map under their own keys (they are not catalog products)
export const GROUP_PIECE_PREFIX = 'go--';
export const isGroupPieceKey = (key) => String(key || '').startsWith(GROUP_PIECE_PREFIX);
const groupPieceKey = (offerSlug, pieceKey) => `${GROUP_PIECE_PREFIX}${offerSlug}--${pieceKey}`;

const applyGroupDiscount = (d, amount) =>
  Math.min(amount, Math.max(0, d.discountType === 'percentage' ? Math.round((amount * Number(d.discountValue || 0)) / 100) : Number(d.discountValue || 0)));

// Discount for one Group Offer's pieces total (same rules as SurokkhaStore): nothing below the minimum order amount
export const groupOfferDiscount = (rule, amount) => {
  if (!(amount > 0) || amount < Number(rule.minOrderAmount || 0)) return { discount: 0, eligible: false, next: undefined };
  if (rule.pricingMode === 'fixed') return { discount: rule.fixedDiscount ? applyGroupDiscount(rule.fixedDiscount, amount) : 0, eligible: true, next: undefined };
  const sorted = [...(rule.conditions || [])].sort((a, b) => a.minOrderAmount - b.minOrderAmount);
  const hit = [...sorted].reverse().find((c) => amount >= c.minOrderAmount);
  const next = sorted.find((c) => amount < c.minOrderAmount);
  return { discount: hit ? applyGroupDiscount(hit, amount) : 0, eligible: true, next };
};

export const isTrialPackSlug = (slug) => Boolean(slug) && (TRIAL_PACK_SLUGS.includes(slug) || String(slug).startsWith('surokkha-trial-pack'));

// Site-wide featured combo (announcement bar, promo banner, cart upsell): the Smart Pack / Combo Pack.
// Falls back to any in-stock combo, then any in-stock product, while it's unavailable.
export const FEATURED_COMBO_SLUG = 'mo-smart-pack-18-pcs';

const isAvailableForSale = (p) => Boolean(p) && p.isActive !== false &&
  !(p.isOutOfStock || p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.stockAmount === 0);

const isComboProduct = (p) => p.categorySlug === 'combo' || (p.slug && p.slug.includes('combo')) || (p.name && p.name.toLowerCase().includes('combo'));

export const getFeaturedCombo = (products) => {
  const featured = products[FEATURED_COMBO_SLUG] || products['mo-smart-pack-18-pcs'] || products['mo-combo-pack'];
  if (isAvailableForSale(featured)) return featured;
  const available = Object.values(products).filter((p) => isAvailableForSale(p) && isComboProduct(p));
  return available.find((p) => (p.slug && (p.slug.includes('30') || p.slug.includes('18'))) || (p.name && (p.name.includes('30') || p.name.includes('18')))) || available[0] || null;
};

// Single-product slugs that 404ed on both products and items endpoints
const missingSingleSlugs = new Set();

const CART_STORAGE_KEY = '_sk_shop_cart';

// Sanitizes cart items against loaded products, dropping invalid or out-of-stock variations
const sanitizeCartWithProducts = (cart, products, partialLoad = false) => {
  const nextCart = {};
  for (const [cartKey, qty] of Object.entries(cart || {})) {
    if (!(Number(qty) > 0)) continue;
    const [baseSlug, variantKey] = cartKey.split(':::');
    const prod = products[baseSlug];
    if (!prod) {
      if (partialLoad) nextCart[cartKey] = qty;
      continue;
    }
    const prodOut = Boolean(prod.isOutOfStock || prod.stockStatus === 'outofstock' || prod.stockStatus === 'out_of_stock' || prod.stockAmount === 0);
    if (prodOut) continue;
    if (hasProductVariants(prod)) {
      const resolved = resolveVariant(prod, variantKey);
      if (!resolved || isVariantOutOfStock(resolved)) continue;
    }
    nextCart[cartKey] = qty;
  }
  return nextCart;
};

// Loads persisted cart map from localStorage safely
const loadSavedCart = () => {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean = {};
    for (const [k, v] of Object.entries(parsed)) {
      const qty = Number(v);
      if (k && Number.isFinite(qty) && qty > 0) clean[k] = qty;
    }
    return clean;
  } catch (_) {
    return {};
  }
};

export const useStore = create((set, get) => ({
  currentView: initialRoute.view,
  shopCategory: 'all',
  selectedProductSlug: initialRoute.slug,
  currentSlide: 0,
  cart: loadSavedCart(),
  // Active dashboard Group Offers (shown on the Offers page)
  groupOffers: [],
  isLoadingGroupOffers: false,
  headerPromos: [],
  siteWideOffers: [],
  hasFetchedPromo: false,
  customer: null,
  lastOrder: null,
  isPlacingOrder: false,
  // Email carried from the confirmation page into the account page's "claim your bonus" step
  accountPrefillEmail: '',
  toast: { show: false, message: '' },

  // Interactive Slide-Over Cart Drawer State & Actions
  isCartDrawerOpen: Boolean(initialRoute.openCart),
  openCartDrawer: () => set({ isCartDrawerOpen: true }),
  closeCartDrawer: () => set({ isCartDrawerOpen: false }),
  toggleCartDrawer: () => set((state) => ({ isCartDrawerOpen: !state.isCartDrawerOpen })),

  language: getInitialLanguage(),
  setLanguage: (lang) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('surokkha_lang', lang);
      } catch (e) { }
    }
    set({ language: lang });
  },
  toggleLanguage: () => {
    const next = get().language === 'bn' ? 'en' : 'bn';
    get().setLanguage(next);
  },

  // Checkout States (Matching Decantre Architecture)
  sameAsBilling: true,
  orderNotes: '',
  paymentMethod: 'cod',
  shippingInfo: {
    fullName: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    thana: '',
    district: '',
    zip: ''
  },
  shippingAddress: {
    fullName: '',
    phone: '',
    address: '',
    city: '',
    thana: '',
    district: '',
    zip: ''
  },

  setSameAsBilling: (same) => set({ sameAsBilling: same }),
  setOrderNotes: (notes) => set({ orderNotes: notes }),
  setShippingInfo: (updater) => set((state) => {
    const updated = typeof updater === 'function' ? updater(state.shippingInfo) : { ...state.shippingInfo, ...updater };
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        if (updated.phone) window.localStorage.setItem('_sk_user_phone', updated.phone);
        if (updated.email) window.localStorage.setItem('_sk_user_email', updated.email);
        if (updated.fullName) window.localStorage.setItem('_sk_user_name', updated.fullName);
        if (updated.district) window.localStorage.setItem('_sk_user_district', updated.district);
        syncMetaUserProperties(updated);
      } catch (_) { }
    }
    return { shippingInfo: updated };
  }),
  setShippingAddress: (updater) => set((state) => ({
    shippingAddress: typeof updater === 'function' ? updater(state.shippingAddress) : { ...state.shippingAddress, ...updater }
  })),

  // Coupon States & Actions
  appliedCoupon: null,
  couponCodeInput: '',
  couponError: '',
  isApplyingCoupon: false,
  setCouponCodeInput: (val) => set({ couponCodeInput: val, couponError: '' }),
  applyCoupon: async (codeToApply = null) => {
    const rawCode = codeToApply !== null ? codeToApply : get().couponCodeInput;
    const cleanCode = String(rawCode || '').trim().toUpperCase();
    const isBn = get().language === 'bn';

    if (!cleanCode) {
      set({ couponError: isBn ? 'অনুগ্রহ করে কুপন কোড লিখুন।' : 'Please enter a coupon code.' });
      return { success: false, message: isBn ? 'অনুগ্রহ করে কুপন কোড লিখুন।' : 'Please enter a coupon code.' };
    }

    set({ isApplyingCoupon: true, couponError: '' });
    try {
      const cleanBase = API_BASE_URL.replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/coupons/${encodeURIComponent(cleanCode)}`);
      const json = await res.json();

      if (!res.ok || json.status !== 'success' || !json.data) {
        const errMsg = json.message || (isBn ? 'কুপন কোডটি সঠিক নয় বা মেয়াদ শেষ।' : 'Invalid coupon code or expired.');
        set({ couponError: errMsg, isApplyingCoupon: false });
        return { success: false, message: errMsg };
      }

      const coupon = json.data;

      if (!coupon.active) {
        const errMsg = isBn ? 'কুপনটি বর্তমানে সক্রিয় নয়।' : 'Coupon is currently inactive.';
        set({ couponError: errMsg, isApplyingCoupon: false });
        return { success: false, message: errMsg };
      }

      const now = new Date();
      if (coupon.validFrom && now < new Date(coupon.validFrom)) {
        const errMsg = isBn ? 'কুপনের অফারটি এখনো শুরু হয়নি।' : 'Coupon promotion has not started yet.';
        set({ couponError: errMsg, isApplyingCoupon: false });
        return { success: false, message: errMsg };
      }
      if (coupon.validTo && now > new Date(coupon.validTo)) {
        const errMsg = isBn ? 'কুপনের মেয়াদ শেষ হয়ে গেছে।' : 'Coupon has expired.';
        set({ couponError: errMsg, isApplyingCoupon: false });
        return { success: false, message: errMsg };
      }

      const totals = get().getCartTotals();
      if (coupon.minOrderAmount && totals.subtotal < Number(coupon.minOrderAmount)) {
        const errMsg = isBn
          ? `এই কুপনের জন্য সর্বনিম্ন ৳${coupon.minOrderAmount} টাকার অর্ডার প্রয়োজন।`
          : `Minimum purchase of ৳${coupon.minOrderAmount} required.`;
        set({
          couponError: errMsg,
          isApplyingCoupon: false
        });
        return { success: false, message: errMsg };
      }

      set({
        appliedCoupon: coupon,
        couponCodeInput: cleanCode,
        couponError: '',
        isApplyingCoupon: false
      });

      const successMsg = isBn
        ? `🎉 কুপন "${cleanCode}" সফলভাবে প্রয়োগ করা হয়েছে!`
        : `🎉 Coupon "${cleanCode}" applied successfully!`;
      get().showToast(successMsg);
      return { success: true, message: successMsg };
    } catch (err) {
      console.error('Error applying coupon:', err);
      const errMsg = isBn ? 'কুপন যাচাই করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।' : 'Failed to verify coupon. Please try again.';
      set({
        couponError: errMsg,
        isApplyingCoupon: false
      });
      return { success: false, message: errMsg };
    }
  },
  removeCoupon: () => {
    const isBn = get().language === 'bn';
    set({ appliedCoupon: null, couponCodeInput: '', couponError: '' });
    get().showToast(isBn ? 'কুপন মুছে ফেলা হয়েছে।' : 'Coupon removed.');
  },

  // Dynamic Products State
  // Dynamic Products & Categories State
  products: {},
  productKeys: [],
  hasFetchedAllProducts: false,
  isLoadingProducts: true,
  productsError: null,
  categories: [],
  isLoadingCategories: false,
  popularity: {},

  // Order counts per product; once loaded, every listing follows most-ordered first
  fetchPopularity: async () => {
    try {
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/store-utils/popularity`, { headers: { 'Accept': 'application/json' } });
      if (!res.ok) return;
      const json = await res.json();
      const popularity = json?.data && typeof json.data === 'object' ? json.data : {};
      set((state) => ({ popularity, productKeys: sortKeysByPopularity(state.productKeys, state.products, popularity) }));
    } catch {
      // No counts: listings keep the catalog order
    }
  },

  fetchCategories: async () => {
    set({ isLoadingCategories: true });
    try {
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/categories`, {
        headers: { 'Accept': 'application/json' }
      });
      if (res.ok) {
        const json = await res.json();
        const cats = Array.isArray(json) ? json : (json.data || json.categories || []);
        if (Array.isArray(cats) && cats.length > 0) {
          registerShopCategorySlugs(cats);
          set({ categories: cats, isLoadingCategories: false });
          get().adoptShopCategoryRoute();
          return;
        }
      }
      set({ isLoadingCategories: false });
    } catch {
      set({ isLoadingCategories: false });
    }
  },

  // Picking a category in the shop's own filter box. It rewrites the address in place rather than
  // pushing a new entry, so the filtered list can be copied and shared without burying the Back button.
  setShopCategory: (slug) => {
    const cat = slug || 'all';
    set({ shopCategory: cat });
    if (typeof window === 'undefined') return;
    const targetPath = cat === 'all' ? '/shop' : `/shop/${cat}`;
    if (window.location.pathname !== targetPath) {
      window.history.replaceState({ view: 'shop', param: cat }, '', targetPath);
      trackPageView('shop', targetPath);
    }
  },

  // A /shop/<slug> address can only be told apart from a product link once the dashboard categories
  // have arrived, so the boot route reads an unknown slug as a product. Called right after they land,
  // this moves such an address onto the filtered shop page when the slug turns out to be a category.
  adoptShopCategoryRoute: () => {
    if (typeof window === 'undefined') return;
    const parts = window.location.pathname.replace(/\/$/, '').split('/').filter(Boolean);
    if (parts.length !== 2 || parts[0] !== 'shop') return;
    const segment = parts[1];
    if (!isShopCategorySlug(segment)) return;
    if (get().currentView === 'shop' && get().shopCategory === segment) return;
    set({ currentView: 'shop', shopCategory: segment });
  },

  // Fetch Dynamic Products directly from API
  fetchProducts: async (singleSlug = null, itemType = null) => {
    if (singleSlug && missingSingleSlugs.has(singleSlug)) return;
    set({ isLoadingProducts: true, productsError: null });
    try {
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      
      let productsResult = { status: 'rejected' };
      let itemsResult = { status: 'fulfilled', value: [] };

      // Reads one catalog list; a failure is an empty list, so products and items never take each other down
      const fetchList = async (path) => {
        try {
          const res = await fetch(`${cleanBase}${path}`, { headers: { Accept: 'application/json' } });
          if (!res.ok) return { status: 'fulfilled', value: [] };
          const json = await res.json();
          const data = json?.data || json?.products || json?.items || json?.result || json;
          return { status: 'fulfilled', value: Array.isArray(data) ? data : (data && typeof data === 'object' ? [data] : []) };
        } catch {
          return { status: 'rejected' };
        }
      };

      if (singleSlug) {
        // A single record is looked up in the collection it belongs to
        const endpoint = itemType === 'item' ? 'items' : 'products';
        const pRes = await fetch(`${cleanBase}/api/v1/${endpoint}/${singleSlug}`);
        if (pRes.ok) {
          const one = await pRes.json().then((j) => [j?.data || j]);
          if (itemType === 'item') itemsResult = { status: 'fulfilled', value: one };
          else productsResult = { status: 'fulfilled', value: one };
        } else {
          missingSingleSlugs.add(singleSlug);
        }
      } else {
        set({ hasFetchedAllProducts: true });
        // The items endpoint only returns in-stock items, so a new item stays off the site until its stock is set
        [productsResult, itemsResult] = await Promise.all([
          fetchList('/api/v1/products?limit=1000'),
          fetchList('/api/v1/items?limit=1000'),
        ]);
      }

      const rawProducts = (productsResult.status === 'fulfilled' && Array.isArray(productsResult.value))
        ? productsResult.value.map((p) => ({ ...p, entityType: 'product', itemType: 'product' }))
        : [];

      const rawItems = (itemsResult.status === 'fulfilled' && Array.isArray(itemsResult.value))
        ? itemsResult.value.map((i) => ({ ...i, entityType: 'item', itemType: 'item' }))
        : [];

      // Brands are shared by products and items. Items may come without resolved brand names, so build a
      // brand id -> name map from whatever records do carry names and fill the gaps.
      const brandNameByDid = {};
      for (const rec of [...rawProducts, ...rawItems]) {
        const dids = Array.isArray(rec.brand) ? rec.brand : (rec.brand ? [rec.brand] : []);
        const names = Array.isArray(rec.brandNames) && rec.brandNames.length ? rec.brandNames : (rec.brandName ? [rec.brandName] : []);
        dids.forEach((did, i) => {
          if (did && names[i]) brandNameByDid[String(did).toLowerCase()] = names[i];
        });
      }
      for (const rec of rawItems) {
        if (rec.brandName) continue;
        const dids = Array.isArray(rec.brand) ? rec.brand : (rec.brand ? [rec.brand] : []);
        const names = dids.map((d) => brandNameByDid[String(d).toLowerCase()]).filter(Boolean);
        if (names.length) {
          rec.brandNames = names;
          rec.brandName = names[0];
        }
      }

      // Some records are published in both collections (same slug as a product and as an item). The
      // product wins: its copy is the one the products grid lists, and the item copy is dropped so the
      // same thing never appears under both Products and Items.
      const productSlugs = new Set(rawProducts.map((p) => p.slug || p.id || p.did).filter(Boolean));
      const itemsOnly = rawItems.filter((i) => !productSlugs.has(i.slug || i.id || i.did));
      const combinedRaw = [...rawProducts, ...itemsOnly];

      if (combinedRaw.length > 0) {
        const normalized = {};
        const keys = [];

        // Helper to extract timestamp for sorting
        const getCreatedTimestamp = (p) => {
          if (p.createdAt) {
            const t = new Date(p.createdAt).getTime();
            if (!isNaN(t) && t > 0) return t;
          }
          if (p.createdDate) {
            const t = new Date(p.createdDate).getTime();
            if (!isNaN(t) && t > 0) return t;
          }
          if (p.created_at) {
            const t = new Date(p.created_at).getTime();
            if (!isNaN(t) && t > 0) return t;
          }
          if (p.updatedAt || p.updated_at) {
            const t = new Date(p.updatedAt || p.updated_at).getTime();
            if (!isNaN(t) && t > 0) return t;
          }
          const idStr = String(p.id || p._id || '');
          if (/^[0-9a-fA-F]{24}$/.test(idStr)) {
            const hex = idStr.substring(0, 8);
            const ts = parseInt(hex, 16) * 1000;
            if (!isNaN(ts) && ts > 0) return ts;
          }
          return 0;
        };

        // Sort: Active first -> Oldest CreatedDate first (original lineup at top, new arrivals at bottom)
        combinedRaw.sort((a, b) => {
          const aIsActive = (a.isActive !== false && a.status !== 'inactive') ? 1 : 0;
          const bIsActive = (b.isActive !== false && b.status !== 'inactive') ? 1 : 0;
          if (aIsActive !== bIsActive) {
            return bIsActive - aIsActive; // Active first
          }

          const timeA = getCreatedTimestamp(a);
          const timeB = getCreatedTimestamp(b);
          if (!timeA && timeB) return -1;
          if (timeA && !timeB) return 1;
          return timeA - timeB; // Oldest first
        });

        const resolveUrl = (img) => {
          if (img && typeof img === 'string') {
            const trimmed = img.trim();
            if (!trimmed || trimmed === '#' || trimmed === '/#' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') {
              return null;
            }
            if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
              try {
                const urlObj = new URL(trimmed);
                if ((urlObj.hostname === 'localhost' || urlObj.hostname === '127.0.0.1') && urlObj.pathname.startsWith('/uploads')) {
                  return cleanBase ? `${cleanBase}${urlObj.pathname}${urlObj.search}` : trimmed;
                }
              } catch (_) {}
              return trimmed;
            }
            if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
              return trimmed;
            }
            const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
            return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
          }
          return null;
        };

        combinedRaw.forEach((p, index) => {
          const key = p.slug || p.id || p.did || `${p.itemType || 'entity'}-${index + 1}`;

          // Strict schema mapping for pricing (Product model schema: price and offerPrice)
          // 1. Regular base price is p.price (or p.regularPrice)
          const basePrice = (p.price != null && !isNaN(Number(p.price)) && Number(p.price) > 0)
            ? Number(p.price)
            : (p.regularPrice != null && !isNaN(Number(p.regularPrice)) && Number(p.regularPrice) > 0)
            ? Number(p.regularPrice)
            : (p.regular_price != null && !isNaN(Number(p.regular_price)) && Number(p.regular_price) > 0)
            ? Number(p.regular_price)
            : 0;

          // 2. Offer price is ONLY valid when p.offerPrice is explicitly set (and > 0)
          let offerPriceVal = null;
          if (p.offerPrice != null && !isNaN(Number(p.offerPrice)) && Number(p.offerPrice) > 0) {
            offerPriceVal = Number(p.offerPrice);
          } else if (p.offerPrice === null || p.offerPrice === 0) {
            // Explicitly set to null/none in dashboard
            offerPriceVal = null;
          }

          let resolvedRegularPrice = basePrice;
          // An offer price at or above the regular price is a data-entry mistake, not an offer: ignore it
          // everywhere (cards, cart, checkout), so the customer is always charged the price they saw.
          let resolvedOfferPrice = (offerPriceVal != null && basePrice > 0 && offerPriceVal >= basePrice) ? null : offerPriceVal;

          // If offerPrice is set and lower than base price, it is a discounted price
          let resolvedPrice = (resolvedOfferPrice != null && resolvedOfferPrice > 0 && resolvedOfferPrice < resolvedRegularPrice)
            ? resolvedOfferPrice
            : resolvedRegularPrice;

          // High-resolution featured image resolution:
          // Un-thumb helper to always request the full-resolution asset instead of low-res thumbnail
          const toHighRes = (url) => {
            if (!url || typeof url !== 'string') return url;
            return url.replace(/\/thumb_([^/]+)$/, '/$1').replace(/\/thumb\/([^/]+)$/, '/$1');
          };

          const rawFeatured = p.featuredImage || p.featured_image || p.imageUrl || p.image_url || p.product_image;
          const rawThumb = p.thumbnailUrl || p.thumbnail_url;
          // Old products keep their gallery in gallery_images; newer ones use gallery
          const rawGalleryCandidates = [p.gallery, p.gallery_images, p.images].find((list) => Array.isArray(list) && list.length > 0) || [];

          // Pick the best high-res primary image: featured/imageUrl first, then gallery first item, fallback to un-thumbed thumbnailUrl
          const rawPrimary = rawFeatured || (rawGalleryCandidates.length > 0 ? rawGalleryCandidates[0] : null) || rawThumb || null;
          const highResPrimary = rawPrimary ? toHighRes(rawPrimary) : null;
          const primaryImg = resolveUrl(highResPrimary);

          const resolvedGallery = rawGalleryCandidates.map(toHighRes).map(resolveUrl).filter(Boolean);

          // English text content as primary source of truth
          const englishName = p.name || p.title || 'Wellness Product';
          const englishTagline = p.tagline || p.shortDescription || p.subtitle || '';
          const englishShortDescription = p.description || p.shortDescription || '';
          const englishLongDescription = p.longDescription || p.description || '';
          const englishDescription = englishLongDescription || englishShortDescription;

          // Bengali fallback mappings if available
          const itemBn = (p.bn && typeof p.bn === 'object') ? p.bn : {};
          const nameBn = itemBn.name || itemBn.title || p.name_bn || p.title_bn || englishName;
          const taglineBn = itemBn.tagline || itemBn.shortDescription || itemBn.subtitle || p.tagline_bn || p.shortDescription_bn || englishTagline;
          const shortDescriptionBn = itemBn.description || itemBn.shortDescription || p.description_bn || p.shortDescription_bn || englishShortDescription;
          const longDescriptionBn = itemBn.longDescription || p.longDescription_bn || itemBn.description || p.description_bn || englishLongDescription;
          const descriptionBn = longDescriptionBn || shortDescriptionBn;

          // Normalize benefits
          const rawBenefits = Array.isArray(p.benefits) && p.benefits.length > 0 ? p.benefits : [];
          const rawBenefitsBn = Array.isArray(itemBn.benefits) && itemBn.benefits.length > 0 ? itemBn.benefits : rawBenefits;

          const benefits = rawBenefits.map((b) => {
            if (typeof b === 'object' && b !== null) {
              return {
                title: b.title || b.name || '',
                description: b.description || b.desc || '',
                desc: b.desc || b.description || '',
                icon: b.icon || ''
              };
            }
            return { title: String(b), description: '', desc: '', icon: '' };
          });

          const benefitsBn = rawBenefitsBn.map((b) => {
            if (typeof b === 'object' && b !== null) {
              return {
                title: b.title || b.name || '',
                description: b.description || b.desc || '',
                desc: b.desc || b.description || '',
                icon: b.icon || ''
              };
            }
            return { title: String(b), description: '', desc: '', icon: '' };
          });

          // Normalize features
          const features = benefits.length > 0 ? benefits.map((b) => b.title).filter(Boolean) : (Array.isArray(p.features) ? p.features : []);

          const featuresBn = benefitsBn.length > 0 ? benefitsBn.map((b) => b.title).filter(Boolean) : (Array.isArray(itemBn.features) && itemBn.features.length > 0 ? itemBn.features : (Array.isArray(p.features_bn) && p.features_bn.length > 0 ? p.features_bn : features));

          // Normalize specifications: Convert array form [{key, value}] to object if needed
          let specs = {};
          const rawSpecs = (p.specifications && typeof p.specifications === 'object') ? p.specifications : (p.technicalSpecs || {});
          if (Array.isArray(rawSpecs)) {
            rawSpecs.forEach((entry) => {
              if (entry && typeof entry === 'object') {
                const k = entry.key || entry.label || entry.name;
                const v = entry.value || entry.val || entry.content;
                if (k && v != null) specs[k] = v;
              }
            });
          } else if (rawSpecs && typeof rawSpecs === 'object') {
            specs = rawSpecs;
          }

          let specsBn = specs;
          if (itemBn.specifications && typeof itemBn.specifications === 'object') {
            if (Array.isArray(itemBn.specifications)) {
              specsBn = {};
              itemBn.specifications.forEach((entry) => {
                if (entry && typeof entry === 'object') {
                  const k = entry.key || entry.label || entry.name;
                  const v = entry.value || entry.val || entry.content;
                  if (k && v != null) specsBn[k] = v;
                }
              });
            } else {
              specsBn = itemBn.specifications;
            }
          }

          // Category classification
          const rawCatName = (p.category && typeof p.category === 'object' ? (p.category.name || '') : (typeof p.category === 'string' ? p.category : '')) || '';
          const rawCatSlug = (p.category && typeof p.category === 'object' ? (p.category.slug || '') : (p.categorySlug || (rawCatName ? String(rawCatName).toLowerCase().replace(/\s+/g, '-') : ''))) || '';
          const rawCatBn = (p.category && typeof p.category === 'object' && p.category.name_bn) ? p.category.name_bn : (p.category_bn || '');

          const catNameLower = rawCatName.toLowerCase();
          const catSlugLower = rawCatSlug.toLowerCase();
          const keyLower = key.toLowerCase();

          let resolvedCategory = rawCatName || "Uncategorized";
          let resolvedCategorySlug = rawCatSlug || "uncategorized";
          let resolvedCategoryBn = rawCatBn || resolvedCategory;

          // p.brand can hold brand DIDs (hex ids) when the API did not resolve names; never show those as a brand
          const looksLikeDid = (v) => /^[0-9a-f]{12,}$/i.test(String(v || '').trim());
          const brandCandidate = p.brandName || (Array.isArray(p.brand) ? p.brand[0] : (typeof p.brand === 'string' ? p.brand : ''));
          const rawBrand = brandCandidate && !looksLikeDid(brandCandidate) ? brandCandidate : (p.brandName || brandCandidate ? '' : 'MO');

          const productObj = {
            id: key,
            slug: key,
            did: p.did || key,
            _id: p._id || p.id,
            mongoId: p._id || p.id,
            sku: p.sku || '',
            itemType: p.itemType || 'product',
            entityType: p.entityType || 'product',
            type: p.type || 'product',
            variants: p.variants || null,
            name: englishName,
            name_bn: nameBn,
            bn: itemBn,
            brand: rawBrand,
            brandName: p.brandName || '',
            brandNames: Array.isArray(p.brandNames) ? p.brandNames : [],
            origin: p.origin || 'Imported (CE Certified)',
            category: resolvedCategory,
            categorySlug: resolvedCategorySlug,
            category_bn: resolvedCategoryBn,
            categories: Array.isArray(p.categories) && p.categories.length > 0 ? p.categories : [{ name: resolvedCategory, slug: resolvedCategorySlug, name_bn: resolvedCategoryBn }],
            price: resolvedPrice,
            regularPrice: resolvedRegularPrice,
            offerPrice: resolvedOfferPrice,
            salePrice: resolvedPrice < resolvedRegularPrice ? resolvedPrice : null,
            freeDelivery: p.freeDelivery === true,
            directOffer: p.directOffer || null,
            stockStatus: (p.stockStatus === 'instock' || p.stockStatus === 'in_stock')
              ? 'instock'
              : (p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.isOutOfStock === true || p.availability === 'out of stock' || (p.stockAmount === 0 && p.stock === 0 && p.stockStatus !== 'instock'))
                ? 'outofstock'
                : 'instock',
            isOutOfStock: Boolean(
              p.stockStatus !== 'instock' && p.stockStatus !== 'in_stock' &&
              (p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.isOutOfStock === true || p.availability === 'out of stock' || (p.stockAmount === 0 && p.stock === 0))
            ),
            stockAmount: (p.stockAmount != null && Number(p.stockAmount) > 0)
              ? Number(p.stockAmount)
              : ((p.stock != null && Number(p.stock) > 0) ? Number(p.stock) : (p.stockStatus === 'outofstock' ? 0 : 50)),
            isActive: p.isActive !== false && p.status !== 'inactive',
            createdAt: p.createdAt || p.created_at || p.createdDate || null,
            createdDate: p.createdDate || p.createdAt || p.created_at || p.updatedAt || p.updated_at || null,
            updatedAt: p.updatedAt || p.updated_at || null,
            createdTimestamp: getCreatedTimestamp(p),
            imageUrl: p.imageUrl || p.image_url || null,
            thumbnailUrl: p.thumbnailUrl || p.thumbnail_url || null,
            featuredImage: p.featuredImage || p.featured_image || null,
            images: Array.isArray(p.images) ? p.images : [],
            gallery: Array.isArray(p.gallery) ? p.gallery : [],
            packSize: p.packSize || (key.includes('30pcs') ? '30 Pieces (3 Boxes)' : (key.includes('20pcs') ? '20 Pieces (2 Boxes)' : (key.includes('10pcs') ? '10 Pieces / Box' : ''))),
            packSize_bn: itemBn.packSize || p.packSize || p.packSize_bn || "",
            packageContents: p.packageContents || '',
            packageContents_bn: itemBn.packageContents || p.packageContents || '',
            expiryDate: p.expiryDate || '',
            tagline: englishTagline || 'Premium personal wellness standard',
            tagline_bn: taglineBn || englishTagline,
            description: englishDescription || 'Premium personal wellness product engineered under strict quality testing.',
            description_bn: descriptionBn || englishDescription,
            shortDescription: englishShortDescription,
            shortDescription_bn: shortDescriptionBn,
            longDescription: englishLongDescription,
            longDescription_bn: longDescriptionBn,
            specifications: specs,
            specifications_bn: specsBn,
            technicalSpecs: specs,
            benefits: benefits,
            benefits_bn: benefitsBn,
            features: features,
            features_bn: featuresBn,
            badgeColor: p.badgeColor || (key.includes('texture') ? 'bg-rose-50 text-rose-800 border-rose-200' : key.includes('smart') || key.includes('variety') ? 'bg-amber-50 text-amber-900 border-amber-200' : 'bg-brand-50 text-brand-800 border-brand-200'),
            iconType: p.iconType || (key.includes('thin') ? 'thin' : key.includes('texture') ? 'texture' : key.includes('combo') ? 'combo' : (key.includes('gel') || key.includes('care')) ? 'care' : 'standard'),
            imageUrl: primaryImg,
            image_url: primaryImg,
            featuredImage: primaryImg,
            featured_image: primaryImg,
            thumbnailUrl: resolveUrl(p.thumbnailUrl || p.thumbnail_url) || primaryImg,
            thumbnail_url: resolveUrl(p.thumbnailUrl || p.thumbnail_url) || primaryImg,
            images: resolvedGallery,
            gallery: resolvedGallery,
            gallery_images: resolvedGallery,
          };

          normalized[key] = productObj;

          // Add aliases for secondary lookups
          if (p.did) normalized[p.did] = productObj;
          if (p.id && p.id !== key) normalized[p.id] = productObj;
          if (p._id && p._id !== key) normalized[p._id] = productObj;

          // Products and items are one catalogue to a shopper: both go in the same listing
          if (productObj.isActive !== false) {
            keys.push(key);
          }
        });

        // Ensure canonical wellness combo and smart pack aliases resolve
        const wellnessAliases = {
          'mo-combo-pack': 'mo-smart-pack-18-pcs',
          'mo-smart-pack-15-pcs': 'mo-smart-pack-18-pcs',
          'combo-26': 'mo-smart-pack-18-pcs'
        };

        Object.entries(wellnessAliases).forEach(([aliasKey, targetKey]) => {
          if (normalized[targetKey] && !normalized[aliasKey]) {
            normalized[aliasKey] = normalized[targetKey];
          }
        });

        const currentSlug = get().selectedProductSlug;
        const resolvedCurrent = (currentSlug && normalized[currentSlug] && !normalized[currentSlug].isOutOfStock)
          ? (normalized[currentSlug].slug || currentSlug)
          : null;
        const finalSelectedSlug = resolvedCurrent || keys[0] || 'mo-smart-pack-18-pcs';

        set((state) => {
          const newProducts = singleSlug ? { ...state.products, ...normalized } : { ...normalized };
          const isOut = (p) => !p || p.isOutOfStock || p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.stockAmount === 0;
          const allKeys = singleSlug ? Array.from(new Set([...state.productKeys, ...keys])) : keys;
          const newKeys = sortKeysByPopularity(allKeys.filter((k) => !isOut(newProducts[k])), newProducts, state.popularity);
          const sanitizedCart = sanitizeCartWithProducts(state.cart, newProducts, Boolean(singleSlug));
          return {
            products: newProducts,
            productKeys: newKeys,
            cart: sanitizedCart,
            isLoadingProducts: false,
            selectedProductSlug: finalSelectedSlug
          };
        });
      } else {
        set({ isLoadingProducts: false });
      }
    } catch (err) {
      console.error('Error fetching products and items:', err);
      set({ isLoadingProducts: false, productsError: err.message });
    }
  },

  // Navigation with true Browser URL History Sync
  navigateToCombo: () => get().navigateTo('product', 'mo-combo-pack'),
  navigateTo: (view, param = null, replaceHistory = false) => {
    // If cart navigation is requested, open the drawer instead of switching view
    if (view === 'cart') {
      get().openCartDrawer();
      return;
    }

    set((state) => {
      const updates = { currentView: view };
      // Shop can open on a category picked from the menu
      if (view === 'shop') updates.shopCategory = param || 'all';
      if (view === 'account') updates.accountTab = param === 'signup' || param === 'claim' ? param : 'login';
      if (view === 'product' && param) {
        updates.selectedProductSlug = param;
      }
      return updates;
    });

    if (typeof window !== 'undefined' && view === 'notfound') {
      // Keep the unknown URL in the address bar
      window.scrollTo({ top: 0 });
      return;
    }

    if (typeof window !== 'undefined') {
      let targetPath = '/';
      if (view === 'product') {
        const rawSlug = param || get().selectedProductSlug || 'mo-smart-pack-18-pcs';
        const productsMap = get().products || {};
        const prod = productsMap[rawSlug] || (typeof productsMap === 'object' && Object.values(productsMap).find(p => p.slug === rawSlug || p.id === rawSlug || p.did === rawSlug));
        const finalSlug = prod?.slug || rawSlug;
        targetPath = `/product/${finalSlug}`;
      } else if (view === 'shop') {
        // The chosen category belongs in the address bar, so the filtered page can be linked and shared
        const cat = param || get().shopCategory;
        targetPath = cat && cat !== 'all' ? `/shop/${cat}` : '/shop';
      } else if (view === 'combo' || view === 'offers') {
        targetPath = '/offers';
      } else if (view === 'checkout') {
        targetPath = '/checkout';
      } else if (view === 'confirmation') {
        targetPath = '/confirmation';
      } else if (view === 'terms') {
        targetPath = '/terms';
      } else if (view === 'privacy') {
        targetPath = '/privacy';
      } else if (view === 'refund') {
        targetPath = '/refund';
      } else if (view === 'faq') {
        targetPath = '/faq';
      } else if (view === 'contact') {
        targetPath = '/contact';
      } else if (view === 'account') {
        targetPath = '/account';
      }

      if (window.location.pathname !== targetPath) {
        if (replaceHistory) {
          window.history.replaceState({ view, param }, '', targetPath);
        } else {
          window.history.pushState({ view, param }, '', targetPath);
        }
      }
    }

    trackPageView(view, view === 'home' ? '/' : `/${view}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  openProduct: (slug) => {
    get().navigateTo('product', slug);
    // ViewContent is tracked by the product detail view on mount (using the
    // fully fetched product), so we intentionally do NOT fire it here to avoid
    // duplicate ViewContent events.
  },

  navigateToCombo: () => {
    get().navigateTo('product', 'mo-combo-pack');
  },

  // Slider actions
  setHeroSlide: (index) => set({ currentSlide: index }),
  nextHeroSlide: () => set((state) => {
    const len = state.productKeys.length || 1;
    return { currentSlide: (state.currentSlide + 1) % len };
  }),
  prevHeroSlide: () => set((state) => {
    const len = state.productKeys.length || 1;
    return { currentSlide: (state.currentSlide - 1 + len) % len };
  }),

  // Toast
  showToast: (message) => {
    if (window._skToastTimer) {
      clearTimeout(window._skToastTimer);
    }
    set({ toast: { show: true, message } });
    window._skToastTimer = setTimeout(() => {
      set({ toast: { show: false, message: '' } });
      window._skToastTimer = null;
    }, 2500);
  },

  // Adds a product or validated variant to the cart with stock and variation guards
  addToCart: (slug, quantity = 1, showToastNotification = true, variant = null) => {
    const { products } = get();
    const prod = products[slug];
    if (!prod) return;
    const isBn = get().language === 'bn';

    const isOutOfStock = Boolean(prod.isOutOfStock || prod.stockStatus === 'outofstock' || prod.stockStatus === 'out_of_stock' || prod.stockAmount === 0);
    if (isOutOfStock) {
      get().showToast(isBn ? `দুঃখিত, "${prod.name_bn || prod.name}" বর্তমানে আউট অব স্টক রয়েছে!` : `Sorry, "${prod.name}" is currently out of stock!`);
      return;
    }

    let resolvedVariant = null;
    if (hasProductVariants(prod)) {
      const variantKey = variant && typeof variant === 'object'
        ? (variant.size || variant._id || variant.id || variant.name)
        : variant;
      resolvedVariant = resolveVariant(prod, variantKey);
      if (!resolvedVariant) {
        get().showToast(isBn ? 'অনুগ্রহ করে একটি ভ্যারিয়েন্ট বাছাই করুন' : 'Please select a variation');
        return;
      }
      if (isVariantOutOfStock(resolvedVariant)) {
        get().showToast(isBn ? `দুঃখিত, "${prod.name_bn || prod.name}"-এর এই ভ্যারিয়েন্টটি আউট অব স্টক!` : `Sorry, this variation of "${prod.name}" is out of stock!`);
        return;
      }
    } else if (variant && typeof variant === 'object') {
      resolvedVariant = variant;
    }

    const cartKey = resolvedVariant ? `${slug}:::${resolvedVariant.size || resolvedVariant._id || resolvedVariant.id || resolvedVariant.name}` : slug;

    if (isSingleQtyItem(prod)) {
      if (get().cart[cartKey] > 0) {
        get().showToast(isBn ? `"${prod.name_bn || prod.name}" ইতিমধ্যে কার্টে আছে` : `"${prod.name}" is already in cart`);
        return;
      }
      quantity = 1;
    }

    set((state) => ({
      cart: {
        ...state.cart,
        [cartKey]: (state.cart[cartKey] || 0) + quantity,
      }
    }));
    noteCartAction();
    trackAddToCart(prod, quantity);
    if (showToastNotification) {
      get().showToast(isBn ? `${prod.name_bn || prod.name} কার্টে যোগ করা হয়েছে` : `Added ${prod.name} to cart`);
    }
  },

  // Adds multiple validated variants of a product to the cart
  addMultipleToCart: (slug, variantsData, showToastNotification = true) => {
    const { products } = get();
    const prod = products[slug];
    if (!prod) return;
    const isBn = get().language === 'bn';

    const isOutOfStock = Boolean(prod.isOutOfStock || prod.stockStatus === 'outofstock' || prod.stockStatus === 'out_of_stock' || prod.stockAmount === 0);
    if (isOutOfStock) {
      get().showToast(isBn ? `দুঃখিত, "${prod.name_bn || prod.name}" বর্তমানে আউট অব স্টক রয়েছে!` : `Sorry, "${prod.name}" is currently out of stock!`);
      return;
    }

    let totalQuantity = 0;
    const cartUpdates = {};
    const requiresVariant = hasProductVariants(prod);

    (variantsData || []).forEach(({ variant, quantity }) => {
      const qty = Number(quantity || 0);
      if (qty <= 0) return;
      if (requiresVariant) {
        const variantKey = variant && typeof variant === 'object'
          ? (variant.size || variant._id || variant.id || variant.name)
          : variant;
        const resolved = resolveVariant(prod, variantKey);
        if (!resolved || isVariantOutOfStock(resolved)) return;
        const cartKey = `${slug}:::${resolved.size || resolved._id || resolved.id || resolved.name}`;
        cartUpdates[cartKey] = (cartUpdates[cartKey] || 0) + qty;
        totalQuantity += qty;
      } else {
        const cartKey = variant ? `${slug}:::${variant.size}` : slug;
        cartUpdates[cartKey] = (cartUpdates[cartKey] || 0) + qty;
        totalQuantity += qty;
      }
    });

    if (totalQuantity === 0) {
      if (requiresVariant) {
        get().showToast(isBn ? 'অনুগ্রহ করে স্টকে থাকা একটি ভ্যারিয়েন্ট বাছাই করুন' : 'Please select an in-stock variation');
      }
      return;
    }

    set((state) => {
      const newCart = { ...state.cart };
      Object.entries(cartUpdates).forEach(([k, q]) => {
        newCart[k] = (newCart[k] || 0) + q;
      });
      return { cart: newCart };
    });

    noteCartAction();
    trackAddToCart(prod, totalQuantity);

    if (showToastNotification) {
      get().showToast(isBn ? `${prod.name_bn || prod.name} কার্টে যোগ করা হয়েছে` : `Added ${prod.name} to cart`);
    }
  },

  addComboToCart: (preferredKey = null) => {
    const { products, productKeys } = get();
    // Resolve dynamic combo product
    let targetComboKey = preferredKey;
    if (!targetComboKey || !products[targetComboKey]) {
      const activeCombo = getFeaturedCombo(products);
      targetComboKey = activeCombo?.slug || activeCombo?.id || preferredKey || FEATURED_COMBO_SLUG;
    }

    const comboProd = products[targetComboKey] || getFeaturedCombo(products) || products['mo-combo-pack'] || products['mo-smart-pack-18-pcs'];
    if (!comboProd) {
      const isBn = get().language === 'bn';
      get().showToast(isBn ? `দুঃখিত, কোনো কম্বো প্যাক পাওয়া যায়নি!` : `Sorry, no combo pack found!`);
      return;
    }

    const isOutOfStock = Boolean(comboProd.isOutOfStock || comboProd.stockStatus === 'outofstock' || comboProd.stockStatus === 'out_of_stock' || comboProd.stockAmount === 0);
    if (isOutOfStock) {
      const isBn = get().language === 'bn';
      get().showToast(isBn ? `দুঃখিত, কম্বো প্যাকটি বর্তমানে আউট অব স্টক!` : `Sorry, the Combo Pack is currently out of stock!`);
      return;
    }

    const resolvedKey = comboProd.slug || comboProd.id || targetComboKey;
    set((state) => ({
      cart: {
        ...state.cart,
        [resolvedKey]: (state.cart[resolvedKey] || 0) + 1,
      }
    }));
    noteCartAction();
    trackAddToCart(comboProd, 1);
    const isBn = get().language === 'bn';
    get().showToast(isBn ? `কম্বো প্যাক সফলভাবে কার্টে যোগ করা হয়েছে!` : `Combo Pack successfully added to cart!`);
    get().openCartDrawer();
  },

  // Direct checkout action that redirects variant products to their detail page first
  buyNowDirect: (slug) => {
    const { products } = get();
    const prod = products[slug];
    if (prod && (prod.isOutOfStock || prod.stockStatus === 'outofstock' || prod.stockStatus === 'out_of_stock' || prod.stockAmount === 0)) {
      const isBn = get().language === 'bn';
      get().showToast(isBn ? `দুঃখিত, এই পণ্যটি বর্তমানে আউট অব স্টক!` : `Sorry, this product is currently out of stock!`);
      return;
    }
    if (prod && hasProductVariants(prod)) {
      get().navigateTo('product', prod.slug || slug);
      return;
    }
    get().addToCart(slug, 1, false);
    get().navigateTo('checkout');
  },

  // Syncs the logged-in customer profile into store state for member-only offers
  syncCustomer: async () => {
    if (!getCustomerToken()) {
      set({ customer: null });
      return null;
    }
    const customer = await fetchCurrentCustomer();
    set({ customer: customer || null });
    return customer || null;
  },

  fetchPromo: async () => {
    if (get().hasFetchedPromo) return;
    set({ hasFetchedPromo: true });
    try {
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/promo`);
      const json = res.ok ? await res.json() : null;
      const data = json?.data || {};
      set({
        headerPromos: Array.isArray(data.headerPromos) ? data.headerPromos.filter((p) => p?.text?.trim()) : [],
        siteWideOffers: Array.isArray(data.siteWideOffers) ? data.siteWideOffers : [],
      });
    } catch {
      set({ hasFetchedPromo: false });
    }
  },

  fetchGroupOffers: async () => {
    if (get().isLoadingGroupOffers) return;
    set({ isLoadingGroupOffers: true });
    try {
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/group-offers`);
      const json = res.ok ? await res.json() : null;
      set({ groupOffers: Array.isArray(json?.data) ? json.data : [] });
    } catch {
      set({ groupOffers: [] });
    } finally {
      set({ isLoadingGroupOffers: false });
    }
  },

  // Replaces this Group Offer's pieces in the cart with the picked ones ({ pieceKey: qty })
  addGroupOfferToCart: (offer, picks) => {
    const rule = {
      id: offer.id, name: offer.name, slug: offer.slug,
      minOrderAmount: Number(offer.minOrderAmount || 0), minPerProduct: Number(offer.minPerProduct || 1),
      pricingMode: offer.pricingMode, fixedDiscount: offer.fixedDiscount, conditions: offer.conditions || [],
    };
    set((state) => {
      const products = { ...state.products };
      const cart = {};
      for (const [k, q] of Object.entries(state.cart)) if (products[k.split(':::')[0]]?.groupOffer?.id !== offer.id) cart[k] = q;
      for (const p of offer.products || []) {
        const qty = Number(picks[p.id] || 0);
        if (qty <= 0) continue;
        const key = groupPieceKey(offer.slug, p.id);
        const price = Number(p.unitPrice || 0);
        products[key] = {
          id: key, slug: key, did: p.did || key, name: p.name, name_bn: p.name,
          itemType: 'product', entityType: 'product', type: 'product', variants: null,
          price, regularPrice: price, offerPrice: null,
          imageUrl: p.image || offer.imageUrl || '', image: p.image || offer.imageUrl || '',
          category: offer.name, category_bn: offer.name, categorySlug: 'group-offer',
          isActive: true, isOutOfStock: false, groupOffer: rule,
        };
        cart[key] = qty;
      }
      return { products, cart };
    });
    const isBn = get().language === 'bn';
    get().showToast(isBn ? `${offer.name} কার্টে যোগ হয়েছে` : `${offer.name} added to cart`);
  },

  setProductQty: (slug, qty) => {
    const prod = get().products[slug.split(':::')[0]];
    if (qty > 1 && isSingleQtyItem(prod)) {
      const isBn = get().language === 'bn';
      get().showToast(isBn ? `"${prod.name_bn || prod.name}" ইতিমধ্যে কার্টে আছে` : `"${prod.name}" is already in cart`);
      return;
    }
    set((state) => {
      const newCart = { ...state.cart };
      if (qty <= 0) {
        delete newCart[slug];
      } else {
        newCart[slug] = qty;
      }
      return { cart: newCart };
    });
  },

  // Dynamic Totals & Delivery computation
  getCartTotals: () => {
    const { cart, products, shippingInfo, shippingAddress, sameAsBilling, appliedCoupon } = get();

    let subtotal = 0;
    let totalItemCount = 0;

    Object.entries(cart).forEach(([cartKey, qty]) => {
      if (qty <= 0) return;
      totalItemCount += qty;
      const parts = cartKey.split(':::');
      const baseSlug = parts[0];
      const variantSize = parts[1];
      const prod = products[baseSlug];
      
      let itemPrice = 0;
      if (prod) {
        const variant = variantSize ? resolveVariant(prod, variantSize) : null;
        itemPrice = variant
          ? getEffectiveUnitPrice(variant, getEffectiveUnitPrice(prod))
          : getEffectiveUnitPrice(prod);
      } else {
        itemPrice = cartKey.includes('combo') ? 900 : 0;
      }
      subtotal += itemPrice * qty;
    });

    // Dynamic Delivery Fee calculation based on active district & thana
    let deliveryFee = 0;
    if (totalItemCount > 0) {
      const activeDistrict = (sameAsBilling ? (shippingInfo.district || '') : (shippingAddress.district || '')).trim().toLowerCase();
      const activeThana = (sameAsBilling ? (shippingInfo.thana || '') : (shippingAddress.thana || '')).trim().toLowerCase();

      // Charge stored per thana in the database (synced from Pathao); falls back to local rules until loaded
      deliveryFee = getDeliveryCharge(activeDistrict, activeThana);
    }

    // Group Offers: each group is discounted on its own pieces total
    const groupMap = new Map();
    Object.entries(cart).forEach(([k, q]) => {
      const [slugKey, variantSize] = k.split(':::');
      const prod = products[slugKey];
      if (!(q > 0) || !prod?.groupOffer) return;
      const variant = variantSize ? resolveVariant(prod, variantSize) : null;
      const unitPrice = variant
        ? getEffectiveUnitPrice(variant, getEffectiveUnitPrice(prod))
        : getEffectiveUnitPrice(prod);
      const g = groupMap.get(prod.groupOffer.id) || { rule: prod.groupOffer, subtotal: 0 };
      g.subtotal += unitPrice * q;
      groupMap.set(prod.groupOffer.id, g);
    });
    const groups = [...groupMap.values()].map((g) => ({ ...g, ...groupOfferDiscount(g.rule, g.subtotal) }));
    const groupDiscount = groups.reduce((s, g) => s + g.discount, 0);
    // First group still under its minimum order amount (checkout should not go ahead)
    const groupBlocked = groups.find((g) => !g.eligible) || null;
    const isDirectOfferFreeDelivery = Object.entries(cart).some(([k, q]) => q > 0 && products[k.split(':::')[0]]?.freeDelivery === true);

    // Site-wide Direct Offers (evaluated across cart subtotal, excluding excludedProducts)
    const { siteWideOffers, customer } = get();
    const isLoggedInMember = Boolean(customer && (customer.id || customer._id || customer.email));
    let siteWideDiscount = 0;
    let memberDiscount = 0;
    let siteWideOfferName = '';
    let siteWideFreeDelivery = false;
    (siteWideOffers || []).forEach((offer) => {
      if (offer.membersOnly && !isLoggedInMember) return;
      const excluded = new Set((offer.excludedProducts || []).map(String));
      let eligibleSubtotal = 0;
      let discountableSubtotal = 0;
      Object.entries(cart).forEach(([k, q]) => {
        if (!(q > 0)) return;
        const [slugKey, variantId] = k.split(':::');
        const prod = products[slugKey];
        if (!prod) return;
        const keys = [prod._id, prod.id, prod.did, slugKey].filter(Boolean).map(String);
        if (keys.some((id) => excluded.has(id))) return;
        const variant = variantId ? resolveVariant(prod, variantId) : null;
        const price = variant
          ? getEffectiveUnitPrice(variant, getEffectiveUnitPrice(prod))
          : getEffectiveUnitPrice(prod);
        eligibleSubtotal += price * q;
        if (!prod.directOffer && !prod.groupOffer) discountableSubtotal += price * q;
      });
      if (eligibleSubtotal <= 0 || eligibleSubtotal < Number(offer.minOrderAmount || 0)) return;
      if (offer.freeDelivery) siteWideFreeDelivery = true;
      if (offer.discountPercent > 0) {
        if (offer.membersOnly) {
          const amt = Math.round((eligibleSubtotal * offer.discountPercent) / 100);
          if (amt > memberDiscount) {
            memberDiscount = amt;
            if (!siteWideOfferName) siteWideOfferName = offer.name || '';
          }
        } else {
          const amt = Math.round((discountableSubtotal * offer.discountPercent) / 100);
          if (amt > siteWideDiscount) {
            siteWideDiscount = amt;
            siteWideOfferName = offer.name || '';
          }
        }
      }
    });
    siteWideDiscount += memberDiscount;

    // Dynamic Coupon Discount Calculation
    let discountAmount = 0;
    let isFreeShippingCoupon = false;
    let originalDeliveryFee = deliveryFee;

    let effectiveCoupon = appliedCoupon;

    if (effectiveCoupon && subtotal > 0) {
      const minOrder = Number(effectiveCoupon.minOrderAmount || 0);
      if (subtotal >= minOrder) {
        if (effectiveCoupon.discountType === 'free_shipping') {
          isFreeShippingCoupon = true;
          deliveryFee = 0;
          discountAmount = 0;
        } else if (effectiveCoupon.discountType === 'percentage') {
          discountAmount = Math.round((subtotal * Number(effectiveCoupon.discountValue || 0)) / 100);
          discountAmount = Math.max(0, Math.min(subtotal, discountAmount));
        } else {
          discountAmount = Number(effectiveCoupon.discountValue || 0);
          discountAmount = Math.max(0, Math.min(subtotal, discountAmount));
        }
      }
    }

    const FREE_DELIVERY_THRESHOLD = 1000;
    const isThresholdFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;

    if (isDirectOfferFreeDelivery || siteWideFreeDelivery || isThresholdFreeDelivery) deliveryFee = 0;

    const couponDiscount = discountAmount;
    const clampedSiteWide = Math.min(Math.max(0, subtotal - couponDiscount - groupDiscount), siteWideDiscount);
    discountAmount = Math.min(subtotal, couponDiscount + groupDiscount + clampedSiteWide);
    const grandTotal = Math.max(0, subtotal + deliveryFee - discountAmount);

    return {
      isDirectOfferFreeDelivery,
      siteWideFreeDelivery,
      isThresholdFreeDelivery,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      isFreeDelivery: isFreeShippingCoupon || isDirectOfferFreeDelivery || siteWideFreeDelivery || isThresholdFreeDelivery,
      subtotal,
      deliveryFee,
      originalDeliveryFee,
      isFreeShippingCoupon,
      discountAmount,
      couponDiscount,
      groupDiscount,
      siteWideDiscount: clampedSiteWide,
      siteWideOfferName,
      groups,
      groupBlocked,
      grandTotal,
      itemCount: totalItemCount,
      appliedCoupon: effectiveCoupon
    };
  },

  // Order submission with exact Decantre-compatible Payload & live backend API dispatch
  submitOrder: async (customPayload = null, options = {}) => {
    if (get().isPlacingOrder) {
      return { ok: false, message: 'Order submission already in progress' };
    }
    set({ isPlacingOrder: true });
    try {
      const totals = get().getCartTotals();
      const appliedCoupon = totals.appliedCoupon || get().appliedCoupon;
      const cart = get().cart;
      const shippingInfo = get().shippingInfo;
      const shippingAddress = get().shippingAddress;
      const sameAsBilling = get().sameAsBilling;
      const orderNotes = get().orderNotes;
      const products = get().products;
      const nowIso = new Date().toISOString();

      const isBn = get().language === 'bn';
      if (!customPayload) {
        for (const [cartKey, qty] of Object.entries(cart)) {
          if (!(qty > 0)) continue;
          const [slug, variantSize] = cartKey.split(':::');
          const prod = products[slug];
          if (prod && hasProductVariants(prod)) {
            const variant = resolveVariant(prod, variantSize);
            if (!variant) {
              throw new Error(isBn ? 'অনুগ্রহ করে পণ্যের সঠিক ভ্যারিয়েন্ট নির্বাচন করুন।' : 'Please select a valid variation for all variant products.');
            }
            if (isVariantOutOfStock(variant)) {
              throw new Error(isBn ? `"${prod.name_bn || prod.name}"-এর নির্বাচিত ভ্যারিয়েন্টটি আউট অব স্টক।` : `Selected variation for "${prod.name}" is out of stock.`);
            }
          }
        }
      }

      const orderPayload = customPayload || {
        ...(options?.isLead ? { isLead: true, setNewOrderAsLead: true } : {}),
        billingInfo: {
          fullName: (shippingInfo.fullName || '').trim(),
          phone: (shippingInfo.phone || '').trim(),
          email: (shippingInfo.email || '').trim(),
          address: (shippingInfo.address || '').trim(),
          city: (shippingInfo.city || shippingInfo.district || 'Dhaka').trim(),
          thana: (shippingInfo.thana || '').trim(),
          district: (shippingInfo.district || 'Dhaka').trim(),
          state: (shippingInfo.division || shippingInfo.district || 'Dhaka').trim(),
          division: (shippingInfo.division || shippingInfo.district || 'Dhaka').trim(),
          zip: (shippingInfo.zip || '').trim()
        },
        shippingInfo: !sameAsBilling ? {
          fullName: (shippingAddress.fullName || '').trim(),
          phone: (shippingAddress.phone || '').trim(),
          address: (shippingAddress.address || '').trim(),
          city: (shippingAddress.city || shippingAddress.district || 'Dhaka').trim(),
          thana: (shippingAddress.thana || '').trim(),
          district: (shippingAddress.district || 'Dhaka').trim(),
          state: (shippingAddress.division || shippingAddress.district || 'Dhaka').trim(),
          division: (shippingAddress.division || shippingAddress.district || 'Dhaka').trim(),
          zip: (shippingAddress.zip || '').trim()
        } : null,
        shipToDifferentAddress: !sameAsBilling,
        orderNotes: (orderNotes || '').trim(),
        subtotal: totals.subtotal,
        shippingFee: totals.deliveryFee,
        shippingTotalAmount: totals.deliveryFee,
        discountTotalAmount: totals.discountAmount || 0,
        couponCode: appliedCoupon ? String(appliedCoupon.code).trim().toUpperCase() : null,
        total: totals.grandTotal,
        items: Object.entries(cart)
          .filter(([_, qty]) => qty > 0)
          .map(([cartKey, qty]) => {
            const [slug, variantSize] = cartKey.split(':::');
            const prod = products[slug];
            const variant = variantSize ? resolveVariant(prod, variantSize) : null;
            const rawId = prod?.mongoId || prod?._id || prod?.id || undefined;
            const itemType = prod?.itemType || (prod?.type === 'item' ? 'item' : 'product');
            const unitPrice = variant
              ? getEffectiveUnitPrice(variant, getEffectiveUnitPrice(prod))
              : getEffectiveUnitPrice(prod, cartKey.includes('combo') ? 900 : 0);
            return {
              productId: itemType !== 'item' ? rawId : undefined,
              itemId: itemType === 'item' ? rawId : undefined,
              itemType: itemType,
              productDid: prod?.did || slug,
              name: prod?.name || slug,
              sku: variant?.sku || prod?.sku || '',
              image: variant?.imageUrl || prod?.imageUrl || prod?.image || '',
              quantity: qty,
              unitPrice,
              size: prod?.groupOffer ? `Group Offer: ${prod.groupOffer.name}` : (variant?.size || variantSize || prod?.size || 'Standard Pack')
            };
          })
      };

      const result = await sendOrder(orderPayload, { withToken: !!orderPayload.promo });
      if (!result.ok) {
        const error = new Error(result.message || 'Failed to reach order server. Please check your connection.');
        if (result.code) {
          error.code = result.code;
          error.reason = result.contactReason;
        }
        throw error;
      }
      const sentPayload = result.payload;
      const resolvedOrderNumber = String(result.orderNumber || '').trim();
      if (!resolvedOrderNumber) {
        throw new Error('Order number missing from server response.');
      }

      const newOrder = {
        orderId: resolvedOrderNumber,
        orderNumber: resolvedOrderNumber,
        date: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
        timestamp: nowIso,
        customer: {
          name: orderPayload.billingInfo.fullName,
          mobile: orderPayload.billingInfo.phone,
          email: orderPayload.billingInfo.email,
          address: orderPayload.billingInfo.address,
          district: orderPayload.billingInfo.district,
          thana: orderPayload.billingInfo.thana
        },
        shippingRecipient: orderPayload.shippingInfo ? {
          name: orderPayload.shippingInfo.fullName,
          mobile: orderPayload.shippingInfo.phone,
          address: orderPayload.shippingInfo.address,
          district: orderPayload.shippingInfo.district,
          thana: orderPayload.shippingInfo.thana
        } : null,
        shipToDifferentAddress: orderPayload.shipToDifferentAddress,
        orderNotes: orderPayload.orderNotes,
        payload: sentPayload,
        items: { ...get().cart },
        totals,
        serverData: result.data || null
      };

      trackOrderPlaced(newOrder, get().products, result.asLead);

      set({
        lastOrder: newOrder,
        cart: {},
        appliedCoupon: null,
        couponCodeInput: '',
        couponError: ''
      });

      get().navigateTo('confirmation');
      return { success: true, orderNumber: resolvedOrderNumber, data: result.data };
    } finally {
      set({ isPlacingOrder: false });
    }
  }
}));

// Persists cart changes to localStorage so page refreshes never clear the cart
if (typeof window !== 'undefined' && window.localStorage) {
  let prevCart = useStore.getState().cart;
  useStore.subscribe((state) => {
    if (state.cart === prevCart) return;
    prevCart = state.cart;
    try {
      if (Object.keys(state.cart || {}).length === 0) {
        window.localStorage.removeItem(CART_STORAGE_KEY);
      } else {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
      }
    } catch (_) {}
  });
}

// Keeps store customer state aligned with customerAuth token lifecycle
if (typeof window !== 'undefined') {
  useStore.getState().syncCustomer();
  window.addEventListener(SESSION_EVENT, () => {
    useStore.getState().syncCustomer();
  });
}
