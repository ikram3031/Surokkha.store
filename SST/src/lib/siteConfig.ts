import { api } from '@/lib/api/client'

export const STORE_WHATSAPP_NUMBER = '8801857245857'
export const STORE_WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}`
/** The same number written out for people to read and dial, as the footer shows it. */
export const STORE_WHATSAPP_DISPLAY = '+880 1857-245857'

export interface SiteMetaPixelConfig {
  pixelId: string
  enabled: boolean
  enableBrowserPixel?: boolean
  enableCapi?: boolean
  advancedMatching?: boolean
}

/** CMS-driven data the storefront needs before it first renders (GET /store/v1/site-config). */
export interface SiteConfig {
  cms: {
    /** section key → image path, e.g. { categories: "/uploads/cms/categories.webp?v=…" } */
    sectionBackgrounds: Record<string, string>
  }
  /** Store browser pixel from the dashboard (Settings > Meta Pixel > Store); null when the API could not resolve it. */
  metaPixel: SiteMetaPixelConfig | null
  excludeMetaTracking?: boolean
}

const EMPTY: SiteConfig = { cms: { sectionBackgrounds: {} }, metaPixel: null, excludeMetaTracking: false }

let current: SiteConfig = EMPTY
let loading: Promise<SiteConfig> | null = null
const listeners = new Set<() => void>()

/** Starts (once) and returns the site-config request. Never rejects: on failure the empty config stays. */
export function loadSiteConfig(): Promise<SiteConfig> {
  loading ??= api
    .get<{ data?: Partial<SiteConfig> & { pixel?: Partial<SiteMetaPixelConfig>; trackingConfig?: { meta?: Partial<SiteMetaPixelConfig> } } }>('/site-config')
    .then((res) => {
      const rawMeta = res.data?.metaPixel ?? res.data?.trackingConfig?.meta ?? res.data?.pixel ?? null
      const metaPixel: SiteMetaPixelConfig | null = rawMeta
        ? {
            pixelId: String(rawMeta.pixelId || ''),
            enabled: Boolean(rawMeta.enabled),
            enableBrowserPixel: rawMeta.enableBrowserPixel !== false,
            enableCapi: rawMeta.enableCapi !== false,
            advancedMatching: rawMeta.advancedMatching !== false,
          }
        : null
      current = {
        cms: { sectionBackgrounds: res.data?.cms?.sectionBackgrounds ?? {} },
        metaPixel,
        excludeMetaTracking: Boolean(res.data?.excludeMetaTracking),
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
