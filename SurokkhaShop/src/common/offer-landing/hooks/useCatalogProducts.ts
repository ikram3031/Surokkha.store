import { useEffect, useState } from 'react'
import { api, resolveMediaUrl } from '@offer/lib/api/client'
import type { OfferProduct } from '@offer/data/offerProducts'
import { L } from '@offer/lib/i18n'

interface ApiCategory {
  slug?: string
  name?: string
}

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
  category?: ApiCategory | null
  categories?: ApiCategory[] | null
  benefits?: { title?: string }[]
  thumbnailUrl?: string | null
  featuredImage?: string | null
  gallery?: string[]
  slug?: string
  variants?: { size?: string; price?: number | null; offerPrice?: number | null; sku?: string; imageUrl?: string; stockStatus?: string }[] | null
}

const PAGE_LIMIT = 20

// Checks whether a product stock status string represents an in-stock item
const inStock = (s?: string) => String(s ?? '').toLowerCase().replace(/[\s_-]/g, '') !== 'outofstock'

// Strips HTML tags into clean plain text
const plain = (html?: string | null) =>
  (html ?? '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

// Extracts piece count from product title
const extractPieces = (name: string): number | undefined => {
  const match = name.match(/(\d+)\s*pcs/i)
  return match ? Number(match[1]) : undefined
}

// Checks whether a product belongs to a category matching the given slug
const hasCategorySlug = (p: ApiProduct, targetSlug: string): boolean => {
  const list = [p.category, ...(p.categories ?? [])].filter(Boolean) as ApiCategory[]
  return list.some(
    (c) => String(c.slug ?? '').toLowerCase() === targetSlug || String(c.name ?? '').toLowerCase() === targetSlug,
  )
}

// Excludes Perfume, Contraceptives, and the 30 pcs 6 variations combo from the /offer landing page
const isExcludedFromOfferLanding = (p: ApiProduct): boolean => {
  if (
    hasCategorySlug(p, 'perfume') ||
    hasCategorySlug(p, 'contraceptive') ||
    hasCategorySlug(p, 'contraceptives')
  ) {
    return true
  }
  const ids = [p.did, p.id, p._id].filter(Boolean).map((v) => String(v))
  if (ids.includes('6f05d71e4bd60d2e') || ids.includes('6b075281a2c614dfac4fc573')) return true
  return /30\s*pcs.*6\s*variation/i.test(String(p.name ?? ''))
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
  const basePrice = Number(p.price ?? p.regularPrice ?? 0)
  const liveOffer = p.offerPrice != null && Number(p.offerPrice) > 0 && Number(p.offerPrice) < basePrice ? Number(p.offerPrice) : null
  const effectivePrice = variants.length ? Math.min(...variants.map((v) => v.price)) : (liveOffer ?? basePrice)
  const regularPrice = liveOffer != null ? basePrice : undefined
  return {
    id: p.did || p.id || p._id || '',
    apiId: p.id ?? p._id ?? '',
    did: p.did,
    slug: p.slug,
    entity: 'product',
    sku: p.did,
    name: canonicalName,
    pieces: extractPieces(canonicalName),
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
    variantLabel: variants.length > 1 ? L('Option', 'অপশন') : undefined,
    readyCombo,
  }
}

// Fetches all products from the API using skip/limit pagination
const fetchAllProducts = async (signal: AbortSignal): Promise<ApiProduct[]> => {
  const all: ApiProduct[] = []
  let skip = 0
  while (!signal.aborted) {
    const res = await api.get<{ data?: ApiProduct[]; total?: number; pagination?: { total?: number } }>(
      '/products',
      { limit: PAGE_LIMIT, skip },
      { signal },
    )
    const batch = res?.data ?? []
    all.push(...batch)
    const total = res?.total ?? res?.pagination?.total
    if (batch.length < PAGE_LIMIT || (typeof total === 'number' && all.length >= total)) break
    skip += PAGE_LIMIT
  }
  return all
}

// Loads all live in-stock products from the database and splits Wellness singles from the remaining catalog
export const useOfferCatalog = () => {
  const [singleProducts, setSingleProducts] = useState<OfferProduct[]>([])
  const [focusedProducts] = useState<OfferProduct[]>([])
  const [comboProducts, setComboProducts] = useState<OfferProduct[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetchAllProducts(controller.signal)
      .catch(() => [] as ApiProduct[])
      .then((raw) => {
        if (controller.signal.aborted) return
        const singles: OfferProduct[] = []
        const rest: OfferProduct[] = []
        for (const p of raw) {
          if (isExcludedFromOfferLanding(p)) continue
          const isWellness = hasCategorySlug(p, 'wellness')
          const mapped = toOfferProduct(p, !isWellness)
          if (!mapped.inStock) continue
          if (isWellness) singles.push(mapped)
          else rest.push(mapped)
        }
        setSingleProducts(singles)
        setComboProducts(rest)
        setLoading(false)
      })
    return () => controller.abort()
  }, [])

  return { singleProducts, focusedProducts, comboProducts, loading }
}
