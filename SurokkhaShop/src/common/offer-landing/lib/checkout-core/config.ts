import { SITE_CONFIG } from '@common/config/siteConfig'

export const PAYMENT_METHOD = 'Cash on Delivery'

// Resolves the active order prefix dynamically from SITE_CONFIG
export const getOrderPrefix = (): string => SITE_CONFIG.orderPrefix || ''

export const LEAD_DEBOUNCE_MS = 1500

export const MIN_ACTION_MS = 350

export const DELIVERY_FEES = { dhaka: 70, suburb: 90, outside: 120 } as const
