import { useEffect, useState } from 'react'
import { api } from '@/lib/api/client'

export interface HeaderPromo {
  text: string
  link?: string
}

export interface SiteWideOffer {
  id: string
  systemKey?: string | null
  name: string
  discountPercent: number
  freeDelivery: boolean
  membersOnly?: boolean
  minOrderAmount: number
  excludedProducts: string[]
}

export interface PromoData {
  headerPromos: HeaderPromo[]
  siteWideOffers: SiteWideOffer[]
}

const EMPTY_PROMO: PromoData = { headerPromos: [], siteWideOffers: [] }

/** The parts of a catalog product the site-wide offer maths touches. */
interface CatalogProduct {
  id?: number | string
  apiId?: string
  did?: string
  price: number
  regularPrice?: number
  freeDelivery?: boolean
  directOffer?: unknown
  groupOffer?: unknown
}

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

/**
 * Site-wide direct offers applied to the catalog in the browser, so a dashboard change needs no deploy.
 *
 * A product whose own price already meets an offer's minimum order carries that offer's discount on its card;
 * cheaper products reach the minimum by adding up in the cart, where `siteWideOfferTotals` handles them. Products
 * that already carry a specific direct offer or a group offer are left alone, so discounts never stack.
 */
export const applySiteWideOffers = <T extends CatalogProduct>(products: T[], offers: SiteWideOffer[]): T[] => {
  if (offers.length === 0 || products.length === 0) return products

  return products.map((product) => {
    if (product.directOffer || product.groupOffer) return product

    const best = offers
      .filter((offer) => !offer.membersOnly && offer.discountPercent > 0)
      .filter((offer) => product.price >= Number(offer.minOrderAmount || 0))
      .filter((offer) => !isExcluded(product, new Set((offer.excludedProducts || []).map(String))))
      .reduce<SiteWideOffer | null>((a, b) => (a && a.discountPercent >= b.discountPercent ? a : b), null)

    if (!best) return product

    const price = Math.round(product.price * (1 - best.discountPercent / 100))
    if (!(price > 0) || price >= product.price) return product

    return {
      ...product,
      price,
      // Keep the price it was struck through from, so the card can show the saving
      regularPrice: Math.max(Number(product.regularPrice || 0), product.price),
      freeDelivery: best.freeDelivery || product.freeDelivery,
      directOffer: { name: best.name, discountPercent: best.discountPercent, freeDelivery: best.freeDelivery },
    }
  })
}

type OfferLine = {
  product: { id?: number | string; apiId?: string; did?: string; price: number; directOffer?: unknown; groupOffer?: unknown }
  qty: number
}

// Checks whether a product is excluded from a site-wide direct offer
const isExcluded = (product: { id?: number | string; apiId?: string; did?: string }, excluded: Set<string>) => {
  if (excluded.size === 0) return false
  return [product.apiId, product.did, product.id != null ? String(product.id) : '']
    .filter(Boolean)
    .some((key) => excluded.has(String(key)))
}

// Evaluates active site-wide direct offers against cart lines (including optional member-only extra discount)
export const siteWideOfferTotals = (offers: SiteWideOffer[], lines: OfferLine[], opts?: { isMember?: boolean }) => {
  let bestDiscount = 0
  let bestOfferName = ''
  let memberDiscount = 0
  let memberOfferName = ''
  let freeDelivery = false

  for (const offer of offers) {
    if (offer.membersOnly && !opts?.isMember) continue
    const excluded = new Set((offer.excludedProducts || []).map(String))
    const eligibleSubtotal = lines.reduce((sum, { product, qty }) => {
      if (!(qty > 0) || isExcluded(product, excluded)) return sum
      return sum + Number(product.price || 0) * qty
    }, 0)

    if (!(eligibleSubtotal > 0) || eligibleSubtotal < Number(offer.minOrderAmount || 0)) continue

    if (offer.freeDelivery) freeDelivery = true
    if (offer.discountPercent > 0) {
      if (offer.membersOnly) {
        const amount = Math.round((eligibleSubtotal * offer.discountPercent) / 100)
        if (amount > memberDiscount) {
          memberDiscount = amount
          memberOfferName = offer.name
        }
      } else {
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
  }

  return {
    discount: bestDiscount + memberDiscount,
    memberDiscount,
    memberOfferName,
    offerName: bestOfferName || memberOfferName,
    freeDelivery,
  }
}
