import { getFbIdentifiers, pixelTrack, setPixelUserData } from '@flashSale/lib/pixel'
import { trackProductEvents } from '@flashSale/lib/api/productEvents'
import { getCheckoutSessionId, saveCheckoutLead } from '@flashSale/lib/api/checkoutLeads'
import { newEventId, trackAddToCart as capiAddToCart, trackViewContent as capiViewContent } from '@flashSale/lib/api/events'
import { firstTime, noteAction } from './botGuard'

export interface TrackLine {
  id: string
  slug?: string
  name: string
  price: number
  qty: number
}

// Cart shape the server CAPI events need: the backend reads content_ids / contents / num_items off `customData`
const cartCustomData = (lines: TrackLine[], total: number) => ({
  content_ids: lines.map((l) => l.id),
  contents: lines.map((l) => ({ id: l.id, quantity: l.qty, item_price: l.price })),
  content_type: 'product',
  value: total,
  currency: 'BDT',
  num_items: lines.reduce((s, l) => s + l.qty, 0),
})

// Sends ViewContent to the pixel and the Conversions API under one event id, so Meta counts the pair once
export const trackViewContent = (line: Pick<TrackLine, 'id' | 'name' | 'price'>) => {
  const eventId = newEventId('vc')
  capiViewContent({ productDid: line.id, productName: line.name, price: line.price, eventId })
  pixelTrack('ViewContent', {
    content_ids: [line.id],
    content_name: line.name,
    content_type: 'product',
    value: line.price,
    currency: 'BDT',
  }, eventId)
}

// Sends AddToCart once per product per page session, counting every click for the bot signals.
// Pixel and Conversions API share one event id so Meta de-duplicates the pair.
export const trackAddToCart = (line: TrackLine) => {
  noteAction('cart')
  if (!firstTime(`atc:${line.id}`)) return
  const eventId = newEventId('atc')
  capiAddToCart({ productDid: line.id, productName: line.name, price: line.price, qty: line.qty, eventId })
  pixelTrack('AddToCart', { value: line.price, currency: 'BDT', content_ids: [line.id], content_name: line.name, content_type: 'product' }, eventId)
  trackProductEvents([{ eventType: 'add_to_cart', productKey: line.slug || line.id, productName: line.name, quantity: 1, value: line.price }])
}

// Sends InitiateCheckout once per checkout session with the ic_<sessionId> event id the server dedupes on.
// The lead POST is what makes the server send its half of the pair; it saves no row until a name or phone is typed.
export const trackInitiateCheckout = (lines: TrackLine[], total: number) => {
  noteAction('checkout')
  if (!firstTime('ic')) return
  const customData = cartCustomData(lines, total)
  pixelTrack('InitiateCheckout', {
    value: total,
    currency: 'BDT',
    content_ids: lines.map((l) => l.id),
    content_type: 'product',
    num_items: lines.reduce((s, l) => s + l.qty, 0),
  }, `ic_${getCheckoutSessionId()}`)
  const { fbp, fbc, externalId } = getFbIdentifiers()
  saveCheckoutLead({
    fullName: '',
    phone: '',
    email: '',
    address: '',
    district: '',
    thana: '',
    cartTotal: total,
    items: lines.map((l) => ({ slug: l.slug || l.id, name: l.name, quantity: l.qty, unitPrice: l.price })),
    initiateCheckout: true,
    customData,
    fbp,
    fbc,
    externalId,
  })
  trackProductEvents(lines.map((l) => ({ eventType: 'checkout', productKey: l.slug || l.id, productName: l.name, quantity: l.qty, value: l.price * l.qty })))
}

// Sends Purchase (or Lead for lead-first orders) once per order number plus the product funnel lines
export const trackOrderPlaced = (orderNumber: string, lines: TrackLine[], total: number, asLead: boolean, customer?: { name?: string; phone?: string; email?: string; district?: string }) => {
  if (!orderNumber || !firstTime(`order:${orderNumber}`)) return
  if (customer) setPixelUserData({ phone: customer.phone, email: customer.email, fullName: customer.name, district: customer.district })
  pixelTrack(asLead ? 'Lead' : 'Purchase', {
    content_ids: lines.map((l) => l.id),
    contents: lines.map((l) => ({ id: l.id, quantity: l.qty, item_price: l.price })),
    content_type: 'product',
    num_items: lines.reduce((s, l) => s + l.qty, 0),
    value: total,
    currency: 'BDT',
  }, orderNumber)
  trackProductEvents(lines.map((l) => ({ eventType: 'purchase', productKey: l.slug || l.id, productName: l.name, quantity: l.qty, value: l.price * l.qty })))
}

// Records ClickedPurchase on the checkout lead and ensures InitiateCheckout fired before confirmation if user typed faster than debounce
export const trackClickedPurchase = (lines: TrackLine[], total: number, customer?: { name?: string; phone?: string; email?: string; address?: string; district?: string; thana?: string }) => {
  noteAction('checkout')
  if (!firstTime('cp')) return
  const { fbp, fbc, externalId } = getFbIdentifiers()
  const customData = cartCustomData(lines, total)
  const fireIc = lines.length > 0 && firstTime('ic')
  if (fireIc) {
    if (customer) setPixelUserData({ phone: customer.phone, email: customer.email, fullName: customer.name, district: customer.district })
    pixelTrack('InitiateCheckout', {
      value: total,
      currency: 'BDT',
      content_ids: lines.map((l) => l.id),
      content_type: 'product',
      num_items: lines.reduce((s, l) => s + l.qty, 0),
    }, `ic_${getCheckoutSessionId()}`)
  }
  saveCheckoutLead({
    fullName: customer?.name || '',
    phone: customer?.phone || '',
    email: customer?.email || '',
    address: customer?.address || '',
    district: customer?.district || '',
    thana: customer?.thana || '',
    cartTotal: total,
    items: lines.map((l) => ({ slug: l.slug || l.id, name: l.name, quantity: l.qty, unitPrice: l.price })),
    clickedPurchase: true,
    ...(fireIc ? { initiateCheckout: true } : {}),
    customData,
    fbp,
    fbc,
    externalId,
  })
}
