import React from 'react';
import { Tag, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PageHeader } from '../common/PageHeader';

// Renders the store promotions page empty state when no offers are active
export const OffersPage: React.FC = () => {
  const { navigateTo } = useStore();

  return (
    <div className="w-full bg-plexivia-surface pb-16">
      <PageHeader
        kicker="Curated Deals & Perks"
        title="Exclusive Store Promotions"
        subtitle="Seasonal promo codes, bundle savings, and special store offers"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Special Offers' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
        <div className="max-w-xl mx-auto bg-plexivia-card border border-plexivia-border rounded-3xl px-6 py-12 sm:px-10 sm:py-16 text-center flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-plexivia-cyan/15 border border-plexivia-cyan/30 flex items-center justify-center text-plexivia-cyan mb-5">
            <Tag className="w-7 h-7" />
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-plexivia-white mb-2">
            Currently No offer available
          </h2>
          <p className="text-xs sm:text-sm text-plexivia-muted max-w-md leading-relaxed mb-7">
            Check back soon for upcoming seasonal deals and store promotions.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="px-6 py-3 rounded-full bg-plexivia-cyan hover:bg-plexivia-green text-plexivia-dark font-bold text-xs flex items-center gap-2 transition-all whitespace-nowrap"
          >
            <span>Browse Products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
