import type { ProductArt } from '@/components/icons/ArtIcons'
import type { GroupOfferRule } from '@/lib/api/groupOffers'
import { L } from '@/lib/i18n'

export type ProductCategory = 'wellness' | 'personal-care' | 'combo'

export interface Product {
  id: number
  cat: ProductCategory
  name: string
  desc: string
  price: number
  art: ProductArt
  c1?: string
  c2?: string
  badge?: string
  /** Small thumbnail, for cards and lists */
  image?: string
  /** Full-size image for the product detail page (falls back to `image`) */
  largeImage?: string
  /** Set for products loaded from the API; needed for the product page and order payload. */
  slug?: string
  /** Slugs of every API category the product belongs to (drives the dynamic category menu/filter). */
  categorySlugs?: string[]
  /** API's canonical (English) name — sent on orders, as SurokkhaShop does. */
  apiName?: string
  apiId?: string
  /** Which API collection the product comes from; orders reference items by `itemId`. */
  itemType?: 'product' | 'item'
  did?: string
  gallery?: string[]
  /** Short description as admin-authored HTML (the product page renders it; `desc` is its plain text). */
  descHtml?: string
  longDescription?: string
  regularPrice?: number
  inStock?: boolean
  /** A dashboard Direct Offer gives this product free delivery: an order containing it ships free. */
  freeDelivery?: boolean
  /** Active dashboard Direct Offer on this product (shown on the product page) */
  directOffer?: { name: string; discountPercent: number; freeDelivery: boolean }
  /** Set on cart lines that came from a Group Offer: they are priced together by the offer's rules. */
  groupOffer?: GroupOfferRule
}

export const products: Product[] = [
  { id: 1, cat: 'wellness', name: 'MO White Pack', desc: '10 pcs, everyday comfort', price: 450, art: 'box', c1: '#F4919F', c2: '#C9475F', badge: 'Best Seller' },
  { id: 2, cat: 'wellness', name: 'MO Blue Pack', desc: '10 pcs, lightweight comfort', price: 450, art: 'box', c1: '#F5E6D3', c2: '#948B86' },
  { id: 3, cat: 'wellness', name: 'MO Multi-Texture Pack', desc: '10 pcs, multi-texture edition', price: 450, art: 'box', c1: '#C9475F', c2: '#3A322F' },
  { id: 4, cat: 'personal-care', name: 'Soothing Moisture Care', desc: '50g, gentle daily care', price: 350, art: 'bottle', c1: '#F5E6D3', c2: '#948B86', badge: 'Best Seller' },
  { id: 5, cat: 'combo', name: 'Ultimate 3-in-1 Pack', desc: '30 pcs, all 3 MO editions', price: 1060, art: 'combo', badge: 'Great Value' },
]

export const catLabel: Record<ProductCategory, string> = {
  wellness: L('Wellness Care', 'ওয়েলনেস কেয়ার'),
  'personal-care': L('Personal Care', 'পার্সোনাল কেয়ার'),
  combo: L('Combo Packs', 'কম্বো প্যাক'),
}

// Soft tint behind each product's art, grouped by category.
// These are decorative/product-grouping colors tied to brand hues,
// kept as theme tokens (muted/accent/secondary) so they still follow the theme.
export const catBg: Record<ProductCategory, string> = {
  wellness: 'bg-secondary',
  'personal-care': 'bg-accent',
  combo: 'bg-muted',
}

export const SHIP_FEE = 60
