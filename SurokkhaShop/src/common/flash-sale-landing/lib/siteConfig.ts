import { api } from '@flashSale/lib/api/client'

export const STORE_WHATSAPP_NUMBER = `88${String(import.meta.env.VITE_WHATSAPP_NUMBER || '01600905774').replace(/^\+?88/, '')}`
export const STORE_WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}`
/** The same number written out for people to read and dial, as the footer shows it. */
export const STORE_WHATSAPP_DISPLAY = '+880 1600-905774'

/** CMS-driven data the storefront needs before it first renders (GET /store/v1/site-config). */
export interface SiteConfig {
  cms: {
    /** section key â†’ image path, e.g. { categories: "/uploads/cms/categories.webp?v=â€¦" } */
    sectionBackgrounds: Record<string, string>
  }
  /** Store browser pixel from the dashboard (Settings > Meta Pixel > Store); null when the API could not resolve it. */
  metaPixel: { pixelId: string; enabled: boolean } | null
}

const EMPTY: SiteConfig = { cms: { sectionBackgrounds: {} }, metaPixel: null }

let current: SiteConfig = EMPTY
let loading: Promise<SiteConfig> | null = null
const listeners = new Set<() => void>()

/** Starts (once) and returns the site-config request. Never rejects: on failure the empty config stays. */
export function loadSiteConfig(): Promise<SiteConfig> {
  loading ??= api
    .get<{ data?: Partial<SiteConfig> }>('/site-config')
    .then((res) => {
      current = {
        cms: { sectionBackgrounds: res.data?.cms?.sectionBackgrounds ?? {} },
        metaPixel: res.data?.metaPixel ?? null,
      }
      listeners.forEach((fn) => fn())
      return current
    })
    .catch(() => current)
  return loading
}

export const getSiteConfig = () => current

/** For useSyncExternalStore: lets late-arriving config (slow API) still update the page. */
export function subscribeSiteConfig(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
