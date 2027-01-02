import { useMemo } from 'react'
import { ProductCarousel } from '@/components/home/ProductCarousel'
import { useProducts } from '@/hooks/useProducts'
import type { Product } from '@/data/products'
import { L } from '@/lib/i18n'

const COUNT = 8

/** How much is off this product, as a share of its regular price. 0 when it is not discounted. */
const discountShare = (p: Product) => {
  const regular = Number(p.regularPrice || 0)
  if (!(regular > p.price)) return 0
  return (regular - p.price) / regular
}

/**
 * The deepest-discounted products, shown first on the home page under the "best selling" heading.
 * Ranked by discount share rather than order counts, so the biggest savings always lead.
 */
export function BestSellingProducts() {
  const { products } = useProducts()

  const picks = useMemo(
    () =>
      products
        .filter((p) => p.inStock !== false && discountShare(p) > 0)
        .sort((a, b) => discountShare(b) - discountShare(a))
        .slice(0, COUNT),
    [products],
  )

  if (picks.length === 0) return null

  return (
    <ProductCarousel
      id="best-selling"
      title={L('Best selling products', 'বেস্ট সেলিং প্রোডাক্ট')}
      subtitle={L('Our biggest savings right now', 'এখন সবচেয়ে বেশি ছাড়')}
      products={picks}
    />
  )
}
