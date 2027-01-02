import React, { useState } from 'react';
import { Search, X, Sparkles, Clock, ArrowRight } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { OptimizedImage } from './OptimizedImage';

export const SearchModal: React.FC = () => {
  const { products } = useSiteConfig();
  const {
    isSearchOpen,
    setIsSearchOpen,
    recentSearches,
    addRecentSearch,
    clearRecentSearches,
    setSelectedProduct,
    setFilterState,
    currency,
  } = useStore();

  const [query, setQuery] = useState('');

  if (!isSearchOpen) return null;

  const popularTags = ['Plushies', 'Boba', 'Blind Box', 'Journal Kit', 'Cat Paw', 'Sakura', 'Desk Decor'];

  const searchResults = query.trim()
    ? products.filter((p) => {
        const q = query.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
        );
      }).slice(0, 6)
    : [];

  const handleSelectTag = (tag: string) => {
    setQuery(tag);
    addRecentSearch(tag);
  };

  const handleViewAllResults = () => {
    if (query.trim()) {
      addRecentSearch(query);
      setFilterState({ searchQuery: query });
      setSelectedProduct(null);
      setIsSearchOpen(false);
      setTimeout(() => {
        const el = document.getElementById('catalog-grid');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 50);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div
        className="fixed inset-0"
        onClick={() => setIsSearchOpen(false)}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden z-10 border border-pink-100 flex flex-col">
        {/* Search Input Bar */}
        <div className="p-4 border-b border-pink-100 flex items-center gap-3 bg-pink-50/40">
          <Search className="w-5 h-5 text-pink-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleViewAllResults();
            }}
            placeholder="Search kawaii plushies, stationery, blind boxes..."
            autoFocus
            className="w-full text-sm sm:text-base text-gray-900 bg-transparent focus:outline-hidden font-medium placeholder-gray-400"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs font-semibold text-gray-400 hover:text-gray-600 px-1.5 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
          <button
            onClick={() => setIsSearchOpen(false)}
            className="w-8 h-8 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shrink-0 transition-colors shadow-xs cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 max-h-[70vh] overflow-y-auto space-y-5">
          {/* Realtime Search Results */}
          {query.trim() !== '' ? (
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Matching Products ({searchResults.length})
                </span>
                {searchResults.length > 0 && (
                  <button
                    onClick={handleViewAllResults}
                    className="text-xs font-bold text-pink-600 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <span>View all results</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {searchResults.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {searchResults.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => {
                        addRecentSearch(product.title);
                        setSelectedProduct(product);
                        setIsSearchOpen(false);
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-2xl border border-pink-100 hover:border-pink-300 hover:bg-pink-50/50 transition-all cursor-pointer group"
                    >
                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-pink-50 shrink-0">
                        <OptimizedImage
                          src={product.images[0]}
                          alt={product.title}
                          aspectRatio="aspect-square"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-xs font-bold text-gray-900 truncate group-hover:text-pink-600">
                          {product.title}
                        </h4>
                        <div className="text-[11px] font-black text-pink-600 mt-0.5">
                          {currency}
                          {product.price.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500 text-xs">
                  No products matching "{query}". Try one of the popular tags below!
                </div>
              )}
            </div>
          ) : (
            /* Popular Tags & Recent Searches */
            <>
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Recent Searches
                    </span>
                    <button
                      onClick={clearRecentSearches}
                      className="text-[11px] text-pink-500 hover:underline cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((s, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectTag(s)}
                        className="bg-gray-100 hover:bg-pink-100 text-gray-700 hover:text-pink-700 text-xs font-medium px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-2">
                  🔥 Trending Kawaii Keywords
                </span>
                <div className="flex flex-wrap gap-2">
                  {popularTags.map((tag, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSelectTag(tag)}
                      className="bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold px-3 py-1.5 rounded-full border border-pink-200 transition-colors cursor-pointer"
                    >
                      ✨ {tag}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
