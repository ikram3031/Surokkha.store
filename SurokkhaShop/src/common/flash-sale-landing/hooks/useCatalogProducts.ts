import { useEffect, useState } from 'react'
import { api, resolveMediaUrl } from '@flashSale/lib/api/client'
import type { OfferProduct } from '@flashSale/data/offerProducts'
import picks from '@flashSale/data/offer-picks.json'
import { L } from '@flashSale/lib/i18n'

interface ApiProduct {
  id?: string
  _id?: string
  did: string
  name?: string
  price?: number | null
  offerPrice?: number | null
  regularPrice?: number | null
  stockStatus?: string
  description?: string
  tagline?: string | null
  benefits?: { title?: string }[]
  thumbnailUrl?: string | null
  featuredImage?: string | null
  gallery?: string[]
  slug?: string
  variants?: { size?: string; price?: number | null; offerPrice?: number | null; sku?: string; imageUrl?: string; stockStatus?: string }[] | null
}

type DisplayOverride = { displayName?: string; pieces?: number }

const OVERRIDES = (picks.displayOverrides ?? {}) as Record<string, DisplayOverride>

// Checks whether a product stock status string represents an in-stock item
const inStock = (s?: string) => String(s ?? '').toLowerCase().replace(/[\s_-]/g, '') !== 'outofstock'

// Strips HTML tags into clean plain text
const plain = (html?: string | null) =>
  (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

// Extracts piece count from override config or product title
const extractPieces = (did: string, name: string): number | undefined => {
  if (OVERRIDES[did]?.pieces) return OVERRIDES[did].pieces
  const match = name.match(/(\d+)\s*pcs/i)
  return match ? Number(match[1]) : undefined
}

// Maps an API product document into an OfferProduct while keeping canonical name for Meta tracking
const toOfferProduct = (p: ApiProduct, readyCombo = false): OfferProduct => {
  const variants = (p.variants ?? [])
    .filter((v) => v.size && v.price != null)
    .map((v, i) => {
      const vReg = Number(v.price)
      const vOffer = v.offerPrice != null && Number(v.offerPrice) > 0 && Number(v.offerPrice) < vReg ? Number(v.offerPrice) : null
      return { id: String(i), label: v.size!, price: vOffer ?? vReg, sku: v.sku || `${p.did}-${i}`, inStock: inStock(v.stockStatus) }
    })
  const images = [p.thumbnailUrl, p.featuredImage, ...(p.gallery ?? []), ...(p.variants ?? []).map((v) => v.imageUrl)]
    .map((src) => resolveMediaUrl(src ?? undefined))
    .filter((src, i, all): src is string => !!src && all.indexOf(src) === i)
  const benefits = p.benefits ?? []
  const canonicalName = p.name ?? p.did
  const override = OVERRIDES[p.did]
  const basePrice = Number(p.price ?? p.regularPrice ?? 0)
  const liveOffer = p.offerPrice != null && Number(p.offerPrice) > 0 && Number(p.offerPrice) < basePrice ? Number(p.offerPrice) : null
  const effectivePrice = variants.length ? Math.min(...variants.map((v) => v.price)) : (liveOffer ?? basePrice)
  const regularPrice = liveOffer != null ? basePrice : undefined
  return {
    id: p.did,
    apiId: p.id ?? p._id ?? '',
    did: p.did,
    slug: p.slug,
    entity: 'product',
    sku: p.did,
    name: canonicalName,
    displayName: override?.displayName,
    pieces: extractPieces(p.did, canonicalName),
    desc: p.tagline || plain(p.description).slice(0, 90),
    details: benefits.map((b) => b.title ?? '').filter(Boolean).slice(0, 4),
    price: effectivePrice,
    regularPrice,
    inStock: variants.length ? variants.some((v) => v.inStock) : inStock(p.stockStatus),
    art: 'box',
    c1: '#F4919F',
    c2: '#C9475F',
    images,
    variants: variants.length > 1 ? variants : undefined,
    variantLabel: variants.length > 1 ? L('Option', 'à¦…à¦ªà¦¶à¦¨') : undefined,
    readyCombo,
  }
}

// Calculates the rounded discount percentage of an offer product
const discountPctOf = (p: OfferProduct) =>
  p.regularPrice && p.regularPrice > p.price ? Math.round(((p.regularPrice - p.price) / p.regularPrice) * 100) : 0

// Clusters descending discount percentages within 2 points into distinct pricing tiers
const clusterDiscounts = (pcts: number[]) => {
  const unique = Array.from(new Set(pcts)).sort((a, b) => b - a)
  const clusters: number[][] = []
  for (const pct of unique) {
    const last = clusters[clusters.length - 1]
    if (last && last[0] - pct <= 2) last.push(pct)
    else clusters.push([pct])
  }
  return clusters
}

// Sorts offer products by discount descending, then piece count and price descending
const sortOfferProducts = (list: OfferProduct[]) =>
  [...list].sort((a, b) => discountPctOf(b) - discountPctOf(a) || (b.pieces ?? 0) - (a.pieces ?? 0) || b.price - a.price)

// Fetches all live in-stock discounted products and dynamically groups them into 3 discount tiers
export const useOfferCatalog = () => {
  const [bestDealProducts, setBestDealProducts] = useState<OfferProduct[]>([])
  const [comboProducts, setComboProducts] = useState<OfferProduct[]>([])
  const [singleProducts, setSingleProducts] = useState<OfferProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get<{ data?: ApiProduct[] }>('/products', { limit: 200 }, { signal: controller.signal })
      .then((res) => res?.data ?? [])
      .catch(() => [] as ApiProduct[])
      .then((raw) => {
        if (controller.signal.aborted) return
        const allInStock = raw
          .map((p) => toOfferProduct(p, true))
          .filter((p) => p.inStock)

        const clusters = clusterDiscounts(allInStock.map(discountPctOf).filter((d) => d > 0))
        const topMin = clusters[0] ? Math.min(...clusters[0]) : Infinity
        const midMin = clusters[1] ? Math.min(...clusters[1]) : -Infinity

        const topDeals = allInStock.filter((p) => discountPctOf(p) >= topMin)
        const midCombos = clusters[1]
          ? allInStock.filter((p) => {
              const d = discountPctOf(p)
              return d >= midMin && d < topMin
            })
          : []
        const lowerSavers = clusters[1]
          ? allInStock.filter((p) => discountPctOf(p) < midMin)
          : allInStock.filter((p) => discountPctOf(p) < topMin)

        setBestDealProducts(sortOfferProducts(topDeals))
        setComboProducts(sortOfferProducts(midCombos))
        setSingleProducts(sortOfferProducts(lowerSavers))
        setLoading(false)
      })
    return () => controller.abort()
  }, [])

  const bestDealPct = bestDealProducts.length ? Math.max(...bestDealProducts.map(discountPctOf)) : 32
  const comboPct = comboProducts.length ? Math.max(...comboProducts.map(discountPctOf)) : 26
  const singlePct = singleProducts.length ? Math.max(...singleProducts.map(discountPctOf)) : 22

  return {
    bestDealProducts,
    comboProducts,
    singleProducts,
    bestDealPct,
    comboPct,
    singlePct,
    mixComboProducts: bestDealProducts,
    focusedProducts: [] as OfferProduct[],
    loading,
  }
}
