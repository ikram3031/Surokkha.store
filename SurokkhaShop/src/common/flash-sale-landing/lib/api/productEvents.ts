import { getExternalId } from '@flashSale/lib/pixel'
import { api } from '@flashSale/lib/api/client'
import { SITE_CONFIG } from '@common/config/siteConfig'

export type ProductEventType = 'view' | 'add_to_cart' | 'checkout' | 'purchase'

export interface ProductEvent {
  eventType: ProductEventType
  productKey: string
  productName: string
  quantity?: number
  value?: number
}

const VIEW_REPEAT_WINDOW_MS = 30 * 60 * 1000

// Returns true only on live non-localhost domains so local dev never logs analytics
const isLiveDomain = () => {
  if (typeof window === 'undefined') return false
  const host = (window.location.hostname || '').toLowerCase()
  if (!host || host === 'localhost' || host === '127.0.0.1' || host === '0.0.0.0' || host === '[::1]' || host.endsWith('.local')) {
    return false
  }
  return true
}

function resolveTrafficSource(): string {
  try {
    const params = new URLSearchParams(window.location.search)
    const utm = params.get('utm_source')
    if (utm) return utm.toLowerCase().slice(0, 60)
    if (params.has('fbclid')) return 'facebook'
    if (document.referrer) {
      const host = new URL(document.referrer).hostname.replace(/^www\./, '')
      if (host && host !== window.location.hostname.replace(/^www\./, '')) return host
    }
  } catch {
    /* fall through to direct */
  }
  return 'direct'
}

// Posts first-party product funnel events with the active storefront slug
export const trackProductEvents = (events: ProductEvent[]) => {
  if (!isLiveDomain() || events.length === 0) return
  const visitorId = getExternalId()
  const source = resolveTrafficSource()
  const referrer = document.referrer || ''
  const pageUrl = window.location.href
  const site = SITE_CONFIG.siteKey
  api
    .post<void>(
      '/product-events',
      { site, events: events.map((e) => ({ site, visitorId, source, referrer, pageUrl, ...e })) },
      { keepalive: true },
    )
    .catch(() => {})
}

/** The key the dashboard groups a product by (same as the shop: slug, else id). */
export const productKeyOf = (p: { slug?: string; apiId?: string; id: number }) => p.slug ?? p.apiId ?? String(p.id)

/** One "view" per visitor per product per 30 minutes, so refreshes and back/forward don't inflate the count. */
export function trackProductView(productKey: string, productName: string) {
  const storageKey = `_sk_pv_${productKey}`
  try {
    const last = Number(sessionStorage.getItem(storageKey) || 0)
    if (last && Date.now() - last < VIEW_REPEAT_WINDOW_MS) return
    sessionStorage.setItem(storageKey, String(Date.now()))
  } catch {
    /* storage blocked: count the view */
  }
  trackProductEvents([{ eventType: 'view', productKey, productName }])
}

const SKIPPED_PAGE_TYPES = ['product', 'checkout']

// Posts a first-party page view for the dashboard Pages report
export const trackPageView = (pageType: string) => {
  if (!isLiveDomain() || SKIPPED_PAGE_TYPES.includes(pageType)) return
  let landing = false
  try {
    landing = !sessionStorage.getItem('_sk_landed')
    sessionStorage.setItem('_sk_landed', '1')
  } catch {
  }
  const path = window.location.pathname
  const referrer = document.referrer || ''
  const source = resolveTrafficSource()
  const visitorId = getExternalId()
  window.setTimeout(() => {
    api
      .post<void>('/page-views', { site: SITE_CONFIG.siteKey, path, pageType, title: document.title, landing, source, referrer, visitorId }, { keepalive: true })
      .catch(() => {})
  }, 800)
}
