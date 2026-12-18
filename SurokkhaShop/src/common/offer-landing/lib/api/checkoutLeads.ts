import { api } from '@offer/lib/api/client'
import { SITE_CONFIG } from '@common/config/siteConfig'

const SESSION_KEY = '_sk_checkout_sid'

export interface CheckoutLeadPayload {
  fullName: string
  phone: string
  email: string
  address: string
  district: string
  thana: string
  cartTotal: number
  items: { slug: string; name: string; quantity: number; unitPrice: number }[]
  clickedPurchase?: boolean
  initiateCheckout?: boolean
  customData?: Record<string, unknown>
  fbp?: string
  fbc?: string
  externalId?: string
}

// One id per checkout attempt tying saved lead, Meta InitiateCheckout, and placed order together
export const getCheckoutSessionId = (): string => {
  try {
    let id = localStorage.getItem(SESSION_KEY)
    if (!id) {
      id = `co${Date.now()}${Math.random().toString(36).slice(2, 8)}`
      localStorage.setItem(SESSION_KEY, id)
    }
    return id
  } catch {
    return `co${Date.now()}${Math.random().toString(36).slice(2, 8)}`
  }
}

// Resets checkout session after an order is placed
export const resetCheckoutSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY)
  } catch {
  }
}

// Persists checkout progress via POST /store/v1/checkout-leads fire-and-forget
export const saveCheckoutLead = (payload: CheckoutLeadPayload, keepalive = false) => {
  return api
    .post<void>(
      '/checkout-leads',
      { site: SITE_CONFIG.siteKey, sessionId: getCheckoutSessionId(), ...payload, sourceUrl: window.location.href },
      { keepalive },
    )
    .catch(() => {
    })
}
