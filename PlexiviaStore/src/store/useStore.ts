import { create } from 'zustand';
import {
  Product,
  CartItem,
  UserProfile,
  PageView,
  Address,
  OrderRecord,
} from '../types';
import { PRODUCTS, CATEGORIES, CategoryInfo } from '../data/products';
import {
  apiGetProducts,
  apiGetCategories,
  apiCreateOrder,
  apiSubmitContact,
  resolveMediaUrl,
  CreateOrderPayload,
} from '../services/api';

export interface CheckoutFormData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  paymentMethod: 'cod' | 'bkash' | 'card' | string;
  notes?: string;
  couponCode?: string;
}

const INITIAL_ADDRESSES: Address[] = [
  {
    id: 'addr-1',
    label: 'Home',
    fullName: 'Aarav Rahman',
    phone: '+880 1700-000000',
    street: 'House 14, Road 12, Banani',
    city: 'Dhaka',
    postalCode: '1213',
    isDefault: true,
  },
  {
    id: 'addr-2',
    label: 'Office',
    fullName: 'Aarav Rahman',
    phone: '+880 1700-000000',
    street: 'Level 5, Gulshan Avenue, Gulshan 1',
    city: 'Dhaka',
    postalCode: '1212',
    isDefault: false,
  },
];

const INITIAL_ORDERS: OrderRecord[] = [
  {
    id: 'ord-1',
    orderNumber: 'PLX-84920',
    trackingCode: 'TRK-PLX-84920',
    date: 'Dec 06, 2026',
    status: 'Out for Delivery',
    paymentMethod: 'cod',
    subtotal: 2200,
    shippingCost: 0,
    total: 2200,
    shippingAddress: 'House 14, Road 12, Banani, Dhaka 1213',
    items: [
      {
        productId: PRODUCTS[0].id,
        name: PRODUCTS[0].name,
        quantity: 1,
        price: PRODUCTS[0].price,
        image: PRODUCTS[0].image,
      },
      {
        productId: PRODUCTS[5].id,
        name: PRODUCTS[5].name,
        quantity: 1,
        price: PRODUCTS[5].price,
        image: PRODUCTS[5].image,
      },
    ],
    timeline: [
      {
        step: 'Order Confirmed',
        description: 'Your order has been received and confirmed.',
        date: 'Dec 06, 2026 · 10:15 AM',
        completed: true,
      },
      {
        step: 'Packed & Processing',
        description: 'Items quality-checked and packed at our Dhaka hub.',
        date: 'Dec 06, 2026 · 04:30 PM',
        completed: true,
      },
      {
        step: 'Shipped',
        description: 'Handed over to courier partner (TRK-PLX-84920).',
        date: 'Dec 07, 2026 · 09:00 AM',
        completed: true,
      },
      {
        step: 'Out for Delivery',
        description: 'Rider is on the way to your Banani address.',
        date: 'Dec 08, 2026 · 11:20 AM',
        completed: true,
      },
      {
        step: 'Delivered',
        description: 'Package delivered and signed.',
        date: 'Estimated Today',
        completed: false,
      },
    ],
  },
  {
    id: 'ord-2',
    orderNumber: 'PLX-81204',
    trackingCode: 'TRK-PLX-81204',
    date: 'Nov 24, 2026',
    status: 'Delivered',
    paymentMethod: 'bkash',
    subtotal: 2250,
    shippingCost: 0,
    total: 2250,
    shippingAddress: 'Level 5, Gulshan Avenue, Gulshan 1, Dhaka 1212',
    items: [
      {
        productId: PRODUCTS[3].id,
        name: PRODUCTS[3].name,
        quantity: 1,
        price: PRODUCTS[3].price,
        image: PRODUCTS[3].image,
      },
    ],
    timeline: [
      {
        step: 'Order Confirmed',
        description: 'Your order has been received and confirmed.',
        date: 'Nov 24, 2026 · 02:10 PM',
        completed: true,
      },
      {
        step: 'Packed & Processing',
        description: 'Items quality-checked and packed at our Dhaka hub.',
        date: 'Nov 24, 2026 · 06:00 PM',
        completed: true,
      },
      {
        step: 'Shipped',
        description: 'Handed over to courier partner (TRK-PLX-81204).',
        date: 'Nov 25, 2026 · 10:00 AM',
        completed: true,
      },
      {
        step: 'Out for Delivery',
        description: 'Rider arrived in Gulshan 1 delivery zone.',
        date: 'Nov 25, 2026 · 02:45 PM',
        completed: true,
      },
      {
        step: 'Delivered',
        description: 'Delivered successfully to recipient.',
        date: 'Nov 25, 2026 · 03:30 PM',
        completed: true,
      },
    ],
  },
];

interface StoreState {
  // Navigation & Page State
  activePage: PageView;
  selectedProductId: string | null;
  selectedCategory: string;
  searchQuery: string;
  navigateTo: (page: PageView, productId?: string, category?: string) => void;

  // Products & Categories (Dynamic with fallback)
  products: Product[];
  categories: CategoryInfo[];
  isLoadingProducts: boolean;
  fetchProducts: () => Promise<void>;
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
  }>;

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

  // User Profile & Addresses State
  user: UserProfile | null;
  isLoggedIn: boolean;
  isProfileOpen: boolean;
  setIsProfileOpen: (open: boolean) => void;
  login: (name: string, email: string) => void;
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

export const useStore = create<StoreState>((set, get) => ({
  // Navigation
  activePage: 'home',
  selectedProductId: null,
  selectedCategory: 'All',
  searchQuery: '',
  navigateTo: (page, productId, category) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    set({
      activePage: page,
      selectedProductId: productId || null,
      selectedCategory: category !== undefined ? category : get().selectedCategory,
      isMobileMenuOpen: false,
    });
  },

  // Products & Categories
  products: PRODUCTS,
  categories: CATEGORIES,
  isLoadingProducts: false,
  fetchProducts: async () => {
    set({ isLoadingProducts: true });
    try {
      const res = await apiGetProducts({ limit: 100 });
      const rawList = res?.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(rawList) && rawList.length > 0) {
        const mapped: Product[] = rawList.map((p: any) => ({
          id: String(p._id || p.id),
          name: p.name || 'Product',
          category: (p.category?.name || p.category || 'Bags') as any,
          price: Number(p.salePrice || p.price || 0),
          priceFormatted: `৳ ${Number(p.salePrice || p.price || 0).toLocaleString()}`,
          image: resolveMediaUrl(
            p.imageUrl || p.images?.[0] || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80'
          ),
          description: p.description || p.shortDescription || '',
          features: Array.isArray(p.features)
            ? p.features
            : p.specifications
            ? Object.entries(p.specifications).map(([k, v]) => `${k}: ${v}`)
            : [],
          inStock: p.stockStatus === 'instock' || (p.totalStock !== undefined ? p.totalStock > 0 : true),
          featured: Boolean(p.isFeatured || p.featured),
        }));
        set({ products: mapped, isLoadingProducts: false });
      } else {
        set({ isLoadingProducts: false });
      }
    } catch {
      set({ isLoadingProducts: false });
    }
  },
  fetchCategories: async () => {
    try {
      const res = await apiGetCategories();
      const rawList = res?.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(rawList) && rawList.length > 0) {
        const mapped: CategoryInfo[] = rawList.map((c: any) => ({
          id: (c.name || c.id) as any,
          name: c.name || 'Category',
          itemCount: Number(c.productCount || c.itemCount || 0),
          image: resolveMediaUrl(
            c.imageUrl || c.image || 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&h=800&q=80'
          ),
        }));
        set({ categories: mapped });
      }
    } catch {}
  },

  // Cart
  cart: [
    { product: PRODUCTS[0], quantity: 1 },
    { product: PRODUCTS[5], quantity: 1 },
  ],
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
  submitOrder: async (formData: CheckoutFormData) => {
    const { cart, getCartSubtotal } = get();
    const subtotal = getCartSubtotal();
    const shippingCost = subtotal >= 2000 || subtotal === 0 ? 0 : 120;
    const total = subtotal + shippingCost;

    const payload: CreateOrderPayload = {
      billingInfo: {
        fullName: `${formData.firstName} ${formData.lastName}`.trim(),
        phone: formData.phone,
        email: formData.email,
        address: formData.address,
        district: formData.city,
        postalCode: formData.postalCode,
      },
      items: cart.map((item) => ({
        productId: item.product.id,
        name: item.product.name,
        quantity: item.quantity,
        price: item.product.price,
        subtotal: item.product.price * item.quantity,
        image: item.product.image,
      })),
      paymentMethod: formData.paymentMethod,
      subtotal,
      shippingCost,
      total,
      notes: formData.notes,
      couponCode: formData.couponCode,
    };

    set({ isPlacingOrder: true });
    try {
      const res = await apiCreateOrder(payload);
      const orderId =
        res.data?.orderNumber ||
        res.data?._id ||
        res.orderNumber ||
        `PLX-${Math.floor(10000 + Math.random() * 90000)}`;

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
        shippingAddress: `${formData.address}, ${formData.city} ${formData.postalCode}`,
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
  wishlist: ['tote-bag', 'cute-bunny-keychain'],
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

  // User Profile & Addresses
  user: {
    name: 'Aarav Rahman',
    email: 'customer@plexivia.com',
    phone: '+880 1700-000000',
    address: 'House 14, Road 12, Banani',
    city: 'Dhaka',
  },
  isLoggedIn: true,
  isProfileOpen: false,
  setIsProfileOpen: (open) => set({ isProfileOpen: open }),
  login: (name, email) =>
    set({
      user: {
        name,
        email,
        phone: '+880 1700-000000',
      },
      isLoggedIn: true,
      isProfileOpen: false,
    }),
  logout: () =>
    set({
      user: null,
      isLoggedIn: false,
      isProfileOpen: false,
    }),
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
