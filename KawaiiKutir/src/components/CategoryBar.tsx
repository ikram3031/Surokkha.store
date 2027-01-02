import React from 'react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { useStore } from '../store/useStore';

export const CategoryBar: React.FC = () => {
  const { categories } = useSiteConfig();
  const { activeCategory, setActiveCategory } = useStore();

  return (
    <div
      id="category-section"
      className="scroll-mt-20 py-4 border-y border-pink-100/60"
      style={{ backgroundColor: 'var(--kk-section-bg)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold uppercase tracking-wider text-pink-500 flex items-center gap-1.5">
            <span>🌸</span> Shop By Category
          </h2>
          <span className="text-xs text-gray-400 font-medium hidden sm:inline">
            Scroll for all cute items →
          </span>
        </div>

        {/* Horizontal Scroll Pill List */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-pink-500 text-white shadow-sm scale-102 ring-2 ring-pink-300 ring-offset-1'
                    : 'bg-white text-gray-700 hover:bg-pink-100/60 border border-pink-200/60 hover:border-pink-300'
                }`}
              >
                <span className="text-sm">{cat.icon}</span>
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
