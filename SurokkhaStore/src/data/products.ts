import type { ProductArt } from '@/components/icons/ArtIcons'
import type { GroupOfferRule } from '@/lib/api/groupOffers'
import { L } from '@/lib/i18n'

/** A category slug as the dashboard defines it, e.g. 'wellness', 'perfume'. '' when a product has none. */
export type ProductCategory = string

export interface Product {
  id: number
  /** Primary category slug, from the API. Drives the art/tint lookups. */
  cat: ProductCategory
  /** Primary category's display name as the dashboard set it; shown on cards and the product page. */
  catName?: string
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

// Fallback labels for the three buckets the hardcoded catalog below uses. API products carry
// their own `catName`, so nothing here is consulted for them: never add a category to this map.
const FALLBACK_LABEL: Record<string, string> = {
  wellness: L('Wellness Care', 'ওয়েলনেস কেয়ার'),
  'personal-care': L('Personal Care', 'পার্সোনাল কেয়ার'),
  combo: L('Combo Packs', 'কম্বো প্যাক'),
}

/** A product's category name for display: what the dashboard set, else a known fallback, else nothing. */
export const categoryNameOf = (product: Pick<Product, 'cat' | 'catName'>): string =>
  product.catName || FALLBACK_LABEL[product.cat] || ''

// Soft tint behind each product's art, grouped by category.
// These are decorative/product-grouping colors tied to brand hues,
// kept as theme tokens (muted/accent/secondary) so they still follow the theme.
const CAT_BG: Record<string, string> = {
  wellness: 'bg-secondary',
  'personal-care': 'bg-accent',
  combo: 'bg-muted',
}

/** Tint behind a product's art. Categories with no tint of their own fall back to the neutral one. */
export const catBg = (cat: ProductCategory): string => CAT_BG[cat] || 'bg-secondary'

export const SHIP_FEE = 60
