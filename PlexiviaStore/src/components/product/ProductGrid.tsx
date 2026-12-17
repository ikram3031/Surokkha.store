import React from 'react';
import { Product } from '../../types';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products: Product[];
  className?: string;
}

// Renders a responsive product grid or clean empty state when no catalog items exist
export const ProductGrid: React.FC<ProductGridProps> = ({ products, className = '' }) => {
  if (!products.length) {
    return (
      <div className="rounded-2xl border border-plexivia-border bg-plexivia-dark/60 py-14 px-6 text-center">
        <p className="text-sm font-semibold text-plexivia-white">No products available yet</p>
        <p className="text-xs text-plexivia-muted mt-1">
          Published catalog items will appear here automatically.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 ${className}`}
    >
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};
