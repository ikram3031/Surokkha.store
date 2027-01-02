import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  ActivePage,
  CartItem,
  CategoryId,
  FilterState,
  Member,
  OrderDetails,
  Product,
  ProductVariant,
  ProfileTab,
  Review,
} from '../types';

async function hashPassword(password: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`kk_salt_${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let hash = 0;
  for (let i = 0; i < password.length; i++) {
    hash = (hash << 5) - hash + password.charCodeAt(i);
    hash |= 0;
  }
  return `fb_${hash}`;
}

interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  country?: string;
}

interface UpdateMemberPayload {
  fullName: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  country?: string;
}

interface AppStore {
  // Cart State
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  updateQuantity: (productId: string, quantity: number, variantId?: string) => void;
  clearCart: () => void;
  getCartSubtotal: () => number;
  getCartItemCount: () => number;

  // Wishlist State
  wishlist: string[];
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  toggleWishlist: (productId: string) => void;
  isInWishlist: (productId: string) => boolean;

  // Navigation & Page State
  activePage: ActivePage;
  setActivePage: (page: ActivePage) => void;
  profileTab: ProfileTab;
  setProfileTab: (tab: ProfileTab) => void;
  trackedOrderId: string | null;
  setTrackedOrderId: (orderId: string | null) => void;
  openProfile: (tab?: ProfileTab, trackOrderId?: string) => void;

  // UI & Filter State
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;

  isCheckoutOpen: boolean;
  setIsCheckoutOpen: (open: boolean) => void;

  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;

  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;

  // Auth & Membership State
  members: Member[];
  currentMemberId: string | null;
  isAuthModalOpen: boolean;
  authModalMode: 'login' | 'register';
  openAuthModal: (mode?: 'login' | 'register') => void;
  closeAuthModal: () => void;
  getCurrentMember: () => Member | null;
  registerMember: (payload: RegisterPayload) => Promise<{ ok: boolean; error?: string }>;
  loginMember: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutMember: () => void;
  updateMemberInfo: (payload: UpdateMemberPayload) => { ok: boolean; error?: string };

  filterState: FilterState;
  setFilterState: (partial: Partial<FilterState>) => void;
  resetFilters: () => void;

  activeCategory: CategoryId;
  setActiveCategory: (cat: CategoryId) => void;

  currency: string;
  setCurrency: (c: string) => void;

  // Recent searches
  recentSearches: string[];
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;

  // Orders
  orders: OrderDetails[];
  lastPlacedOrder: OrderDetails | null;
  setLastPlacedOrder: (order: OrderDetails | null) => void;
  addOrder: (order: OrderDetails) => void;
  updateOrderStatus: (orderId: string, status: OrderDetails['status']) => void;

  // Member Product Reviews
  productReviews: Record<string, Review[]>;
  addProductReview: (productId: string, rating: number, comment: string) => { ok: boolean; error?: string };

  // Performance stats state
  imageLoadTimes: number[];
  recordImageLoadTime: (timeMs: number) => void;
}

const initialFilterState: FilterState = {
  category: 'all',
  searchQuery: '',
  priceRange: [0, 50],
  sortBy: 'featured',
  inStockOnly: false,
};

export const useStore = create<AppStore>()(
  persist(
    (set, get) => ({
      // Cart
      cart: [],
      isCartOpen: false,
      setIsCartOpen: (open) => set({ isCartOpen: open }),

      addToCart: (product, variant, quantity = 1) => {
        const { cart } = get();
        const existingIndex = cart.findIndex(
          (item) =>
            item.product.id === product.id &&
            ((!variant && !item.selectedVariant) || item.selectedVariant?.id === variant?.id)
        );

        if (existingIndex > -1) {
          const updated = [...cart];
          updated[existingIndex].quantity += quantity;
          set({ cart: updated, isCartOpen: true });
        } else {
          set({
            cart: [...cart, { product, selectedVariant: variant, quantity }],
            isCartOpen: true,
          });
        }
      },

      removeFromCart: (productId, variantId) => {
        set({
          cart: get().cart.filter(
            (item) =>
              !(
                item.product.id === productId &&
                ((!variantId && !item.selectedVariant) || item.selectedVariant?.id === variantId)
              )
          ),
        });
      },

      updateQuantity: (productId, quantity, variantId) => {
        if (quantity <= 0) {
          get().removeFromCart(productId, variantId);
          return;
        }

        set({
          cart: get().cart.map((item) => {
            if (
              item.product.id === productId &&
              ((!variantId && !item.selectedVariant) || item.selectedVariant?.id === variantId)
            ) {
              return { ...item, quantity };
            }
            return item;
          }),
        });
      },

      clearCart: () => set({ cart: [] }),

      getCartSubtotal: () => {
        return get().cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
      },

      getCartItemCount: () => {
        return get().cart.reduce((count, item) => count + item.quantity, 0);
      },

      // Wishlist
      wishlist: ['plush-1', 'desk-1'],
      isWishlistOpen: false,
      setIsWishlistOpen: (open) => set({ isWishlistOpen: open }),

      toggleWishlist: (productId) => {
        const { wishlist } = get();
        if (wishlist.includes(productId)) {
          set({ wishlist: wishlist.filter((id) => id !== productId) });
        } else {
          set({ wishlist: [...wishlist, productId] });
        }
      },

      isInWishlist: (productId) => get().wishlist.includes(productId),

      // Navigation & Pages
      activePage: 'home',
      setActivePage: (page) =>
        set({
          activePage: page,
          ...(page !== 'product' ? { selectedProduct: null } : {}),
        }),
      profileTab: 'info',
      setProfileTab: (tab) => set({ profileTab: tab }),
      trackedOrderId: null,
      setTrackedOrderId: (orderId) => set({ trackedOrderId: orderId }),
      openProfile: (tab = 'info', trackOrderId) =>
        set({
          activePage: 'profile',
          selectedProduct: null,
          profileTab: tab,
          trackedOrderId: trackOrderId ?? get().trackedOrderId,
        }),

      // UI
      selectedProduct: null,
      setSelectedProduct: (product) =>
        set({
          selectedProduct: product,
          activePage: product ? 'product' : 'home',
        }),

      isCheckoutOpen: false,
      setIsCheckoutOpen: (open) => set({ isCheckoutOpen: open }),

      isSearchOpen: false,
      setIsSearchOpen: (open) => set({ isSearchOpen: open }),

      isMobileMenuOpen: false,
      setIsMobileMenuOpen: (open) => set({ isMobileMenuOpen: open }),

      // Auth & Membership
      members: [],
      currentMemberId: null,
      isAuthModalOpen: false,
      authModalMode: 'login',
      openAuthModal: (mode = 'login') =>
        set({ isAuthModalOpen: true, authModalMode: mode }),
      closeAuthModal: () => set({ isAuthModalOpen: false }),
      getCurrentMember: () => {
        const { members, currentMemberId } = get();
        if (!currentMemberId) return null;
        return members.find((m) => m.id === currentMemberId) || null;
      },

      registerMember: async (payload) => {
        const cleanEmail = payload.email.trim().toLowerCase();
        const cleanName = payload.fullName.trim();
        const cleanPhone = payload.phone?.trim() || '';
        if (!cleanName) {
          return { ok: false, error: 'Please enter your full name.' };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return { ok: false, error: 'Please enter a valid email address.' };
        }
        if (!cleanPhone) {
          return { ok: false, error: 'Please enter your phone number.' };
        }
        if (payload.password.length < 6) {
          return { ok: false, error: 'Password must be at least 6 characters.' };
        }

        const existing = get().members.find((m) => m.email.toLowerCase() === cleanEmail);
        if (existing) {
          return { ok: false, error: 'An account with this email already exists.' };
        }

        const passwordHash = await hashPassword(payload.password);
        const newMember: Member = {
          id: `mem_${Date.now()}`,
          fullName: cleanName,
          email: cleanEmail,
          passwordHash,
          phone: payload.phone?.trim() || '',
          address: payload.address?.trim() || '',
          city: payload.city?.trim() || '',
          zipCode: payload.zipCode?.trim() || '',
          country: payload.country?.trim() || '',
          joinedAt: new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
        };

        set({
          members: [...get().members, newMember],
          currentMemberId: newMember.id,
          isAuthModalOpen: false,
        });

        return { ok: true };
      },

      loginMember: async (email, password) => {
        const cleanEmail = email.trim().toLowerCase();
        const member = get().members.find((m) => m.email.toLowerCase() === cleanEmail);
        if (!member) {
          return { ok: false, error: 'No account found with this email.' };
        }

        const passwordHash = await hashPassword(password);
        if (member.passwordHash !== passwordHash) {
          return { ok: false, error: 'Incorrect password. Please try again.' };
        }

        set({
          currentMemberId: member.id,
          isAuthModalOpen: false,
        });
        return { ok: true };
      },

      logoutMember: () => {
        set({
          currentMemberId: null,
          activePage: 'home',
          selectedProduct: null,
        });
      },

      updateMemberInfo: (payload) => {
        const { members, currentMemberId } = get();
        if (!currentMemberId) {
          return { ok: false, error: 'Please sign in first.' };
        }

        const cleanName = payload.fullName.trim();
        const cleanEmail = payload.email.trim().toLowerCase();
        if (!cleanName) {
          return { ok: false, error: 'Full name cannot be empty.' };
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
          return { ok: false, error: 'Please enter a valid email address.' };
        }

        const duplicate = members.find(
          (m) => m.id !== currentMemberId && m.email.toLowerCase() === cleanEmail
        );
        if (duplicate) {
          return { ok: false, error: 'Another member is already using this email.' };
        }

        set({
          members: members.map((m) =>
            m.id === currentMemberId
              ? {
                  ...m,
                  fullName: cleanName,
                  email: cleanEmail,
                  phone: payload.phone?.trim() || '',
                  address: payload.address?.trim() || '',
                  city: payload.city?.trim() || '',
                  zipCode: payload.zipCode?.trim() || '',
                  country: payload.country?.trim() || '',
                }
              : m
          ),
        });

        return { ok: true };
      },

      activeCategory: 'all',
      setActiveCategory: (cat) => {
        set({
          activeCategory: cat,
          filterState: { ...get().filterState, category: cat },
        });
      },

      filterState: initialFilterState,
      setFilterState: (partial) => set((state) => ({ filterState: { ...state.filterState, ...partial } })),
      resetFilters: () => set({ filterState: initialFilterState, activeCategory: 'all' }),

      currency: '$',
      setCurrency: (c) => set({ currency: c }),

      recentSearches: ['Boba plush', 'Stationery kit', 'Night light', 'Tote bag'],
      addRecentSearch: (query) => {
        const clean = query.trim();
        if (!clean) return;
        const current = get().recentSearches.filter((s) => s.toLowerCase() !== clean.toLowerCase());
        set({ recentSearches: [clean, ...current].slice(0, 6) });
      },
      clearRecentSearches: () => set({ recentSearches: [] }),

      orders: [],
      lastPlacedOrder: null,
      setLastPlacedOrder: (order) => set({ lastPlacedOrder: order }),
      addOrder: (order) =>
        set({
          orders: [order, ...get().orders],
          lastPlacedOrder: order,
          trackedOrderId: order.orderId,
        }),
      updateOrderStatus: (orderId, status) =>
        set({
          orders: get().orders.map((o) =>
            o.orderId === orderId ? { ...o, status } : o
          ),
          lastPlacedOrder:
            get().lastPlacedOrder?.orderId === orderId
              ? { ...get().lastPlacedOrder!, status }
              : get().lastPlacedOrder,
        }),

      productReviews: {},
      addProductReview: (productId, rating, comment) => {
        const member = get().getCurrentMember();
        if (!member) {
          return { ok: false, error: 'Please sign in as a member to leave a review.' };
        }
        const cleanComment = comment.trim();
        if (!cleanComment) {
          return { ok: false, error: 'Please write a short review before submitting.' };
        }
        const clampedRating = Math.min(5, Math.max(1, Math.round(rating)));
        const newReview: Review = {
          id: `rev_${Date.now()}`,
          userName: member.fullName,
          avatar: '',
          rating: clampedRating,
          date: 'Just now',
          comment: cleanComment,
          verifiedPurchase: true,
        };
        const existing = get().productReviews[productId] || [];
        set({
          productReviews: {
            ...get().productReviews,
            [productId]: [newReview, ...existing],
          },
        });
        return { ok: true };
      },

      // Performance tracking
      imageLoadTimes: [120, 145, 98, 110, 135],
      recordImageLoadTime: (timeMs) => {
        set({ imageLoadTimes: [...get().imageLoadTimes.slice(-20), Math.round(timeMs)] });
      },
    }),
    {
      name: 'kawaii-kutir-storage-v1',
      partialize: (state) => ({
        cart: state.cart,
        wishlist: state.wishlist,
        recentSearches: state.recentSearches,
        currency: state.currency,
        members: state.members,
        currentMemberId: state.currentMemberId,
        orders: state.orders,
        productReviews: state.productReviews,
      }),
    }
  )
);
