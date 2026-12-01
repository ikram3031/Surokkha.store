import { useEffect, useState } from 'react'
import { api } from '@/lib/api/client'

export interface HeaderPromo {
  text: string
  link?: string
}

export interface SiteWideOffer {
  id: string
  name: string
  discountPercent: number
  freeDelivery: boolean
  minOrderAmount: number
  excludedProducts: string[]
}

export interface PromoData {
  headerPromos: HeaderPromo[]
  siteWideOffers: SiteWideOffer[]
}

const EMPTY_PROMO: PromoData = { headerPromos: [], siteWideOffers: [] }

let cachedPromo: PromoData = EMPTY_PROMO
let promoRequest: Promise<PromoData> | null = null

// Fetches and caches public promo data (header promos + site-wide direct offers)
export const loadPromoData = (): Promise<PromoData> => {
  promoRequest ??= api
    .get<{ data?: Partial<PromoData> }>('/promo')
    .then((res) => {
      cachedPromo = {
        headerPromos: Array.isArray(res?.data?.headerPromos) ? res.data.headerPromos.filter((p) => p?.text?.trim()) : [],
        siteWideOffers: Array.isArray(res?.data?.siteWideOffers) ? res.data.siteWideOffers : [],
      }
      return cachedPromo
    })
    .catch(() => cachedPromo)
  return promoRequest
}

// React hook returning the latest public promo data
export const usePromoData = (): PromoData => {
  const [data, setData] = useState<PromoData>(cachedPromo)
  useEffect(() => {
    let active = true
    loadPromoData().then((next) => {
      if (active) setData(next)
    })
    return () => {
      active = false
    }
  }, [])
  return data
}

type OfferLine = {
  product: { id?: number | string; apiId?: string; did?: string; price: number; directOffer?: unknown; groupOffer?: unknown }
  qty: number
}

// Checks whether a cart product is excluded from a site-wide direct offer
const isExcluded = (product: OfferLine['product'], excluded: Set<string>) => {
  if (excluded.size === 0) return false
  return [product.apiId, product.did, product.id != null ? String(product.id) : '']
    .filter(Boolean)
    .some((key) => excluded.has(String(key)))
}

// Evaluates active site-wide direct offers against cart lines
export const siteWideOfferTotals = (offers: SiteWideOffer[], lines: OfferLine[]) => {
  let bestDiscount = 0
  let bestOfferName = ''
  let freeDelivery = false

  for (const offer of offers) {
    const excluded = new Set((offer.excludedProducts || []).map(String))
    const eligibleSubtotal = lines.reduce((sum, { product, qty }) => {
      if (!(qty > 0) || isExcluded(product, excluded)) return sum
      return sum + Number(product.price || 0) * qty
    }, 0)

    if (!(eligibleSubtotal > 0) || eligibleSubtotal < Number(offer.minOrderAmount || 0)) continue

    if (offer.freeDelivery) freeDelivery = true
    if (offer.discountPercent > 0) {
      const discountableSubtotal = lines.reduce((sum, { product, qty }) => {
        if (!(qty > 0) || isExcluded(product, excluded) || product.directOffer || product.groupOffer) return sum
        return sum + Number(product.price || 0) * qty
      }, 0)
      const amount = Math.round((discountableSubtotal * offer.discountPercent) / 100)
      if (amount > bestDiscount) {
        bestDiscount = amount
        bestOfferName = offer.name
      }
    }
  }

  return { discount: bestDiscount, offerName: bestOfferName, freeDelivery }
}
