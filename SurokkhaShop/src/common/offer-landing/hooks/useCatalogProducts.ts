import { useEffect, useState } from 'react'
import { api, resolveMediaUrl } from '@offer/lib/api/client'
import type { OfferProduct } from '@offer/data/offerProducts'
import picks from '@offer/data/offer-picks.json'
import { L } from '@offer/lib/i18n'

interface ApiProduct {
  id?: string
  _id?: string
  did: string
  name?: string
  price?: number | null
  stockStatus?: string
  description?: string
  tagline?: string | null
  benefits?: { title?: string }[]
  thumbnailUrl?: string | null
  featuredImage?: string | null
  gallery?: string[]
  slug?: string
  variants?: { size?: string; price?: number | null; sku?: string; imageUrl?: string; stockStatus?: string }[] | null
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
    .map((v, i) => ({ id: String(i), label: v.size!, price: Number(v.price), sku: v.sku || `${p.did}-${i}`, inStock: inStock(v.stockStatus) }))
  const images = [p.thumbnailUrl, p.featuredImage, ...(p.gallery ?? []), ...(p.variants ?? []).map((v) => v.imageUrl)]
    .map((src) => resolveMediaUrl(src ?? undefined))
    .filter((src, i, all): src is string => !!src && all.indexOf(src) === i)
  const benefits = p.benefits ?? []
  const canonicalName = p.name ?? p.did
  const override = OVERRIDES[p.did]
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
    price: variants.length ? Math.min(...variants.map((v) => v.price)) : Number(p.price ?? 0),
    inStock: variants.length ? variants.some((v) => v.inStock) : inStock(p.stockStatus),
    art: 'box',
    c1: '#F4919F',
    c2: '#C9475F',
    images,
    variants: variants.length > 1 ? variants : undefined,
    variantLabel: variants.length > 1 ? L('Option', 'অপশন') : undefined,
    readyCombo,
  }
}

// Loads all curated /offer products in a single API call and groups them into singles, focused 50% combos, and selective combos
export const useOfferCatalog = () => {
  const [singleProducts, setSingleProducts] = useState<OfferProduct[]>([])
  const [focusedProducts, setFocusedProducts] = useState<OfferProduct[]>([])
  const [comboProducts, setComboProducts] = useState<OfferProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    api
      .get<{ data?: ApiProduct[] }>('/products', { limit: 100 }, { signal: controller.signal })
      .then((res) => res?.data ?? [])
      .catch(() => [] as ApiProduct[])
      .then((raw) => {
        if (controller.signal.aborted) return
        const byDid = new Map<string, ApiProduct>()
        for (const p of raw) {
          if (p.did) byDid.set(p.did, p)
        }
        const pickList = (dids: string[], readyCombo: boolean) =>
          dids
            .map((did) => byDid.get(did))
            .filter((p): p is ApiProduct => !!p)
            .map((p) => toOfferProduct(p, readyCombo))
            .filter((p) => p.inStock)

        setSingleProducts(pickList(picks.singles, false))
        setFocusedProducts(pickList(picks.focused, true))
        setComboProducts(pickList(picks.combos, true))
        setLoading(false)
      })
    return () => controller.abort()
  }, [])

  return { singleProducts, focusedProducts, comboProducts, loading }
}
