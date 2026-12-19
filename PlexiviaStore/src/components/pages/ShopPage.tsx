import React, { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { ProductGrid } from '../product/ProductGrid';
import { ProductGridSkeleton } from '../common/Skeleton';
import { PageHeader } from '../common/PageHeader';

type PriceRange = 'any' | 'under-1000' | '1000-1800' | 'over-1800';
type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name-asc';

// Returns responsive visible batch size: 16 on desktop, 10 on mobile
const getBatchSize = () => (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 16 : 10);

// Renders the catalog shop page with centered header, unified filter bar, and product grid
export const ShopPage: React.FC = () => {
  const {
    selectedCategory,
    searchQuery,
    products,
    productsTotal,
    hasMoreProducts,
    isLoadingMoreProducts,
    loadMoreProducts,
    categories: storeCategories,
    isLoadingProducts,
  } = useStore();

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [activeFilter, setActiveFilter] = useState<string>(selectedCategory || 'All');
  const [priceRange, setPriceRange] = useState<PriceRange>('any');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [visibleCount, setVisibleCount] = useState<number>(getBatchSize);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const categories = useMemo(() => {
    const names: string[] = [];
    storeCategories.forEach((c) => {
      names.push(c.name);
      (c.subcategories || []).forEach((s) => names.push(s.name));
    });
    return ['All', ...Array.from(new Set(names))];
  }, [storeCategories]);

  useEffect(() => {
    if (selectedCategory) {
      setActiveFilter(selectedCategory);
    }
  }, [selectedCategory]);

  const activeCategoryNames = useMemo(() => {
    if (activeFilter === 'All') return null;
    const lower = activeFilter.toLowerCase();
    const matchedParent = storeCategories.find((c) => c.name.toLowerCase() === lower);
    if (matchedParent) {
      return new Set([
        matchedParent.name.toLowerCase(),
        ...(matchedParent.subcategories || []).map((s) => s.name.toLowerCase()),
      ]);
    }
    return new Set([lower]);
  }, [activeFilter, storeCategories]);

  const filteredProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const matchCat =
        !activeCategoryNames ||
        activeCategoryNames.has((product.category || '').toLowerCase());

      const matchSearch =
        localSearch.trim() === '' ||
        product.name.toLowerCase().includes(localSearch.toLowerCase()) ||
        product.description.toLowerCase().includes(localSearch.toLowerCase());

      let matchPrice = true;
      if (priceRange === 'under-1000') {
        matchPrice = product.price < 1000;
      } else if (priceRange === '1000-1800') {
        matchPrice = product.price >= 1000 && product.price <= 1800;
      } else if (priceRange === 'over-1800') {
        matchPrice = product.price > 1800;
      }

      return product.inStock && matchCat && matchSearch && matchPrice;
    });

    const sorted = [...filtered];
    if (sortBy === 'featured') {
      sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    } else if (sortBy === 'price-asc') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      sorted.sort((a, b) => b.price - a.price);
    } else if (sortBy === 'name-asc') {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }

    return sorted;
  }, [products, activeCategoryNames, localSearch, priceRange, sortBy]);

  useEffect(() => {
    setVisibleCount(getBatchSize());
  }, [activeFilter, localSearch, priceRange, sortBy]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const canShowMore = visibleCount < filteredProducts.length || hasMoreProducts;

  const handleLoadNextBatch = useCallback(() => {
    const step = getBatchSize();
    if (visibleCount < filteredProducts.length) {
      setVisibleCount((prev) => prev + step);
    }
    if (visibleCount + step >= filteredProducts.length && hasMoreProducts && !isLoadingMoreProducts) {
      loadMoreProducts();
    }
  }, [visibleCount, filteredProducts.length, hasMoreProducts, isLoadingMoreProducts, loadMoreProducts]);

  useEffect(() => {
    const target = sentinelRef.current;
    if (!target || !canShowMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          handleLoadNextBatch();
        }
      },
      { rootMargin: '400px 0px' }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [canShowMore, handleLoadNextBatch]);

  const breadcrumbs =
    activeFilter !== 'All'
      ? [
          { label: 'Home', page: 'home' as const },
          { label: 'Shop', page: 'shop' as const, category: 'All' },
          { label: activeFilter },
        ]
      : [
          { label: 'Home', page: 'home' as const },
          { label: 'Shop' },
        ];

  return (
    <div className="w-full pb-12 sm:pb-16">
      <PageHeader
        kicker="Curated Collection"
        title="Shop All Products"
        subtitle="Find your favorite bags, wallets, keychains, and everyday apparel"
        breadcrumbs={breadcrumbs}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Unified Filter Bar (matching reference layout) */}
        <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-3 sm:p-4 mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
            {/* Search Input */}
            <div className="relative lg:col-span-5">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-plexivia-muted" />
              <input
                type="text"
                placeholder="Search products..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                className="w-full pl-10 pr-14 py-2.5 bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl text-xs sm:text-sm text-plexivia-white placeholder-plexivia-muted/70 transition-colors"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-plexivia-muted hover:text-plexivia-cyan"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Category Dropdown */}
            <div className="relative lg:col-span-2">
              <div className="relative flex items-center bg-plexivia-card border border-plexivia-border-light hover:border-plexivia-cyan/60 rounded-xl px-3 py-2.5 transition-colors">
                <span className="text-xs text-plexivia-muted mr-1 whitespace-nowrap">Category:</span>
                <select
                  aria-label="Filter by category"
                  value={activeFilter}
                  onChange={(e) => setActiveFilter(e.target.value)}
                  className="w-full appearance-none bg-transparent text-xs sm:text-sm font-semibold text-plexivia-white focus:outline-none pr-5 cursor-pointer"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat} className="bg-plexivia-surface text-plexivia-white">
                      {cat}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-plexivia-cyan pointer-events-none absolute right-2.5" />
              </div>
            </div>

            {/* Price Dropdown */}
            <div className="relative lg:col-span-2">
              <div className="relative flex items-center bg-plexivia-card border border-plexivia-border-light hover:border-plexivia-cyan/60 rounded-xl px-3 py-2.5 transition-colors">
                <span className="text-xs text-plexivia-muted mr-1 whitespace-nowrap">Price:</span>
                <select
                  aria-label="Filter by price"
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value as PriceRange)}
                  className="w-full appearance-none bg-transparent text-xs sm:text-sm font-semibold text-plexivia-white focus:outline-none pr-5 cursor-pointer"
                >
                  <option value="any" className="bg-plexivia-surface text-plexivia-white">
                    Any
                  </option>
                  <option value="under-1000" className="bg-plexivia-surface text-plexivia-white">
                    Under ৳ 1,000
                  </option>
                  <option value="1000-1800" className="bg-plexivia-surface text-plexivia-white">
                    ৳ 1,000 – ৳ 1,800
                  </option>
                  <option value="over-1800" className="bg-plexivia-surface text-plexivia-white">
                    Over ৳ 1,800
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-plexivia-cyan pointer-events-none absolute right-2.5" />
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="relative lg:col-span-3">
              <div className="relative flex items-center bg-plexivia-card border border-plexivia-border-light hover:border-plexivia-cyan/60 rounded-xl px-3 py-2.5 transition-colors">
                <span className="text-xs text-plexivia-muted mr-1 whitespace-nowrap">Sort:</span>
                <select
                  aria-label="Sort products"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="w-full appearance-none bg-transparent text-xs sm:text-sm font-semibold text-plexivia-white focus:outline-none pr-5 cursor-pointer"
                >
                  <option value="featured" className="bg-plexivia-surface text-plexivia-white">
                    Featured
                  </option>
                  <option value="price-asc" className="bg-plexivia-surface text-plexivia-white">
                    Price: Low to High
                  </option>
                  <option value="price-desc" className="bg-plexivia-surface text-plexivia-white">
                    Price: High to Low
                  </option>
                  <option value="name-asc" className="bg-plexivia-surface text-plexivia-white">
                    Name: A to Z
                  </option>
                </select>
                <ChevronDown className="w-4 h-4 text-plexivia-cyan pointer-events-none absolute right-2.5" />
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-plexivia-muted mb-6">
          <span>
            Showing {visibleProducts.length} of {productsTotal || products.length} products
          </span>
          {(activeFilter !== 'All' || priceRange !== 'any' || localSearch.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setActiveFilter('All');
                setPriceRange('any');
                setSortBy('featured');
              }}
              className="text-plexivia-cyan hover:text-plexivia-green font-semibold transition-colors"
            >
              Reset all filters
            </button>
          )}
        </div>

        {isLoadingProducts ? (
          <ProductGridSkeleton count={8} />
        ) : visibleProducts.length > 0 ? (
          <>
            <ProductGrid products={visibleProducts} />
            {canShowMore && (
              <div ref={sentinelRef} className="mt-8 flex justify-center py-4">
                {isLoadingMoreProducts && (
                  <div className="flex items-center gap-2 text-xs text-plexivia-muted">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-plexivia-cyan border-t-transparent" />
                    <span>Loading more products...</span>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="py-16 text-center bg-plexivia-surface border border-plexivia-border rounded-2xl p-8">
            <p className="text-base text-plexivia-white font-semibold mb-2">
              No products found matching your filters
            </p>
            <p className="text-xs text-plexivia-muted mb-4">
              Try adjusting your search term, category, or price range.
            </p>
            <button
              type="button"
              onClick={() => {
                setLocalSearch('');
                setActiveFilter('All');
                setPriceRange('any');
                setSortBy('featured');
              }}
              className="px-5 py-2 bg-plexivia-cyan text-plexivia-dark font-bold text-xs rounded-full hover:bg-plexivia-green transition-colors"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
