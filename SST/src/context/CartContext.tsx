import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { SHIP_FEE, type Product } from '@/data/products'
import { groupOfferTotals, hasFreeDelivery } from '@/lib/checkout'
import { siteWideOfferTotals, usePromoData } from '@/lib/promoOffers'
import type { GroupOfferProduct, GroupOfferRule } from '@/lib/api/groupOffers'
import { newEventId, trackAddToCart } from '@/lib/api/events'
import { productKeyOf, trackProductEvents } from '@/lib/api/productEvents'
import { pixelTrack } from '@/lib/pixel'
import { L } from '@/lib/i18n'

interface CartLine {
  product: Product
  qty: number
}

type CartState = Record<number, CartLine>

interface CartContextValue {
  cart: CartState
  count: number
  subtotal: number
  shipping: number
  total: number
  freeShipNote: string
  /** Discount from Group Offers in the cart */
  groupDiscount: number
  /** Discount from active site-wide Direct Offers */
  siteWideDiscount: number
  siteWideOfferName: string
  add: (product: Product, qty?: number) => void
  /** Replaces this Group Offer's lines in the cart with the picked pieces */
  addGroup: (rule: GroupOfferRule, picks: { product: GroupOfferProduct; qty: number }[]) => void
  inc: (id: number) => void
  dec: (id: number) => void
  remove: (id: number) => void
  clear: () => void
}

const CartContext = createContext<CartContextValue | null>(null)

// Cart survives refresh / closing the tab; dropped after a week so old prices don't linger
const CART_KEY = 'sk_cart_v1'
const CART_TTL_MS = 7 * 24 * 60 * 60 * 1000

function loadCart(): CartState {
  try {
    const raw = localStorage.getItem(CART_KEY)
    if (!raw) return {}
    const saved = JSON.parse(raw) as { at?: number; cart?: CartState }
    if (!saved?.cart || !saved.at || Date.now() - saved.at > CART_TTL_MS) {
      localStorage.removeItem(CART_KEY)
      return {}
    }
    const valid: CartState = {}
    for (const [id, line] of Object.entries(saved.cart)) {
      if (line?.product && Number(line.qty) > 0) valid[Number(id)] = line
    }
    return valid
  } catch {
    return {}
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartState>(loadCart)
  const { siteWideOffers } = usePromoData()

  useEffect(() => {
    try {
      if (Object.keys(cart).length === 0) localStorage.removeItem(CART_KEY)
      else localStorage.setItem(CART_KEY, JSON.stringify({ at: Date.now(), cart }))
    } catch {
      /* storage blocked (private mode) — cart still works in memory */
    }
  }, [cart])

  // Keep tabs in sync: adding in one tab shows up in the other
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === CART_KEY) setCart(loadCart())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = (product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev[product.id]
      return { ...prev, [product.id]: { product, qty: (existing?.qty ?? 0) + qty } }
    })
    toast.success(L('Added to cart', 'কার্টে যোগ করা হয়েছে'))
    const contentId = product.did ?? product.slug ?? String(product.id)
    const eventId = newEventId('atc')
    trackAddToCart({ productDid: contentId, productName: product.apiName ?? product.name, price: product.price, qty, eventId })
    trackProductEvents([{ eventType: 'add_to_cart', productKey: productKeyOf(product), productName: product.apiName ?? product.name, quantity: qty, value: product.price * qty }])
    pixelTrack('AddToCart', {
      content_ids: [contentId],
      content_name: product.apiName ?? product.name,
      content_type: 'product',
      value: product.price * qty,
      currency: 'BDT',
    }, eventId)
  }
  const addGroup = (rule: GroupOfferRule, picks: { product: GroupOfferProduct; qty: number }[]) => {
    setCart((prev) => {
      const next: CartState = {}
      for (const [id, line] of Object.entries(prev)) if (line.product.groupOffer?.id !== rule.id) next[Number(id)] = line
      for (const { product: p, qty } of picks) {
        if (qty <= 0) continue
        // Group lines get their own cart id so the same product can also be bought outside the group
        let hash = 0
        for (const ch of `${rule.id}:${p.id}`) hash = (hash * 31 + ch.charCodeAt(0)) | 0
        const id = -(Math.abs(hash) + 1)
        next[id] = {
          qty,
          product: {
            id,
            cat: 'wellness',
            name: p.name,
            desc: rule.name,
            price: p.unitPrice,
            art: 'box',
            slug: p.slug,
            apiName: p.name,
            apiId: p.id,
            itemType: 'product',
            did: p.did,
            image: p.image || undefined,
            inStock: p.inStock,
            groupOffer: rule,
          },
        }
      }
      return next
    })
    toast.success(`${rule.name} added to cart`)
    // Dashboard analytics: one add-to-cart per combo, however many products were picked
    const picked = picks.filter((x) => x.qty > 0)
    const totalValue = picked.reduce((s, x) => s + x.product.unitPrice * x.qty, 0)
    const contentIds = picks.filter((x) => x.qty > 0).map((x) => x.product.did)
    trackProductEvents([{
      eventType: 'add_to_cart',
      productKey: `combo:${rule.slug}`,
      productName: rule.name,
      quantity: 1,
      value: totalValue,
    }])
    const eventId = newEventId('atc')
    if (contentIds[0]) {
      trackAddToCart({ productDid: contentIds[0], productName: rule.name, price: totalValue, qty: 1, eventId })
    }
    pixelTrack('AddToCart', {
      content_ids: contentIds,
      content_name: rule.name,
      content_type: 'product',
      value: totalValue,
      currency: 'BDT',
    }, eventId)
  }
  const clear = () => setCart({})
  const inc = (id: number) =>
    setCart((prev) => {
      const existing = prev[id]
      if (!existing) return prev
      return { ...prev, [id]: { ...existing, qty: existing.qty + 1 } }
    })
  const dec = (id: number) =>
    setCart((prev) => {
      const existing = prev[id]
      if (!existing) return prev
      const qty = existing.qty - 1
      const next = { ...prev }
      // Group Offer pieces never drop below the offer's minimum: going under it removes the product
      if (qty <= 0 || (existing.product.groupOffer && qty < existing.product.groupOffer.minPerProduct)) delete next[id]
      else next[id] = { ...existing, qty }
      return next
    })
  const remove = (id: number) =>
    setCart((prev) => {
      const next = { ...prev }
      delete next[id]
      return next
    })

  const { count, subtotal, shipping, total, freeShipNote, groupDiscount, siteWideDiscount, siteWideOfferName } = useMemo(() => {
    const lines = Object.values(cart)
    const count = lines.reduce((s, line) => s + line.qty, 0)
    const subtotal = lines.reduce((s, line) => s + line.qty * line.product.price, 0)
    const siteWide = siteWideOfferTotals(siteWideOffers, lines)
    const freeDelivery = hasFreeDelivery(lines) || siteWide.freeDelivery
    const shipping = subtotal === 0 || freeDelivery ? 0 : SHIP_FEE
    const freeShipNote =
      subtotal > 0 && freeDelivery ? L('Delivery is free on your order.', 'আপনার অর্ডারে ডেলিভারি ফ্রি।') : ''
    const groupDiscount = groupOfferTotals(lines).discount
    const siteWideDiscount = Math.min(Math.max(0, subtotal - groupDiscount), siteWide.discount)
    const total = Math.max(0, subtotal + shipping - groupDiscount - siteWideDiscount)
    return { count, subtotal, shipping, total, freeShipNote, groupDiscount, siteWideDiscount, siteWideOfferName: siteWide.offerName }
  }, [cart, siteWideOffers])

  const value: CartContextValue = {
    cart,
    count,
    subtotal,
    shipping,
    total,
    freeShipNote,
    groupDiscount,
    siteWideDiscount,
    siteWideOfferName,
    add,
    addGroup,
    inc,
    dec,
    remove,
    clear,
  }

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used within a CartProvider')
  return ctx
}
