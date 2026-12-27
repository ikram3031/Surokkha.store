import React, { useState } from 'react';
import { ShoppingCart, Heart } from 'lucide-react';
import { Product } from '../../types';
import { useStore } from '../../store/useStore';
import { Skeleton } from '../common/Skeleton';

interface ProductCardProps {
  product: Product;
}

// Renders a single product card with image skeleton, wishlist toggle, and add-to-cart action
export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const { navigateTo, addToCart, toggleWishlist, isInWishlist } = useStore();
  const isWishlisted = isInWishlist(product.id);
  const [imgLoaded, setImgLoaded] = useState(false);
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  // Navigates to the product details view
  const handleCardClick = () => {
    navigateTo('product-details', product.id);
  };

  // Adds one unit of this product to the cart
  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(product, 1);
  };

  // Toggles this product in the user's wishlist
  const handleToggleWishlist = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  return (
    <div
      id={`product-card-${product.id}`}
      className="group flex flex-col justify-between bg-plexivia-dark border border-plexivia-border hover:border-plexivia-cyan/60 rounded-2xl p-2.5 sm:p-3.5 transition-all duration-300 hover:shadow-xl hover:shadow-plexivia-cyan/5"
    >
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-plexivia-dark cursor-pointer">
        {product.image ? (
          <>
            {!imgLoaded && (
              <Skeleton className="absolute inset-0 w-full h-full rounded-xl" />
            )}
            <img
              src={product.image}
              alt={product.name}
              onClick={handleCardClick}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
              className={`w-full h-full object-cover object-center group-hover:scale-105 transition-all duration-500 ease-out ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              loading="lazy"
            />
          </>
        ) : (
          <div
            onClick={handleCardClick}
            className="w-full h-full flex items-center justify-center bg-plexivia-card text-plexivia-muted text-xs font-medium px-3 text-center"
          >
            {product.name}
          </div>
        )}

        {(discountPct > 0 || product.freeDelivery) && (
          <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 flex flex-col gap-1 items-start">
            {discountPct > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-plexivia-cyan text-plexivia-dark text-[10px] sm:text-[11px] font-extrabold tracking-wide shadow-sm">
                -{discountPct}%
              </span>
            )}
            {product.freeDelivery && (
              <span className="px-2 py-0.5 rounded-md bg-plexivia-green text-plexivia-dark text-[10px] sm:text-[11px] font-extrabold tracking-wide shadow-sm">
                Free Delivery
              </span>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 p-1.5 sm:p-2 rounded-full backdrop-blur-md transition-all ${
            isWishlisted
              ? 'bg-plexivia-cyan text-plexivia-dark shadow-md shadow-plexivia-cyan/40'
              : 'bg-plexivia-dark/60 text-plexivia-muted hover:text-plexivia-cyan hover:bg-plexivia-dark/90'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="pt-3 sm:pt-4 flex flex-col flex-1 justify-between">
        <h3
          onClick={handleCardClick}
          className="text-xs sm:text-sm font-semibold text-plexivia-white group-hover:text-plexivia-cyan transition-colors line-clamp-1 cursor-pointer"
          title={product.name}
        >
          {product.name}
        </h3>

        <div className="flex items-center justify-between gap-2 mt-2.5 sm:mt-3 pt-1.5 border-t border-plexivia-border/50">
          <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
            <span className="text-xs sm:text-sm font-bold text-plexivia-white tabular-nums">
              {product.priceFormatted}
            </span>
            {hasDiscount && (
              <span className="text-[11px] sm:text-xs font-medium text-plexivia-muted line-through tabular-nums">
                ৳ {product.originalPrice!.toLocaleString()}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-[11px] sm:text-xs rounded-lg sm:rounded-xl transition-all shadow-sm hover:shadow-md hover:shadow-plexivia-green/20 active:scale-95 cursor-pointer shrink-0"
            aria-label={`Add ${product.name} to Cart`}
          >
            <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            <span className="hidden min-[380px]:inline">Add to Cart</span>
          </button>
        </div>
      </div>
    </div>
  );
};
