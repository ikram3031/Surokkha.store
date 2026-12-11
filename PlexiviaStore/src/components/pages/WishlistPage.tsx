import React from 'react';
import { Heart, Trash2, ShoppingBag, ArrowLeft } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PageHeader } from '../common/PageHeader';
import { ProductGridSkeleton } from '../common/Skeleton';

// Displays saved wishlist items in balanced product-style cards with secondary action color & red remove styling
export const WishlistPage: React.FC = () => {
  const { wishlist, toggleWishlist, addToCart, navigateTo, products, isLoadingProducts } = useStore();

  const wishlistedProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="w-full bg-plexivia-surface pb-16">
      <PageHeader
        kicker="Saved Favorites"
        title="Your Wishlist"
        subtitle="Saved items to review or move into your shopping bag anytime"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Wishlist' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        <div className="flex items-center justify-between mb-6">
          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-plexivia-cyan hover:text-plexivia-green transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Continue Shopping</span>
          </button>

          <span className="text-xs font-bold text-plexivia-cyan px-3 py-1 bg-plexivia-surface border border-plexivia-border rounded-full">
            {wishlistedProducts.length} {wishlistedProducts.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        {isLoadingProducts && wishlist.length > 0 && wishlistedProducts.length === 0 ? (
          <ProductGridSkeleton count={4} />
        ) : wishlistedProducts.length === 0 ? (
          <div className="py-20 text-center bg-plexivia-surface border border-plexivia-border rounded-3xl p-8 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-plexivia-card border border-plexivia-border flex items-center justify-center text-plexivia-muted mx-auto mb-4">
              <Heart className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-plexivia-white mb-1">Your wishlist is empty</h3>
            <p className="text-xs text-plexivia-muted mb-6">
              Browse the store and tap the heart icon on any product to save it here.
            </p>
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="px-6 py-2.5 bg-plexivia-green text-plexivia-dark font-bold text-xs rounded-full hover:bg-plexivia-cyan transition-colors"
            >
              Browse Catalog
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
            {wishlistedProducts.map((product) => (
              <div
                key={product.id}
                className="group flex flex-col justify-between bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan/60 rounded-2xl p-2.5 sm:p-3.5 transition-all duration-300 hover:shadow-xl hover:shadow-plexivia-cyan/5"
              >
                {/* 1:1 Square Product Image */}
                <div
                  onClick={() => navigateTo('product-details', product.id)}
                  className="relative w-full aspect-square rounded-xl overflow-hidden bg-plexivia-dark cursor-pointer"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
                    loading="lazy"
                  />

                  {/* Top-right red delete button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleWishlist(product.id);
                    }}
                    className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 p-1.5 sm:p-2 rounded-full bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 backdrop-blur-md transition-all"
                    title="Remove from wishlist"
                    aria-label={`Remove ${product.name} from wishlist`}
                  >
                    <Trash2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                {/* Product Information */}
                <div className="pt-3 sm:pt-4 flex flex-col flex-1 justify-between">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-bold text-plexivia-cyan block mb-0.5">
                      {product.category}
                    </span>
                    <h3
                      onClick={() => navigateTo('product-details', product.id)}
                      className="text-xs sm:text-sm font-semibold text-plexivia-white group-hover:text-plexivia-cyan transition-colors line-clamp-1 cursor-pointer"
                      title={product.name}
                    >
                      {product.name}
                    </h3>
                    <div className="text-xs sm:text-sm font-bold text-plexivia-white mt-1.5">
                      {product.priceFormatted}
                    </div>
                  </div>

                  {/* Bottom Row: Secondary Color Main Action + Red Remove Button */}
                  <div className="flex items-center gap-2 mt-3 pt-2.5 border-t border-plexivia-border/50">
                    <button
                      type="button"
                      onClick={() => addToCart(product, 1)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-[11px] sm:text-xs rounded-lg sm:rounded-xl transition-all active:scale-95 cursor-pointer"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Move to Cart</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleWishlist(product.id)}
                      className="p-2 rounded-lg sm:rounded-xl bg-red-500/10 text-red-500 border border-red-500/20 hover:bg-red-500/20 transition-colors cursor-pointer"
                      title="Remove from wishlist"
                      aria-label={`Remove ${product.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
