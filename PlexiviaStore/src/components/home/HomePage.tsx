import React from 'react';
import { ArrowRight, Sparkles, ShieldCheck, Truck, RefreshCw } from 'lucide-react';
import { HeroSlider } from './HeroSlider';
import { ProductGrid } from '../product/ProductGrid';
import { ProductGridSkeleton } from '../common/Skeleton';
import { DemoCTA } from './DemoCTA';
import { useStore } from '../../store/useStore';

// Displays the primary storefront homepage with hero showcase, features, and product categories
export const HomePage: React.FC = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const products = useStore((state) => state.products);
  const dashboardFeatured = useStore((state) => state.featuredProducts);
  const isLoadingProducts = useStore((state) => state.isLoadingProducts);

  const explicitFeatured = products.filter((p) => p.featured);
  const featuredProducts =
    dashboardFeatured.length > 0
      ? dashboardFeatured
      : (explicitFeatured.length > 0 ? explicitFeatured : products).slice(0, 4);
  const featuredIds = new Set(featuredProducts.map((p) => p.id));
  const newArrivals = products.filter((p) => !featuredIds.has(p.id)).slice(0, 4);

  return (
    <div className="w-full bg-plexivia-surface">
      {/* 1. FULL-BLEED HOMEPAGE HERO SLIDER (CRITICAL: 100% viewport width) */}
      <HeroSlider />

      {/* 2. VALUE PROPOSITIONS STRIP (Constrained to 1240px) */}
      <section className="w-full py-8 border-b border-plexivia-border/60 bg-plexivia-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-plexivia-surface/40 border border-plexivia-border/40">
              <Truck className="w-5 h-5 text-plexivia-cyan flex-shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-plexivia-white">Free Delivery</div>
                <div className="text-[11px] text-plexivia-muted">On orders over ৳ 2,000</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-plexivia-surface/40 border border-plexivia-border/40">
              <ShieldCheck className="w-5 h-5 text-plexivia-green flex-shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-plexivia-white">100% Authentic</div>
                <div className="text-[11px] text-plexivia-muted">Crafted quality guarantee</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-plexivia-surface/40 border border-plexivia-border/40">
              <RefreshCw className="w-5 h-5 text-plexivia-cyan flex-shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-plexivia-white">Easy Exchange</div>
                <div className="text-[11px] text-plexivia-muted">7-day hassle-free policy</div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-3 rounded-xl bg-plexivia-surface/40 border border-plexivia-border/40">
              <Sparkles className="w-5 h-5 text-plexivia-green flex-shrink-0" />
              <div className="text-left">
                <div className="text-xs font-bold text-plexivia-white">Digital Commerce</div>
                <div className="text-[11px] text-plexivia-muted">High-speed performance</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. FEATURED PRODUCTS SECTION (Constrained to 1240px) */}
      <section className="w-full py-12 sm:py-16 bg-plexivia-surface">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div className="text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-plexivia-cyan">
                Handpicked Favorites
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-plexivia-white tracking-tight mt-1 font-['Space_Grotesk']">
                Featured Products
              </h2>
            </div>
            <button
              onClick={() => navigateTo('shop')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-plexivia-cyan hover:text-plexivia-green transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {isLoadingProducts ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <ProductGrid products={featuredProducts} />
          )}
        </div>
      </section>

      {/* 5. REPEATED VIEW DEMO CTA (Variant: Laptop Preview) */}
      <DemoCTA variant="laptop-preview" />

      {/* 6. NEW ARRIVALS SPOTLIGHT */}
      <section className="w-full py-12 sm:py-16 bg-plexivia-surface">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between mb-8">
            <div className="text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-plexivia-green">
                Fresh Releases
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-plexivia-white tracking-tight mt-1 font-['Space_Grotesk']">
                New Arrivals
              </h2>
            </div>
            <button
              onClick={() => navigateTo('shop')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-plexivia-cyan hover:text-plexivia-green transition-colors"
            >
              <span>Explore More</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {isLoadingProducts ? (
            <ProductGridSkeleton count={4} />
          ) : (
            <ProductGrid products={newArrivals} />
          )}
        </div>
      </section>

      {/* 7. WHATSAPP FOCUS CTA */}
      <DemoCTA variant="whatsapp-focus" />

      {/* 8. FINAL CONVERSION CTA */}
      <DemoCTA variant="final-cta" />
    </div>
  );
};
