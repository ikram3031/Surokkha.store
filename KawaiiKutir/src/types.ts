export type CategoryId = 'all' | 'plushies' | 'stationery' | 'desk-decor' | 'blind-boxes' | 'drinkware' | 'accessories';

export interface Category {
  id: CategoryId;
  name: string;
  icon: string;
  count: number;
  description: string;
  bannerImage: string;
}

export interface ProductVariant {
  id: string;
  name: string;
  colorHex?: string;
  image?: string;
  inStock: boolean;
}

export interface Review {
  id: string;
  userName: string;
  avatar: string;
  rating: number;
  date: string;
  comment: string;
  verifiedPurchase: boolean;
  image?: string;
}

export interface Product {
  id: string;
  title: string;
  subtitle: string;
  category: CategoryId;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewCount: number;
  images: string[];
  placeholderColor: string;
  description: string;
  features: string[];
  inStock: boolean;
  stockCount: number;
  isNew?: boolean;
  isBestseller?: boolean;
  variants?: ProductVariant[];
  tags: string[];
  reviews: Review[];
}

export interface CartItem {
  product: Product;
  selectedVariant?: ProductVariant;
  quantity: number;
}

export interface FilterState {
  category: CategoryId;
  searchQuery: string;
  priceRange: [number, number];
  sortBy: 'featured' | 'price-asc' | 'price-desc' | 'rating' | 'newest';
  inStockOnly: boolean;
  tagFilter?: string;
}

export type ActivePage = 'home' | 'product' | 'profile';
export type ProfileTab = 'info' | 'orders' | 'tracking';

export interface Member {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  phone?: string;
  address?: string;
  city?: string;
  zipCode?: string;
  country?: string;
  joinedAt: string;
}

export interface OrderDetails {
  orderId: string;
  memberId?: string;
  trackingNumber: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  shippingAddress: {
    fullName: string;
    email: string;
    phone?: string;
    address: string;
    city: string;
    zipCode: string;
  };
  paymentMethod: 'card' | 'apple-pay' | 'google-pay';
  createdAt: string;
  status: 'processing' | 'shipped' | 'out-for-delivery' | 'delivered';
  estimatedDelivery: string;
}
