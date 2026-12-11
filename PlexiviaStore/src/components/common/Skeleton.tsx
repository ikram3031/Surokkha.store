import React from 'react';

interface SkeletonProps {
  className?: string;
}

// Renders a theme-matched shimmer skeleton block
export const Skeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  return (
    <div
      aria-hidden="true"
      className={`skeleton-shimmer rounded-lg ${className}`}
    />
  );
};

// Renders a single product card placeholder matching ProductCard layout
export const ProductCardSkeleton: React.FC = () => {
  return (
    <div className="flex flex-col justify-between bg-plexivia-dark border border-plexivia-border rounded-2xl p-3 sm:p-4">
      <div>
        <Skeleton className="w-full aspect-square rounded-xl mb-3 sm:mb-4" />
        <Skeleton className="h-3 w-16 mb-2" />
        <Skeleton className="h-4 w-full mb-1.5" />
        <Skeleton className="h-4 w-3/4 mb-3" />
      </div>
      <div className="pt-2 border-t border-plexivia-border/60 flex items-center justify-between gap-2">
        <Skeleton className="h-5 w-16" />
        <Skeleton className="h-8 w-24 rounded-lg" />
      </div>
    </div>
  );
};

interface GridSkeletonProps {
  count?: number;
  className?: string;
}

// Renders a responsive grid of product card skeletons
export const ProductGridSkeleton: React.FC<GridSkeletonProps> = ({
  count = 4,
  className = '',
}) => {
  return (
    <div
      className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6 ${className}`}
    >
      {Array.from({ length: count }).map((_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  );
};

// Renders a responsive grid of category card skeletons
export const CategoryGridSkeleton: React.FC<GridSkeletonProps> = ({
  count = 4,
  className = '',
}) => {
  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 ${className}`}>
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="rounded-2xl bg-plexivia-surface border border-plexivia-border p-3.5 sm:p-4 flex flex-col justify-between"
        >
          <Skeleton className="w-full aspect-square rounded-xl mb-3 sm:mb-4" />
          <div>
            <Skeleton className="h-5 w-28 mb-2" />
            <Skeleton className="h-3.5 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
};

// Renders a full product details page skeleton layout
export const ProductDetailsSkeleton: React.FC = () => {
  return (
    <div className="w-full bg-plexivia-surface py-8 sm:py-12">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-4 w-48 mb-6" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
          <Skeleton className="w-full aspect-square rounded-2xl" />
          <div className="space-y-5 py-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-4/5" />
            <Skeleton className="h-7 w-32" />
            <div className="space-y-2.5 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-2/3" />
            </div>
            <div className="flex gap-3 pt-4">
              <Skeleton className="h-12 w-32 rounded-xl" />
              <Skeleton className="h-12 flex-1 rounded-xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
