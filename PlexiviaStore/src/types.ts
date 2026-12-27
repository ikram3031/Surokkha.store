export type ProductCategory = string;

export interface DirectOfferSummary {
  id: string;
  name: string;
  discountPercent: number;
  freeDelivery: boolean;
}

export interface SiteWideDirectOffer {
  id: string;
  systemKey?: string | null;
  name: string;
  discountPercent: number;
  freeDelivery: boolean;
  membersOnly: boolean;
  minOrderAmount: number;
  excludedProducts?: string[];
}

export interface Product {
  id: string;
  slug?: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  priceFormatted: string;
  image: string;
  description: string;
  features?: string[];
  inStock: boolean;
  featured?: boolean;
  selected?: boolean;
  freeDelivery?: boolean;
  directOffer?: DirectOfferSummary | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface UserProfile {
  name: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  avatar?: string;
}

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
}

export type OrderStatus =
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Out for Delivery'
  | 'Delivered';

export interface OrderTrackingStep {
  step: string;
  description: string;
  date: string;
  completed: boolean;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  trackingCode: string;
  date: string;
  status: OrderStatus;
  paymentMethod: string;
  subtotal: number;
  shippingCost: number;
  total: number;
  shippingAddress: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    price: number;
    image: string;
  }>;
  timeline: OrderTrackingStep[];
}

export type PageView =
  | 'home'
  | 'shop'
  | 'offers'
  | 'contact'
  | 'product-details'
  | 'checkout'
  | 'wishlist'
  | 'profile';

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}
