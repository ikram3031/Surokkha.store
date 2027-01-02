import { getSiteConfig, loadSiteConfig } from '@/lib/siteConfig'

// Meta (Facebook) browser pixel. Purchase uses the order number as eventID so it
// de-duplicates against the server-side CAPI Purchase the backend sends with the same id.
// The pixel id is the one saved in the dashboard (Settings > Meta Pixel > Store), served by
// GET /store/v1/site-config: the same settings the backend's store CAPI events use.
// Used only when the site-config API cannot be reached, so tracking keeps working during an API outage
const STORE_FALLBACK_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || '2642398762860982'

type Fbq = ((...args: unknown[]) => void) & { callMethod?: (...args: unknown[]) => void; queue: unknown[][]; loaded?: boolean; version?: string; push?: unknown }

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
  }
}

const EXTERNAL_ID_KEY = '_sk_ext_id'
let memoryExternalId = ''

/** Persistent anonymous id of this browser: pixel external_id, CAPI external_id and dashboard visitor id. */
export function getExternalId(): string {
  try {
    let id = localStorage.getItem(EXTERNAL_ID_KEY)
    if (!id) {
      id = memoryExternalId || `sk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(EXTERNAL_ID_KEY, id)
    }
    return id
  } catch {
    memoryExternalId ||= `sk_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    return memoryExternalId
  }
}

/** Resolves the pixel id for this site, or '' when the dashboard has the browser pixel turned off or IP is excluded. */
async function resolvePixelId(): Promise<string> {
  const { metaPixel, excludeMetaTracking } = await loadSiteConfig()
  if (excludeMetaTracking) return ''
  if (!metaPixel) return STORE_FALLBACK_PIXEL_ID
  if (!metaPixel.enabled || metaPixel.enableBrowserPixel === false) return ''
  return metaPixel.pixelId
}

// Returns whether server-side CAPI tracking is allowed by siteConfig
export const isCapiEnabled = (): boolean => {
  const { metaPixel, excludeMetaTracking } = getSiteConfig()
  if (excludeMetaTracking) return false
  if (metaPixel && metaPixel.enableCapi === false) return false
  return true
}

// Events fired before the pixel id is known wait here, then go out in order
let pending: unknown[][] | null = []
let starting = false

function bootstrap(pixelId: string) {
  // Standard Meta pixel bootstrap (stub queue + async fbevents.js)
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue.push(args)
  } as Fbq
  fbq.push = fbq
  fbq.loaded = true
  fbq.version = '2.0'
  fbq.queue = []
  window.fbq = fbq
  window._fbq = fbq
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://connect.facebook.net/en_US/fbevents.js'
  document.head.appendChild(script)
  // Same visitor id the backend sends as external_id on every Conversions API event, so Meta pairs them.
  // Manual advanced matching: returning customers' saved checkout details go out with every event.
  activePixelId = pixelId
  fbq('init', pixelId, { ...loadMatchData(), external_id: getExternalId() })
}

// ---- Manual advanced matching (Meta normalises and hashes these in the browser) ----
const MATCH_KEY = '_sk_pixel_ud'
let activePixelId = ''
type MatchData = Record<string, string>

function loadMatchData(): MatchData {
  let saved: MatchData = {}
  try {
    saved = JSON.parse(localStorage.getItem(MATCH_KEY) || '{}') || {}
  } catch {
    /* storage blocked */
  }
  // Only the country is assumed. A guessed city/state would be hashed and sent for every visitor,
  // which lowers Meta's match quality instead of raising it: ct/st come from the checkout form.
  return { country: 'bd', ...saved }
}

function toMatchData(c: { phone?: string; email?: string; fullName?: string; district?: string }): MatchData {
  const out: MatchData = {}
  let ph = String(c.phone || '').replace(/\D/g, '').replace(/^0+/, '')
  if (ph.startsWith('1')) ph = `880${ph}`
  if (ph) out.ph = ph
  const em = String(c.email || '').trim().toLowerCase()
  if (em) out.em = em
  const parts = String(c.fullName || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (parts[0]) {
    out.fn = parts[0]
    out.ln = parts.slice(1).join(' ') || parts[0]
  }
  const place = String(c.district || '').toLowerCase().replace(/[^a-z]/g, '')
  if (place) {
    out.ct = place
    out.st = place
  }
  return out
}

/** Hands the customer's checkout details to the pixel (and remembers them) so the next event, e.g. Purchase, carries them. */
export function setPixelUserData(customer: { phone?: string; email?: string; fullName?: string; district?: string }) {
  try {
    const data = { ...loadMatchData(), ...toMatchData(customer) }
    try {
      localStorage.setItem(MATCH_KEY, JSON.stringify(data))
    } catch {
      /* storage blocked */
    }
    // Already-running pixel: merge into its userData (a second fbq('init') would duplicate every event)
    const inst = (window.fbq as unknown as { instance?: { pixelsByID?: Record<string, { userData?: MatchData }> } })?.instance
    const pixel = activePixelId ? inst?.pixelsByID?.[activePixelId] : undefined
    if (pixel) pixel.userData = { ...(pixel.userData || {}), ...data, external_id: getExternalId() }
  } catch {
    /* tracking must never break the storefront */
  }
}

export function initPixel() {
  if (starting || typeof window === 'undefined') return
  starting = true
  resolvePixelId()
    .catch(() => STORE_FALLBACK_PIXEL_ID)
    .then((pixelId) => {
      const queued = pending ?? []
      pending = null
      if (!pixelId) return // browser pixel disabled in the dashboard: drop queued events
      bootstrap(pixelId)
      queued.forEach((args) => window.fbq?.(...args))
    })
}

// Dispatches or queues a Meta pixel track or trackCustom call safely
const dispatchPixelEvent = (method: 'track' | 'trackCustom', event: string, data?: Record<string, unknown>, eventId?: string) => {
  try {
    const args: unknown[] = [method, event, data ?? {}, eventId ? { eventID: eventId } : undefined]
    if (pending) {
      pending.push(args)
      initPixel()
    } else {
      window.fbq?.(...args)
    }
  } catch {
  }
}

// Tracks a standard Meta pixel event
export const pixelTrack = (event: string, data?: Record<string, unknown>, eventId?: string) => {
  dispatchPixelEvent('track', event, data, eventId)
}

// Tracks a custom Meta pixel event
export const pixelTrackCustom = (event: string, data?: Record<string, unknown>, eventId?: string) => {
  dispatchPixelEvent('trackCustom', event, data, eventId)
}

function cookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`))
  return match ? decodeURIComponent(match[1]) : ''
}

/** _fbp / _fbc / external_id let the server-side event match this browser session. */
export function getFbIdentifiers(): { fbp?: string; fbc?: string; externalId?: string } {
  try {
    // The fbclid in the URL is the visitor's latest ad click, so it wins over a cookie left by an earlier
    // click; sending the older one is what Meta reports as a "modified fbclid value in fbc parameter".
    let fbc = cookie('_fbc')
    const fbclid = new URLSearchParams(window.location.search).get('fbclid')
    if (fbclid) {
      // Same click the cookie already holds (e.g. the Meta pixel wrote it): keep its original click time
      if (!fbc.endsWith(`.${fbclid}`)) {
        fbc = `fb.1.${Date.now()}.${fbclid}`
        document.cookie = `_fbc=${encodeURIComponent(fbc)}; path=/; max-age=7776000; SameSite=Lax`
      }
    } else if (fbc) {
      // Meta ignores a click id older than 90 days
      const clickedAt = Number(fbc.split('.')[2])
      if (!Number.isFinite(clickedAt) || Date.now() - clickedAt >= 90 * 24 * 60 * 60 * 1000) fbc = ''
    }
    return { fbp: cookie('_fbp') || undefined, fbc: fbc || undefined, externalId: getExternalId() }
  } catch {
    return { externalId: getExternalId() }
  }
}
