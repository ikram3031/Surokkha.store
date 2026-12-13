import { STORE_WHATSAPP_NUMBER } from '@offer/lib/siteConfig'
import { minDelay, useCheckoutLead, trackInitiateCheckout as coreTrackInitiateCheckout } from '@offer/lib/checkout-core'
import { getFbIdentifiers, pixelTrack, setPixelUserData } from '@offer/lib/pixel'
import { newEventId, trackAddToCart as sendAddToCart, trackViewContent as sendViewContent } from '@offer/lib/api/events'
import { trackProductEvents } from '@offer/lib/api/productEvents'
import { getCheckoutSessionId, resetCheckoutSession } from '@offer/lib/api/checkoutLeads'
import { ORDER_PREFIX, PAYMENT_METHOD } from '@offer/lib/checkout-core/config'
import { collectClientSignals } from '@offer/lib/checkout-core/botGuard'

export {
  STORE_WHATSAPP_NUMBER,
  minDelay,
  useCheckoutLead,
  trackProductEvents,
  getCheckoutSessionId,
  resetCheckoutSession,
  ORDER_PREFIX,
  PAYMENT_METHOD,
  collectClientSignals,
}

export const SITE_CONFIG = {
  apiBaseUrl: '/offer-api',
  mediaOrigin: 'https://api.surokkha.store',
  siteKey: 'store',
  domain: typeof window !== 'undefined' ? window.location.hostname : 'surokkhastore.shop',
}

// No-op page event hook matching SurokkhaShop signature (App.tsx already calls trackPageView)
export const trackSitePage = (_page: string) => {}

// Converts Bangla digits in a value to Western digits
export const toEnDigits = (value: string | number): string =>
  String(value).replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)))

// Converts Western digits in a value to Bangla digits
export const bn = (n: string | number): string =>
  String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)])

// Formats an amount as a Bangla taka string
export const tk = (n: number): string => '৳' + bn(Number(n).toLocaleString('en-IN'))

// Normalizes a typed phone number to the local 01XXXXXXXXX form
export const cleanPhone = (value: string): string => {
  const digits = toEnDigits(value).replace(/[^\d]/g, '')
  return digits.startsWith('880') ? digits.slice(2) : digits
}

// Flags a phone number that is already invalid while typing
export const phoneWrongSoFar = (value: string): boolean => {
  const p = cleanPhone(value)
  if (!p || '880'.startsWith(p)) return false
  return !/^0(1([3-9]\d{0,8})?)?$/.test(p)
}

export const FIELD_OK: Record<string, (v: string) => boolean> = {
  name: (v) => v.trim().length >= 2,
  phone: (v) => /^01[3-9]\d{8}$/.test(cleanPhone(v)),
  address: (v) => v.trim().length >= 5,
}

// Fires ViewContent via shared offer-landing browser pixel + CAPI pipeline with deduplicated eventId
export const trackViewContent = (item: { id: string; slug: string; name: string; price: number }) => {
  const eventId = newEventId('vc')
  pixelTrack('ViewContent', {
    content_ids: [item.id],
    content_name: item.name,
    content_type: 'product',
    value: item.price,
    currency: 'BDT',
  }, eventId)
  sendViewContent({ productDid: item.id, productName: item.name, price: item.price, eventId })
}

// Fires AddToCart via shared offer-landing browser pixel + CAPI pipeline with deduplicated eventId
export const trackAddToCart = (item: { id: string; slug: string; name: string; price: number; qty?: number }) => {
  const qty = item.qty ?? 1
  const eventId = newEventId('atc')
  pixelTrack('AddToCart', {
    content_ids: [item.id],
    content_name: item.name,
    content_type: 'product',
    value: item.price * qty,
    currency: 'BDT',
  }, eventId)
  sendAddToCart({ productDid: item.id, productName: item.name, price: item.price, qty, eventId })
}

// Fires InitiateCheckout via shared checkout-core tracking
export const trackInitiateCheckout = (lines: { id: string; slug: string; name: string; price: number; qty: number }[], total: number) => {
  coreTrackInitiateCheckout(lines, total)
}

// Reads Meta browser identifiers for CAPI deduplication
export const getFbp = (): string => getFbIdentifiers().fbp ?? ''
export const getFbc = (): string => getFbIdentifiers().fbc ?? ''
export const getExternalId = (): string => getFbIdentifiers().externalId ?? ''
export const getFbLoginId = (): string => ''

// Persists advanced matching user fields for Meta Pixel
export const syncMetaUserProperties = (user: { phone?: string; name?: string }) => {
  setPixelUserData({ phone: user.phone, fullName: user.name })
}
