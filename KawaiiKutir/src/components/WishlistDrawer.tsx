import React from 'react';
import { X, Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { OptimizedImage } from './OptimizedImage';

export const WishlistDrawer: React.FC = () => {
  const { products } = useSiteConfig();
  const {
    wishlist,
    isWishlistOpen,
    setIsWishlistOpen,
    toggleWishlist,
    addToCart,
    setSelectedProduct,
    currency,
  } = useStore();

  if (!isWishlistOpen) return null;

  const wishlistProducts = products.filter((p) => wishlist.includes(p.id));

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fade-in">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsWishlistOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-pink-100 flex items-center justify-between bg-pink-50/50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center font-bold">
                <Heart className="w-4 h-4 fill-white" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-gray-900">Your Saved Kawaii Wishlist</h2>
                <span className="text-[11px] text-pink-600 font-semibold">
                  {wishlistProducts.length} saved item{wishlistProducts.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsWishlistOpen(false)}
              className="p-2 rounded-full hover:bg-pink-100 text-gray-500 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
            {wishlistProducts.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-400 flex items-center justify-center mx-auto text-2xl">
                  💖
                </div>
                <h3 className="font-bold text-gray-800">Your wishlist is empty!</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Click the heart icon on any product card to save it for later.
                </p>
              </div>
            ) : (
              wishlistProducts.map((product) => (
                <div
                  key={product.id}
                  className="p-3 rounded-2xl border border-pink-100 bg-white hover:border-pink-300 transition-all flex gap-3 items-center"
                >
                  <div
                    onClick={() => {
                      setSelectedProduct(product);
                      setIsWishlistOpen(false);
                    }}
                    className="w-16 h-16 rounded-xl overflow-hidden border border-pink-100 shrink-0 bg-pink-50 cursor-pointer"
                  >
                    <OptimizedImage
                      src={product.images[0]}
                      alt={product.title}
                      aspectRatio="aspect-square"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs text-gray-900 truncate">{product.title}</h4>
                    <div className="font-black text-xs text-pink-600 mt-0.5">
                      {currency}
                      {product.price.toFixed(2)}
                    </div>

                    <button
                      onClick={() => {
                        addToCart(product, product.variants?.[0], 1);
                        toggleWishlist(product.id);
                      }}
                      className="mt-2 text-[11px] font-bold text-pink-700 bg-pink-100 hover:bg-pink-200 px-3 py-1 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <ShoppingCart className="w-3 h-3" />
                      <span>Move to Cart</span>
                    </button>
                  </div>

                  <button
                    onClick={() => toggleWishlist(product.id)}
                    className="p-2 text-gray-300 hover:text-rose-500 transition-colors cursor-pointer"
                    title="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
