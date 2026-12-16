import type { ProductArt } from '@flashSale/components/icons/ArtIcons'
import { L } from '@flashSale/lib/i18n'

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

export const READY_COMBOS_TITLE = 'à¦…à¦¥à¦¬à¦¾ à¦†à¦®à¦¾à¦¦à§‡à¦° à¦•à¦®à§à¦¬à§‹ à¦¥à§‡à¦•à§‡ à¦¬à§‡à¦›à§‡ à¦¨à¦¿à¦¨'

export const variantPrice = (p: OfferProduct, v?: OfferVariant) => v?.price ?? p.price

/** Lowest price, shown as "from à§³X" on variable products */
export const fromPrice = (p: OfferProduct) => p.price

// Combo discount by subtotal (no free delivery here, delivery is always charged)
export const DISCOUNT_TIERS = [
  { min: 500, off: 20 },
  { min: 1000, off: 25 },
  { min: 1500, off: 30 },
]

export const tierFor = (subtotal: number) => [...DISCOUNT_TIERS].reverse().find((t) => subtotal >= t.min)
export const nextTier = (subtotal: number) => DISCOUNT_TIERS.find((t) => subtotal < t.min)

// Same caps the backend enforces on /orders/new-order
export const MAX_QTY_PER_ORDER = 20

// Delivery charge, same tiers as SurokkhaShop's checkout (no free-delivery threshold on this page).
// Thana names are Pathao zones like "Bank Colony, Savar", so suburbs are matched by name fragment.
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
  dhakaCity: L('Dhaka City', 'à¦¢à¦¾à¦•à¦¾ à¦¸à¦¿à¦Ÿà¦¿'),
  dhakaSuburbs: L('Dhaka suburbs', 'à¦¢à¦¾à¦•à¦¾à¦° à¦ªà¦¾à¦°à§à¦¶à§à¦¬à¦¬à¦°à§à¦¤à§€ à¦à¦²à¦¾à¦•à¦¾'),
  outsideDhaka: L('Outside Dhaka', 'à¦¢à¦¾à¦•à¦¾à¦° à¦¬à¦¾à¦‡à¦°à§‡'),
}
