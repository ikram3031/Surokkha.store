import { useEffect, useRef } from 'react'
import { getCheckoutSessionId, saveCheckoutLead, type CheckoutLeadPayload } from '@flashSale/lib/api/checkoutLeads'
import { getFbIdentifiers, pixelTrack, setPixelUserData } from '@flashSale/lib/pixel'
import { trackProductEvents } from '@flashSale/lib/api/productEvents'
import { firstTime, noteAction } from './botGuard'
import { LEAD_DEBOUNCE_MS } from './config'

type LeadInput = Omit<CheckoutLeadPayload, 'fbp' | 'fbc' | 'externalId'>

// Builds Meta custom_data from abandoned-checkout items for InitiateCheckout deduplication
const buildCustomData = (lead: LeadInput) => ({
  content_ids: lead.items.map((i) => i.slug),
  contents: lead.items.map((i) => ({ id: i.slug, quantity: i.quantity, item_price: i.unitPrice })),
  content_type: 'product',
  value: lead.cartTotal,
  currency: 'BDT',
  num_items: lead.items.reduce((s, i) => s + i.quantity, 0),
})

// Sends the abandoned-checkout lead and fires InitiateCheckout (Pixel + CAPI) once per session when saved
const sendLead = (lead: LeadInput, keepalive = false) => {
  const { fbp, fbc, externalId } = getFbIdentifiers()
  const fireIc = lead.items.length > 0 && firstTime('ic')
  let customData: Record<string, unknown> | undefined
  if (fireIc) {
    noteAction('checkout')
    customData = buildCustomData(lead)
    setPixelUserData({ phone: lead.phone, email: lead.email, fullName: lead.fullName, district: lead.district })
    pixelTrack('InitiateCheckout', {
      value: lead.cartTotal,
      currency: 'BDT',
      content_ids: lead.items.map((i) => i.slug),
      content_type: 'product',
      num_items: lead.items.reduce((s, i) => s + i.quantity, 0),
    }, `ic_${getCheckoutSessionId()}`)
    trackProductEvents(
      lead.items.map((i) => ({
        eventType: 'checkout',
        productKey: i.slug,
        productName: i.name,
        quantity: i.quantity,
        value: i.unitPrice * i.quantity,
      })),
    )
  }
  return saveCheckoutLead(
    {
      ...lead,
      fbp,
      fbc,
      externalId,
      ...(fireIc ? { initiateCheckout: true, customData } : {}),
    },
    keepalive,
  )
}

// Returns true once the customer has typed into any checkout form field
const hasAnyFormInput = (lead: LeadInput): boolean =>
  Boolean(lead.fullName?.trim() || lead.phone?.trim() || lead.email?.trim() || lead.address?.trim() || lead.district?.trim())

// Saves what the customer typed once they pause, and once more when the page closes, unless an order is being placed
export const useCheckoutLead = (buildLead: () => LeadInput, deps: unknown[]) => {
  const buildRef = useRef(buildLead)
  const submittingRef = useRef(false)
  buildRef.current = buildLead
  const sig = JSON.stringify(deps)
  useEffect(() => {
    const lead = buildRef.current()
    if (!hasAnyFormInput(lead)) return undefined
    const timer = setTimeout(() => sendLead(buildRef.current()), LEAD_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [sig])
  useEffect(() => {
    const flush = () => {
      if (submittingRef.current) return
      const lead = buildRef.current()
      if (hasAnyFormInput(lead)) sendLead(lead, true)
    }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])
  return submittingRef
}
