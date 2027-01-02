import { forwardRef, useMemo } from 'react'
import { categoryNameOf } from '@/data/products'
import { useProducts } from '@/hooks/useProducts'
import { FilterBar, type ShopFilter } from '@/components/shop/FilterBar'
import { ProductGrid } from '@/components/shop/ProductGrid'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/SectionHeading'
import { L } from '@/lib/i18n'

interface ShopProps {
  query: string
  filter: ShopFilter
  onFilterChange: (filter: ShopFilter) => void
}

export const Shop = forwardRef<HTMLDivElement, ShopProps>(function Shop(
  { query, filter, onFilterChange },
  ref,
) {
  const { products, loading, error } = useProducts()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    // An API category slug wins over the local wellness/personal-care/combo buckets (the slug "combo" exists in both)
    const bySlug = products.some((p) => p.categorySlugs?.includes(filter))
    return products.filter(
      (p) =>
        (filter === 'all' || (bySlug ? p.categorySlugs?.includes(filter) : p.cat === filter)) &&
        (!q || (p.name + p.desc + categoryNameOf(p)).toLowerCase().includes(q)),
    )
  }, [products, filter, query])

  return (
    <section id="shop" ref={ref} className="mx-auto max-w-7xl px-4 pb-16">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading title={L('All products', 'সকল প্রোডাক্ট')} />
        <FilterBar value={filter} onChange={onFilterChange} />
      </div>

      {loading && (
        <p className="mt-10 text-center text-muted-foreground">{L('Loading products...', 'প্রোডাক্ট লোড হচ্ছে...')}</p>
      )}

      {!loading && error && (
        <div className="mt-10 text-center">
          <p className="text-muted-foreground">{L('Could not load products.', 'প্রোডাক্ট লোড করা যায়নি।')} {error}</p>
          <Button variant="outline" className="mt-4 rounded-full" onClick={() => location.reload()}>
            {L('Try again', 'আবার চেষ্টা করুন')}
          </Button>
        </div>
      )}

      {!loading && !error && <ProductGrid products={filtered} />}
    </section>
  )
})
