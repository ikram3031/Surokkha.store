import type { Order } from '@flashSale/lib/api/orders'
import { groupOfferDiscount, type GroupOfferRule } from '@flashSale/lib/api/groupOffers'

const BN_TO_EN: Record<string, string> = { 'à§¦': '0', 'à§§': '1', 'à§¨': '2', 'à§©': '3', 'à§ª': '4', 'à§«': '5', 'à§¬': '6', 'à§­': '7', 'à§®': '8', 'à§¯': '9' }

export const toEnDigits = (value: string) => value.replace(/[à§¦-à§¯]/g, (c) => BN_TO_EN[c] ?? c)

/** Normalises a Bangladeshi mobile number to +8801XXXXXXXXX (strict length check). */
export function normalizePhone(value: string): string {
  const raw = toEnDigits(value).trim().replace(/[\s\-()]/g, '')
  const digits = raw.replace(/\D/g, '')
  if (digits.startsWith('8801') && digits.length === 13) return '+880' + digits.slice(3)
  if (digits.startsWith('01') && digits.length === 11) return '+88' + digits
  if (digits.startsWith('1') && digits.length === 10) return '+880' + digits
  return raw.startsWith('+') ? '+' + digits : digits
}

/** Sanitizes the 9-digit suffix typed after the locked "01" prefix: first digit must be 3-9, max 9 digits. */
export const sanitizeBdPhoneSuffix = (raw: string): string => {
  let digits = toEnDigits(raw).replace(/\D/g, '')
  if (digits.startsWith('8801') && digits.length > 9) digits = digits.slice(4)
  else if (digits.startsWith('01') && digits.length > 9) digits = digits.slice(2)
  while (digits.length > 0 && !/[3-9]/.test(digits[0])) digits = digits.slice(1)
  return digits.slice(0, 9)
}

/** Extracts the 9-digit suffix from a stored 01XXXXXXXXX / +8801XXXXXXXXX phone value. */
export const bdPhoneSuffix = (value: string): string => {
  const digits = toEnDigits(value || '').replace(/\D/g, '')
  if (digits.startsWith('8801')) return digits.slice(4, 13)
  if (digits.startsWith('01')) return digits.slice(2, 11)
  return sanitizeBdPhoneSuffix(digits)
}

/** Local display form 01XXXXXXXXX for any pasted/typed BD number (+880 1..., 8801..., 1...); unchanged when not a BD mobile. */
export function localPhone(value: string): string {
  const n = normalizePhone(value)
  return /^\+8801\d{9}$/.test(n) ? '0' + n.slice(4) : toEnDigits(value).replace(/[^\d+]/g, '')
}

export const isValidPhone = (value: string) => /^\+8801[3-9]\d{8}$/.test(normalizePhone(value))

export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())

const DHAKA_SUBURBS = ['savar', 'ashulia', 'dhamrai', 'keraniganj', 'nawabganj', 'dohar', 'à¦¸à¦¾à¦­à¦¾à¦°', 'à¦†à¦¶à§à¦²à¦¿à¦¯à¦¼à¦¾', 'à¦§à¦¾à¦®à¦°à¦¾à¦‡', 'à¦•à§‡à¦°à¦¾à¦¨à§€à¦—à¦žà§à¦œ', 'à¦•à§‡à¦°à¦¾à¦£à§€à¦—à¦žà§à¦œ', 'à¦¨à¦¬à¦¾à¦¬à¦—à¦žà§à¦œ', 'à¦¦à§‹à¦¹à¦¾à¦°']

/** Delivery charge by destination â€” identical to SurokkhaShop's getCartTotals. */
export function deliveryFee(district: string, thana: string): number {
  const d = district.trim().toLowerCase()
  if (!d) return 70
  if (d === 'dhaka') {
    // Thana is typed freely now, so match a suburb name anywhere in it (English or Bangla)
    const t = thana.trim().toLowerCase()
    return t && DHAKA_SUBURBS.some((s) => t.includes(s)) ? 90 : 70
  }
  if (d === 'gazipur' || d === 'narayanganj') return 90
  return 120
}

export interface Coupon {
  code: string
  discountType?: 'free_shipping' | 'percentage' | 'fixed' | string
  discountValue?: number
  minOrderAmount?: number
  active?: boolean
  validFrom?: string | null
  validTo?: string | null
}

/** Coupons that only discount ready combos from the Products collection (not "items", not other products). */
export const COMBO_ONLY_COUPONS = ['COMBO20']

export const isComboOnlyCoupon = (code?: string) => COMBO_ONLY_COUPONS.includes(String(code ?? '').toUpperCase())

type CartLine = { product: { price: number; slug?: string; freeDelivery?: boolean; itemType?: string; categorySlugs?: string[]; groupOffer?: GroupOfferRule }; qty: number }

/** The order ships free: it has a product a dashboard Direct Offer gives free delivery */
export const hasFreeDelivery = (lines: CartLine[]) => lines.some(({ product, qty }) => qty > 0 && product.freeDelivery)

/** Pricing of every Group Offer in the cart: each group is discounted on its own pieces total. */
export function groupOfferTotals(lines: CartLine[]) {
  const groups = new Map<string, { rule: GroupOfferRule; subtotal: number }>()
  for (const { product, qty } of lines) {
    const rule = product.groupOffer
    if (!rule) continue
    const g = groups.get(rule.id) ?? { rule, subtotal: 0 }
    g.subtotal += product.price * qty
    groups.set(rule.id, g)
  }
  const list = [...groups.values()].map((g) => ({ ...g, ...groupOfferDiscount(g.rule, g.subtotal) }))
  return {
    groups: list,
    discount: list.reduce((s, g) => s + g.discount, 0),
    subtotal: list.reduce((s, g) => s + g.subtotal, 0),
    /** First group still under its minimum order amount (blocks checkout) */
    short: list.find((g) => !g.eligible),
  }
}

/** Sum of the cart lines a COMBO20-style coupon applies to: Products-collection items in the "combo" category. */
export function comboSubtotal(lines: CartLine[]) {
  return lines
    .filter(({ product }) => product.itemType !== 'item' && !product.groupOffer && product.categorySlugs?.includes('combo'))
    .reduce((sum, { product, qty }) => sum + product.price * qty, 0)
}

export function couponDiscount(coupon: Coupon | null, subtotal: number, fee: number, lines: CartLine[] = []) {
  if (!coupon || subtotal < Number(coupon.minOrderAmount || 0)) return { discount: 0, fee }
  if (coupon.discountType === 'free_shipping') return { discount: 0, fee: 0 }
  const value = Number(coupon.discountValue || 0)
  // Group Offer pieces already carry their own discount, so coupons never stack on them
  const base = isComboOnlyCoupon(coupon.code) ? comboSubtotal(lines) : subtotal - groupOfferTotals(lines).subtotal
  const raw = coupon.discountType === 'percentage' ? Math.round((base * value) / 100) : value
  return { discount: Math.max(0, Math.min(base, raw)), fee }
}

export interface ConfirmedOrder {
  orderNumber: string
  name: string
  phone: string
  address: string
  district: string
  thana: string
  items: { name: string; qty: number; price: number }[]
  subtotal: number
  shipping: number
  discount: number
  total: number
  serverOrder?: Order
}

const LAST_ORDER_KEY = 'surokkha-last-order'

export function saveLastOrder(order: ConfirmedOrder) {
  try {
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(order))
  } catch {
    /* storage unavailable â€” confirmation page falls back to a generic message */
  }
}

export function loadLastOrder(): ConfirmedOrder | null {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY)
    return raw ? (JSON.parse(raw) as ConfirmedOrder) : null
  } catch {
    return null
  }
}
