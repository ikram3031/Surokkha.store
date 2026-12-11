import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { ProductCategory } from '../../types';
import { CategoryGridSkeleton, Skeleton } from '../common/Skeleton';

// Renders a single category card with image loading skeleton
const CategoryCard: React.FC<{
  cat: { id: ProductCategory; name: string; image: string };
  onSelect: (id: ProductCategory) => void;
}> = ({ cat, onSelect }) => {
  const [imgLoaded, setImgLoaded] = useState(false);

  return (
    <div
      onClick={() => onSelect(cat.id)}
      className="group cursor-pointer rounded-2xl bg-plexivia-surface border border-plexivia-border hover:border-plexivia-cyan/60 p-3.5 sm:p-4 transition-all duration-300 hover:shadow-xl hover:shadow-plexivia-cyan/5 hover:-translate-y-1 flex flex-col justify-between"
    >
      <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-plexivia-dark mb-3 sm:mb-4">
        {!imgLoaded && (
          <Skeleton className="absolute inset-0 w-full h-full rounded-xl" />
        )}
        <img
          src={cat.image}
          alt={cat.name}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgLoaded(true)}
          className={`w-full h-full object-cover object-center group-hover:scale-105 transition-all duration-500 ease-out ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-plexivia-dark/70 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />
      </div>

      <div>
        <h3 className="text-base sm:text-lg font-bold text-plexivia-white group-hover:text-plexivia-cyan transition-colors">
          {cat.name}
        </h3>
        <div className="flex items-center gap-1.5 text-xs font-semibold text-plexivia-cyan group-hover:text-plexivia-green mt-1 transition-colors">
          <span>Explore Collection</span>
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
        </div>
      </div>
    </div>
  );
};

// Renders category showcase cards allowing user to filter products by category
export const CategorySection: React.FC = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const categories = useStore((state) => state.categories);
  const isLoadingCategories = useStore((state) => state.isLoadingCategories);

  // Navigates storefront to shop view with active category filter
  const handleSelectCategory = (categoryId: ProductCategory) => {
    navigateTo('shop', undefined, categoryId);
  };

  return (
    <section className="w-full py-12 sm:py-16 bg-plexivia-surface">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10 text-left">
          <h2 className="text-2xl sm:text-3xl font-bold text-plexivia-white tracking-tight font-['Space_Grotesk']">
            Shop by Category
          </h2>
          <p className="text-sm text-plexivia-muted mt-1">
            Find what matches your style
          </p>
        </div>

        {isLoadingCategories ? (
          <CategoryGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            {categories.map((cat) => (
              <CategoryCard key={cat.id} cat={cat} onSelect={handleSelectCategory} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
