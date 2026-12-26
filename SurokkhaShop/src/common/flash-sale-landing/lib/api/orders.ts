import { API_ORIGIN, api } from '@flashSale/lib/api/client'

export interface OrderItemInput {
  productId?: string
  itemId?: string
  productDid?: string
  itemType: 'product' | 'item'
  name: string
  image?: string
  quantity: number
  unitPrice: number
  size?: string
  sku?: string
}

export interface OrderAddress {
  fullName: string
  phone: string
  email?: string
  address: string
  city: string
  thana: string
  district: string
  state: string
  division: string
  zip: string
}

/** Payload accepted by POST /store/v1/orders/new-order (see backend OrdersController.createOrder). */
export interface NewOrderPayload {
  billingInfo: OrderAddress
  shippingInfo: OrderAddress | null
  shipToDifferentAddress: boolean
  orderPrefix: 'SH' | 'ST'
  /** Marks the order as a lead in the Dashboard Leads tab */
  isLead?: boolean
  /** Server saves the order as a lead first; Purchase follows when staff confirm it */
  setNewOrderAsLead?: boolean
  siteKey?: string
  clientDomain?: string
  clientSignals?: Record<string, unknown>
  orderNotes: string
  paymentMethod: 'Cash on Delivery'
  giftWrap: boolean
  subtotal: number
  shippingFee: number
  shippingTotalAmount: number
  tax: number
  discountTotalAmount: number
  couponCode: string | null
  total: number
  items: OrderItemInput[]
  paymentDetails: null
  timestamp: string
  /** Dashboard Promo preset used on this order (checked by the server against the logged-in customer) */
  promo?: 'new-user-free-delivery'
  /** Ties the order to the checkout lead saved while the customer was typing. */
  checkoutSessionId?: string
  /** Meta cookies so the server-side CAPI event matches this browser. */
  fbp?: string
  fbc?: string
  /** Visitor id (_sk_ext_id) the pixel uses as external_id */
  externalId?: string
}

export interface Order {
  orderNumber: string
  [key: string]: unknown
}

export interface CreateOrderResponse {
  status: 'success'
  data: Order
}

/** POST /store/v1/orders/new-order */
export function createOrder(payload: NewOrderPayload, token?: string | null) {
  if (typeof window !== 'undefined') {
    const isLocalHost = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(window.location.hostname) || window.location.hostname.endsWith('.local')
    const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(API_ORIGIN)
    if (isLocalHost && !isLocalApi) {
      return Promise.reject(new Error('Local order submission to production API is blocked.'))
    }
  }
  return api.post<CreateOrderResponse>('/orders/new-order', payload, token ? { token } : undefined)
}

/** GET /store/v1/orders/check-phone — flags numbers / emails on the fake-order or spam list. */
export function checkPhone(phone: string, email = '') {
  return api.get<{ isFake?: boolean; isSpam?: boolean; message?: string }>(
    '/orders/check-phone',
    email ? { phone, email } : { phone },
  )
}

/** GET /store/v1/orders/:orderId */
export function getOrder<T = Order>(orderId: string) {
  return api.get<T>(`/orders/${encodeURIComponent(orderId)}`)
}

/** GET /store/v1/orders/:orderId/invoice */
export function getOrderInvoice<T = unknown>(orderId: string) {
  return api.get<T>(`/orders/${encodeURIComponent(orderId)}/invoice`)
}
