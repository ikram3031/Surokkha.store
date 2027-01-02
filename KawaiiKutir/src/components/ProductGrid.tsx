import React, { useMemo } from 'react';
import { Filter, SlidersHorizontal, ArrowUpDown, Sparkles, X, RefreshCw } from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { ProductCard } from './ProductCard';
import { useStore } from '../store/useStore';

export const ProductGrid: React.FC = () => {
  const { products, categories, hasMoreProducts, loadMoreProducts } = useSiteConfig();
  const { filterState, setFilterState, resetFilters, activeCategory } = useStore();

  const activeCategoryObj = categories.find((c) => c.id === activeCategory);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Category filter
      if (filterState.category !== 'all' && p.category !== filterState.category) {
        return false;
      }
      // Search query
      if (filterState.searchQuery.trim()) {
        const q = filterState.searchQuery.toLowerCase();
        const matchTitle = p.title.toLowerCase().includes(q);
        const matchSub = p.subtitle.toLowerCase().includes(q);
        const matchTags = p.tags.some((t) => t.toLowerCase().includes(q));
        if (!matchTitle && !matchSub && !matchTags) return false;
      }
      // Price range
      if (p.price < filterState.priceRange[0] || p.price > filterState.priceRange[1]) {
        return false;
      }
      // In stock
      if (filterState.inStockOnly && !p.inStock) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (filterState.sortBy === 'price-asc') return a.price - b.price;
      if (filterState.sortBy === 'price-desc') return b.price - a.price;
      if (filterState.sortBy === 'rating') return b.rating - a.rating;
      if (filterState.sortBy === 'newest') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      return 0;
    });
  }, [products, filterState, activeCategory]);

  return (
    <section id="catalog-grid" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 scroll-mt-20">
      {/* Category Header Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
            <span>{activeCategoryObj?.icon || '✨'}</span>
            <span>{activeCategoryObj?.name || 'All Cute Treasures'}</span>
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {activeCategoryObj?.description || 'Browse our complete catalog of kawaii products'}
          </p>
        </div>

        {/* Filter Toolbar Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Active Search Tag Clear if any */}
          {filterState.searchQuery && (
            <span className="bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1.5 border border-pink-200">
              <span>"{filterState.searchQuery}"</span>
              <button onClick={() => setFilterState({ searchQuery: '' })}>
                <X className="w-3.5 h-3.5 hover:text-pink-900 cursor-pointer" />
              </button>
            </span>
          )}

          {/* In Stock Only Checkbox */}
          <label className="flex items-center gap-1.5 bg-white border border-pink-200 hover:bg-pink-50/50 px-3 py-2 rounded-xl text-xs font-semibold text-gray-700 cursor-pointer transition-colors shadow-2xs">
            <input
              type="checkbox"
              checked={filterState.inStockOnly}
              onChange={(e) => setFilterState({ inStockOnly: e.target.checked })}
              className="rounded text-pink-500 focus:ring-pink-400 w-3.5 h-3.5 cursor-pointer"
            />
            <span>In Stock Only</span>
          </label>

          {/* Sorting Selector */}
          <div className="relative flex items-center bg-white border border-pink-200 rounded-xl px-3 py-1.5 shadow-2xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-pink-400 mr-2" />
            <select
              value={filterState.sortBy}
              onChange={(e) => setFilterState({ sortBy: e.target.value as any })}
              className="text-xs font-semibold text-gray-700 bg-transparent border-none focus:outline-hidden cursor-pointer"
            >
              <option value="featured">Sort by: Featured</option>
              <option value="rating">Sort by: Highest Rated</option>
              <option value="price-asc">Sort by: Price Low → High</option>
              <option value="price-desc">Sort by: Price High → Low</option>
              <option value="newest">Sort by: Newest Additions</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Results Grid */}
      {filteredProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {hasMoreProducts && (
            <div className="mt-8 text-center">
              <button
                onClick={() => void loadMoreProducts()}
                className="bg-white hover:bg-pink-50 text-pink-600 font-bold text-xs px-6 py-2.5 rounded-full border border-pink-200 shadow-2xs transition-all cursor-pointer"
              >
                Load More Kawaii Items
              </button>
            </div>
          )}
        </>
      ) : (
        /* Empty Filter State */
        <div className="bg-pink-50/50 border border-dashed border-pink-200 rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto my-8">
          <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-500 flex items-center justify-center mx-auto mb-4 text-2xl">
            🌸
          </div>
          <h3 className="text-lg font-bold text-gray-900 mb-1">No Kawaii Goods Found</h3>
          <p className="text-xs text-gray-500 mb-6">
            We couldn't find anything matching your filters or search terms. Try clearing your filters!
          </p>
          <button
            onClick={resetFilters}
            className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-md transition-all inline-flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset All Filters</span>
          </button>
        </div>
      )}
    </section>
  );
};
