import { api } from '@offer/lib/api/client'

export const STORE_WHATSAPP_NUMBER = '8801857245857'
export const STORE_WHATSAPP_URL = `https://wa.me/${STORE_WHATSAPP_NUMBER}`
/** The same number written out for people to read and dial, as the footer shows it. */
export const STORE_WHATSAPP_DISPLAY = '+880 1857-245857'

export interface SiteConfig {
  cms: {
    sectionBackgrounds: Record<string, string>
  }
  metaPixel: { pixelId: string; enabled: boolean } | null
  storefrontConfig?: {
    pixel?: { pixelId?: string; enabled?: boolean }
    trackingConfig?: {
      meta?: {
        pixelId?: string
        enabled?: boolean
        enableBrowserPixel?: boolean
      }
    }
  } | null
}

const EMPTY: SiteConfig = { cms: { sectionBackgrounds: {} }, metaPixel: null, storefrontConfig: null }

let current: SiteConfig = EMPTY
let loading: Promise<SiteConfig> | null = null
const listeners = new Set<() => void>()

// Starts and caches the public site-config request without rejecting on failure
export const loadSiteConfig = (): Promise<SiteConfig> => {
  loading ??= api
    .get<{ data?: Partial<SiteConfig> }>('/site-config')
    .then((res) => {
      current = {
        cms: { sectionBackgrounds: res.data?.cms?.sectionBackgrounds ?? {} },
        metaPixel: res.data?.metaPixel ?? null,
        storefrontConfig: res.data?.storefrontConfig ?? null,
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
