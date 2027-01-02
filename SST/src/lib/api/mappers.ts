import type { Product, ProductCategory } from '@/data/products'
import type { ProductArt } from '@/components/icons/ArtIcons'
import { resolveMediaUrl } from '@/lib/api/client'
import { L } from '@/lib/i18n'

/**
 * The real shape of a StoreWeb API product isn't pinned down yet, so this is
 * a loose, best-effort shape covering the field names such APIs commonly use.
 * Tighten this once a real `/products` response has been seen.
 */
export interface ApiProduct {
  _id?: string
  did?: string
  slug?: string
  id?: string | number
  name?: string
  title?: string
  description?: string
  shortDescription?: string
  price?: number
  salePrice?: number
  regularPrice?: number
  category?: string | { name?: string; slug?: string }
  categoryName?: string
  isNew?: boolean
  isBestSeller?: boolean
  badge?: string
  featuredImage?: string
  thumbnailUrl?: string
  imageUrl?: string
  gallery?: string[]
  categories?: { name?: string; slug?: string }[]
  offerPrice?: number | null
  itemType?: string
  longDescription?: string
  name_bn?: string
  description_bn?: string
  stockStatus?: string
  freeDelivery?: boolean
  directOffer?: { name: string; discountPercent: number; freeDelivery: boolean } | null
  bn?: { name?: string; description?: string }
  [key: string]: unknown
}

// Drawn art and its colours per category slug. A category with no entry gets the neutral default,
// so a new dashboard category needs no code change to show up correctly.
const DEFAULT_ART: { art: ProductArt; c1: string; c2: string } = { art: 'box', c1: '#F4919F', c2: '#C9475F' }
const ART_BY_CATEGORY: Record<string, { art: ProductArt; c1: string; c2: string }> = {
  wellness: { art: 'box', c1: '#F4919F', c2: '#C9475F' },
  'personal-care': { art: 'bottle', c1: '#F5E6D3', c2: '#948B86' },
  skincare: { art: 'bottle', c1: '#F5E6D3', c2: '#948B86' },
  perfume: { art: 'bottle', c1: '#F5E6D3', c2: '#948B86' },
  combo: { art: 'combo', c1: '#F4919F', c2: '#C9475F' },
}

/** The product's primary category, exactly as the dashboard defines it: no guessing, no bucketing. */
function primaryCategoryOf(raw: ApiProduct): { slug: ProductCategory; name: string } {
  const first = Array.isArray(raw.categories) ? raw.categories.find((c) => c?.slug || c?.name) : undefined
  const fromCategory =
    typeof raw.category === 'object' && raw.category ? raw.category : undefined
  const picked = first ?? fromCategory
  if (picked) return { slug: picked.slug ?? '', name: picked.name ?? picked.slug ?? '' }
  // Legacy shapes: `category` as a bare string, or a separate categoryName
  const plain = typeof raw.category === 'string' ? raw.category : raw.categoryName || ''
  return { slug: plain.toLowerCase().replace(/\s+/g, '-'), name: plain }
}

function toNumericId(raw: ApiProduct): number {
  const candidate = raw.id ?? raw._id ?? raw.did ?? raw.slug
  if (typeof candidate === 'number') return candidate
  if (typeof candidate === 'string') {
    // Deterministic numeric hash so the same product always gets the same id.
    let hash = 0
    for (let i = 0; i < candidate.length; i++) hash = (hash * 31 + candidate.charCodeAt(i)) | 0
    return Math.abs(hash)
  }
  return Math.floor(Math.random() * 1_000_000)
}

function categorySlugsOf(raw: ApiProduct): string[] {
  const list = [...(Array.isArray(raw.categories) ? raw.categories : []), ...(typeof raw.category === 'object' && raw.category ? [raw.category] : [])]
  return [...new Set(list.map((c) => c.slug).filter((s): s is string => !!s))]
}

const HTML_TAG_RX = /<\/?[a-z][\s\S]*?>/i

// The dashboard's rich-text editor saves the short description as HTML; cards, dialogs and search need plain text
function htmlToText(html: string): string {
  if (!HTML_TAG_RX.test(html)) return html
  return html
    .replace(/<(br|\/p|\/li|\/div)\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}

/** Maps a loosely-typed API product into the shape the UI (ProductCard, cart, filters) expects. */
export function mapApiProduct(raw: ApiProduct): Product {
  const category = primaryCategoryOf(raw)
  const cat = category.slug
  const visual = ART_BY_CATEGORY[cat] ?? DEFAULT_ART
  // Same rule as the backend: a sale exists when offerPrice is positive and below price. `price` comes first
  // because some products carry a stale imported `regularPrice` that hid the real offer.
  const listPrice = Number(raw.price || raw.salePrice || raw.regularPrice || 0)
  const offer = Number(raw.offerPrice) > 0 && Number(raw.offerPrice) < listPrice ? Number(raw.offerPrice) : 0
  const actualPrice = offer || listPrice
  const highestRegular = Math.max(Number(raw.regularPrice || 0), listPrice)

  const rawDesc = raw.description || raw.shortDescription || ''

  return {
    id: toNumericId(raw),
    cat,
    catName: category.name || undefined,
    name: raw.name || raw.title || L('Product', 'প্রোডাক্ট'),
    desc: htmlToText(rawDesc),
    descHtml: HTML_TAG_RX.test(rawDesc) ? rawDesc : undefined,
    // Same precedence as SurokkhaShop: active offer price, else list price
    price: actualPrice,
    slug: raw.slug,
    categorySlugs: categorySlugsOf(raw),
    apiName: raw.name ?? raw.title,
    apiId: raw._id ?? raw.id?.toString(),
    itemType: raw.itemType === 'item' ? 'item' : 'product',
    did: raw.did,
    gallery: (raw.gallery ?? []).map((g) => resolveMediaUrl(g)!).filter(Boolean),
    longDescription: raw.longDescription,
    // Show strike-through price whenever regularPrice or list price exceeds the actual selling price
    regularPrice: highestRegular > actualPrice ? highestRegular : undefined,
    inStock:
      raw.isOutOfStock !== true &&
      !['outofstock', 'out_of_stock'].includes(String(raw.stockStatus ?? 'instock').toLowerCase()),
    freeDelivery: raw.freeDelivery === true || undefined,
    directOffer: raw.directOffer || undefined,
    art: visual.art,
    c1: visual.c1,
    c2: visual.c2,
    badge: raw.badge ?? (raw.isNew ? L('New', 'নতুন') : raw.isBestSeller ? L('Best Seller', 'বেস্ট সেলার') : undefined),
    image: resolveMediaUrl(raw.thumbnailUrl || raw.featuredImage || raw.imageUrl || raw.gallery?.[0]),
    largeImage: resolveMediaUrl(raw.featuredImage || raw.imageUrl || raw.gallery?.[0] || raw.thumbnailUrl),
  }
}

/** Unwraps the various list-response shapes an endpoint might return (data[] / items[] / raw array). */
export function unwrapList<T>(res: unknown): T[] {
  if (Array.isArray(res)) return res as T[]
  if (res && typeof res === 'object') {
    const obj = res as { data?: T[]; items?: T[] }
    if (Array.isArray(obj.data)) return obj.data
    if (Array.isArray(obj.items)) return obj.items
  }
  return []
}
