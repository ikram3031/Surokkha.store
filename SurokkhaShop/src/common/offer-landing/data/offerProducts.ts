import type { ProductArt } from '@offer/components/icons/ArtIcons'
import { L } from '@offer/lib/i18n'

export interface OfferVariant {
  id: string
  label: string
  price: number
  sku: string
  inStock: boolean
}

export interface OfferProduct {
  /** Selection key: the product slug */
  id: string
  apiId: string
  did: string
  /** Catalog slug: the dashboard analytics key, same as the main site */
  slug?: string
  entity: 'product' | 'item'
  sku: string
  name: string
  /** Optional storefront-only label while `name` stays canonical for Meta Pixel/CAPI */
  displayName?: string
  /** Piece count displayed as a top-right badge on the product card */
  pieces?: number
  desc: string
  details: string[]
  price: number
  inStock: boolean
  art: ProductArt
  c1: string
  c2: string
  /** Card and Details slider photos; the drawn art is used when empty */
  images: string[]
  /** Present only on variable products: the card opens the variant picker */
  variants?: OfferVariant[]
  variantLabel?: string
  /** Pre-discount price, shown struck through (ready combos) */
  regularPrice?: number
  /** Shown in the "Or choose our combos" section */
  readyCombo?: boolean
}

export const READY_COMBOS_TITLE = 'অথবা আমাদের কম্বো থেকে বেছে নিন'

export const variantPrice = (p: OfferProduct, v?: OfferVariant) => v?.price ?? p.price

/** Lowest price, shown as "from ৳X" on variable products */
export const fromPrice = (p: OfferProduct) => p.price

export interface DiscountTier {
  min: number
  off: number
}

// Combo discount tiers evaluated on pre-discount subtotal
export const DISCOUNT_TIERS: DiscountTier[] = [
  { min: 400, off: 16 },
  { min: 800, off: 24 },
  { min: 1200, off: 32 },
]

export const tierFor = (subtotal: number, tiers: DiscountTier[] = DISCOUNT_TIERS) =>
  [...tiers].reverse().find((t) => subtotal >= t.min)
export const nextTier = (subtotal: number, tiers: DiscountTier[] = DISCOUNT_TIERS) =>
  tiers.find((t) => subtotal < t.min)

// Minimum post-discount product total that unlocks free delivery on /offer
export const FREE_DELIVERY_THRESHOLD = 1000

// Checks whether the post-discount product total qualifies for free delivery
export const qualifiesForFreeDelivery = (discountedSubtotal: number) =>
  discountedSubtotal >= FREE_DELIVERY_THRESHOLD

// Same caps the backend enforces on /orders/new-order
export const MAX_QTY_PER_ORDER = 20

// Delivery charge tiers matching SurokkhaShop checkout (waived when discounted total meets FREE_DELIVERY_THRESHOLD)
export const DELIVERY = { dhakaCity: 70, dhakaSuburbs: 90, outsideDhaka: 120 }
const DHAKA_SUBURB_THANAS = ['savar', 'ashulia', 'dhamrai', 'keraniganj', 'nawabganj', 'dohar']
const SUBURB_DISTRICTS = ['gazipur', 'narayanganj']

export type DeliveryZone = 'dhakaCity' | 'dhakaSuburbs' | 'outsideDhaka'

export function deliveryZone(district: string, thana: string): DeliveryZone {
  const d = district.trim().toLowerCase()
  const t = thana.trim().toLowerCase()
  if (d === 'dhaka') return DHAKA_SUBURB_THANAS.some((s) => t.includes(s)) ? 'dhakaSuburbs' : 'dhakaCity'
  if (SUBURB_DISTRICTS.includes(d)) return 'dhakaSuburbs'
  return d ? 'outsideDhaka' : 'dhakaCity'
}

export const ZONE_LABEL: Record<DeliveryZone, string> = {
  dhakaCity: L('Dhaka City', 'ঢাকা সিটি'),
  dhakaSuburbs: L('Dhaka suburbs', 'ঢাকার পার্শ্ববর্তী এলাকা'),
  outsideDhaka: L('Outside Dhaka', 'ঢাকার বাইরে'),
}
