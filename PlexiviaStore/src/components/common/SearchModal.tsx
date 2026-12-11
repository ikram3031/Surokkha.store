import React, { useState, useMemo } from 'react';
import { Search, X, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';

// Renders the global search modal allowing real-time product discovery across all catalog entries
export const SearchModal: React.FC = () => {
  const { isSearchOpen, setIsSearchOpen, navigateTo, products } = useStore();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
    );
  }, [query, products]);

  if (!isSearchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 pt-16 sm:pt-24 bg-black/80 backdrop-blur-md animate-fade-in">
      <div
        className="relative w-full max-w-xl bg-plexivia-surface border border-plexivia-border rounded-2xl p-5 shadow-2xl shadow-black/60"
        role="dialog"
        aria-modal="true"
      >
        <button
          onClick={() => setIsSearchOpen(false)}
          className="absolute top-4 right-4 bg-[#DC143C] hover:bg-[#B91C1C] text-white p-2 rounded-full transition-colors cursor-pointer"
          aria-label="Close search"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 bg-plexivia-card border border-plexivia-border-light rounded-xl px-3.5 py-2.5 mr-10">
          <Search className="w-5 h-5 text-plexivia-cyan" />
          <input
            type="text"
            placeholder="Search products (e.g., Tote Bag, Wallet, Kuromi, Tshirt)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-sm sm:text-base text-plexivia-white placeholder-plexivia-muted focus:outline-none"
          />
        </div>

        <div className="mt-4 max-h-[60vh] overflow-y-auto space-y-2">
          {query.trim() === '' ? (
            <div className="py-6 text-center text-xs text-plexivia-muted">
              Type a product name to search our catalog
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-6 text-center text-xs text-plexivia-muted">
              No products found for "{query}".
            </div>
          ) : (
            filtered.map((product) => (
              <div
                key={product.id}
                onClick={() => {
                  setIsSearchOpen(false);
                  navigateTo('product-details', product.id);
                }}
                className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-plexivia-card cursor-pointer transition-colors border border-transparent hover:border-plexivia-border"
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-plexivia-dark flex-shrink-0 aspect-square">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm font-semibold text-plexivia-white truncate">{product.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-plexivia-muted">
                    <span className="text-plexivia-cyan">{product.category}</span>
                    <span>•</span>
                    <span className="text-plexivia-green font-medium">{product.priceFormatted}</span>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-plexivia-muted" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
