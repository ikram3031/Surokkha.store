import { api } from '@offer/lib/api/client'
import { getFbIdentifiers } from '@offer/lib/pixel'
import { SITE_CONFIG } from '@common/config/siteConfig'

// Browser pixel and server CAPI send the same event_id, so Meta counts each view / add-to-cart once
export const newEventId = (prefix: string) => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

interface ServerEvent {
  /** Catalog content id (product did); must match the pixel's content_ids */
  productDid: string
  productName?: string
  price?: number
  eventId: string
}

// Posts a server-side tracking event with site slug and Meta identifiers
const post = (path: string, payload: Record<string, unknown>) => {
  return api
    .post<void>(path, { site: SITE_CONFIG.siteKey, ...payload, ...getFbIdentifiers(), eventSourceUrl: window.location.href }, { keepalive: true })
    .catch(() => {})
}

// Sends server-side AddToCart event to Meta CAPI and TikTok
export const trackAddToCart = (payload: ServerEvent & { qty?: number }) => {
  const { qty, ...rest } = payload
  return post('/events/add-to-cart', { ...rest, quantity: qty ?? 1 })
}

// Sends server-side ViewContent event to Meta CAPI
export const trackViewContent = (payload: ServerEvent) => {
  return post('/events/view-content', { ...payload })
}

// Sends server-side AddPaymentInfo event to Meta CAPI
export const trackAddPaymentInfo = (payload: { customData: Record<string, unknown>; paymentType?: string; eventId: string; user?: Record<string, unknown> }) => {
  return post('/events/add-payment-info', { ...payload, paymentType: payload.paymentType ?? 'Cash on Delivery' })
}

// Sends server-side PageView event to Meta CAPI for pixel deduplication
export const trackPageViewCapi = (eventId: string) => post('/events/page-view', { eventId })
