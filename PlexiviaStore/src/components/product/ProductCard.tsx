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
      className="group flex flex-col justify-between bg-[#0C1618] border border-[#1E373D] hover:border-[#58C1C3]/60 rounded-2xl p-2.5 sm:p-3.5 transition-all duration-300 hover:shadow-xl hover:shadow-[#58C1C3]/5"
    >
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#0C1618] cursor-pointer">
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

        {/* Wishlist Heart Button on top right */}
        <button
          type="button"
          onClick={handleToggleWishlist}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`absolute top-2 right-2 sm:top-2.5 sm:right-2.5 p-1.5 sm:p-2 rounded-full backdrop-blur-md transition-all ${
            isWishlisted
              ? 'bg-[#58C1C3] text-[#0C1618] shadow-md shadow-[#58C1C3]/40'
              : 'bg-[#0C1618]/60 text-[#94AFB5] hover:text-[#58C1C3] hover:bg-[#0C1618]/90'
          }`}
        >
          <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Product Information */}
      <div className="pt-3 sm:pt-4 flex flex-col flex-1 justify-between">
        {/* Product Name (Clickable) */}
        <h3
          onClick={handleCardClick}
          className="text-xs sm:text-sm font-semibold text-[#F5F7F7] group-hover:text-[#58C1C3] transition-colors line-clamp-1 cursor-pointer"
          title={product.name}
        >
          {product.name}
        </h3>

        {/* Bottom Row: Price on Left, Add to Cart on Right */}
        <div className="flex items-center justify-between mt-2.5 sm:mt-3 pt-1 border-t border-[#1E373D]/50">
          <span className="text-xs sm:text-sm font-bold text-[#F5F7F7]">
            {product.priceFormatted}
          </span>

          <button
            type="button"
            onClick={handleAddToCart}
            className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 bg-[#97CC6F] hover:bg-[#58C1C3] text-[#0C1618] font-bold text-[11px] sm:text-xs rounded-lg sm:rounded-xl transition-all shadow-sm hover:shadow-md hover:shadow-[#97CC6F]/20 active:scale-95 cursor-pointer"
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
