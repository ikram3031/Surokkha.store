import React, { useEffect, useMemo, useRef } from 'react';
import { Product } from '../../types';
import { useStore } from '../../store/useStore';
import { ProductCard } from './ProductCard';
import {
  getMoreProducts,
  getRecentlyViewedProducts,
} from '../../utils/productRecommendations';

// Renders Recently Viewed and More Products recommendation sections on product details
export const ProductRecommendations: React.FC<{ currentProduct: Product }> = ({
  currentProduct,
}) => {
  const {
    products,
    featuredProducts,
    recentlyViewedIds,
    hasMoreProducts,
    loadMoreProducts,
  } = useStore();
  const hasRequestedMoreRef = useRef(false);

  useEffect(() => {
    if (hasRequestedMoreRef.current) return;
    if (products.length < 16 && hasMoreProducts) {
      hasRequestedMoreRef.current = true;
      loadMoreProducts();
    }
  }, [products.length, hasMoreProducts, loadMoreProducts]);

  const allProducts = useMemo(() => {
    const seen = new Set<string>();
    const merged: Product[] = [];
    for (const item of [...products, ...featuredProducts]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [products, featuredProducts]);

  const recentProducts = useMemo(
    () => getRecentlyViewedProducts(currentProduct.id, recentlyViewedIds, allProducts, 4),
    [currentProduct.id, recentlyViewedIds, allProducts],
  );

  const moreProducts = useMemo(
    () => getMoreProducts(currentProduct, allProducts, 8),
    [currentProduct, allProducts],
  );

  if (recentProducts.length === 0 && moreProducts.length === 0) {
    return null;
  }

  return (
    <div className="mt-12 sm:mt-16 pt-10 border-t border-plexivia-border/60 space-y-12">
      {recentProducts.length > 0 && (
        <section>
          <div className="mb-6 text-left">
            <h2 className="text-xl sm:text-2xl font-black text-plexivia-white tracking-tight font-['Space_Grotesk']">
              Recently Viewed
            </h2>
            <p className="text-xs sm:text-sm text-plexivia-muted mt-1">
              Products you checked recently
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {recentProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {moreProducts.length > 0 && (
        <section>
          <div className="mb-6 text-left">
            <h2 className="text-xl sm:text-2xl font-black text-plexivia-white tracking-tight font-['Space_Grotesk']">
              More Products
            </h2>
            <p className="text-xs sm:text-sm text-plexivia-muted mt-1">
              Best offers &amp; related picks for you
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">
            {moreProducts.slice(0, 8).map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
