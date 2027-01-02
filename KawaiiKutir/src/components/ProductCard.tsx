import React, { useState } from 'react';
import { Heart, Star, ShoppingCart, Check } from 'lucide-react';
import { Product } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { useStore } from '../store/useStore';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const {
    addToCart,
    toggleWishlist,
    isInWishlist,
    setSelectedProduct,
    currency,
  } = useStore();

  const [addedAnimation, setAddedAnimation] = useState(false);
  const inWishlist = isInWishlist(product.id);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, product.variants?.[0], 1);
    setAddedAnimation(true);
    setTimeout(() => setAddedAnimation(false), 1200);
  };

  return (
    <div
      onClick={() => setSelectedProduct(product)}
      className="group relative bg-white rounded-2xl border border-pink-100/80 shadow-2xs hover:shadow-lg hover:border-pink-300 transition-all duration-300 flex flex-col overflow-hidden cursor-pointer h-full"
    >
      {/* Wishlist Heart Button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          toggleWishlist(product.id);
        }}
        className={`absolute top-2 right-2 z-10 w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
          inWishlist
            ? 'bg-rose-50 text-rose-500 shadow-sm scale-105'
            : 'bg-white/85 hover:bg-white text-gray-400 hover:text-rose-500 shadow-xs'
        }`}
        aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
      >
        <Heart className={`w-3.5 h-3.5 ${inWishlist ? 'fill-rose-500' : ''}`} />
      </button>

      {/* Image Container */}
      <div className="relative w-full overflow-hidden bg-pink-50/40">
        <OptimizedImage
          src={product.images[0]}
          alt={product.title}
          placeholderColor={product.placeholderColor}
          aspectRatio="aspect-[4/3]"
          imgClassName="group-hover:scale-105 transition-transform duration-500 ease-out transform-gpu"
        />
      </div>

      {/* Compact Card Content Details */}
      <div className="p-2.5 sm:p-3 flex flex-col flex-1 justify-between gap-1.5">
        <div>
          {/* Category & Rating */}
          <div className="flex items-center justify-between text-[11px] text-gray-500 mb-0.5">
            <span className="text-[10px] font-semibold text-pink-500 uppercase tracking-wider truncate">
              {product.category.replace('-', ' ')}
            </span>
            <div className="flex items-center gap-0.5 text-amber-500 font-bold text-[11px] shrink-0">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{product.rating}</span>
              <span className="text-gray-400 font-normal">({product.reviewCount})</span>
            </div>
          </div>

          {/* Title */}
          <h3 className="font-bold text-gray-900 text-xs sm:text-sm line-clamp-1 group-hover:text-pink-600 transition-colors">
            {product.title}
          </h3>
        </div>

        {/* Price & Add to Cart Footer */}
        <div className="flex items-center justify-between pt-1.5 border-t border-pink-50/80">
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm sm:text-base font-black text-gray-900">
              {currency}
              {product.price.toFixed(2)}
            </span>
            {product.originalPrice && (
              <span className="text-[11px] text-gray-400 line-through font-normal">
                {currency}
                {product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>

          {/* Quick Add Button */}
          <button
            onClick={handleQuickAdd}
            disabled={!product.inStock}
            className={`p-2 rounded-xl font-bold text-xs transition-all flex items-center justify-center cursor-pointer ${
              addedAnimation
                ? 'bg-emerald-500 text-white scale-105'
                : 'bg-pink-100 hover:bg-pink-500 text-pink-700 hover:text-white'
            }`}
            title="Add to Cart"
            aria-label="Add to Cart"
          >
            {addedAnimation ? (
              <Check className="w-4 h-4 animate-bounce" />
            ) : (
              <ShoppingCart className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
