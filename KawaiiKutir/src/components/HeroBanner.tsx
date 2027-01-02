import React from 'react';
import { ArrowRight, ShieldCheck, Truck, Gift, HeartHandshake } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';

export const HeroBanner: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const { setActiveCategory } = useStore();
  const activeSlide = siteConfig.slides[0];

  return (
    <div
      className="relative overflow-hidden pt-4 pb-8 sm:py-10"
      style={{ backgroundColor: 'var(--kk-section-bg)' }}
    >
      {/* Background Decorative Blur Blobs */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-pink-200/40 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-80 h-80 rounded-full bg-purple-200/40 blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          {/* Left Text & CTA */}
          <div className="md:col-span-7 flex flex-col items-start text-left space-y-3.5">
            <h1
              className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight"
              style={{ color: 'var(--kk-primary)' }}
            >
              {activeSlide?.title &&
              activeSlide.title !== 'Bring Soft, Pastel Kawaii Joy To Your Everyday.' ? (
                activeSlide.title
              ) : (
                <>
                  Bring Soft, Pastel <br />
                  <span style={{ color: 'var(--kk-button)' }}>
                    Kawaii Joy
                  </span>{' '}
                  To Your Everyday.
                </>
              )}
            </h1>

            <p className="text-sm sm:text-base text-gray-600 max-w-lg leading-relaxed">
              {activeSlide?.subtitle ||
                'Curated Japan & Asian aesthetic plushies, desk lights, stationery kits, and blind boxes — handpacked with love! 🎀'}
            </p>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1 w-full sm:w-auto">
              <button
                onClick={() => {
                  setActiveCategory((activeSlide?.ctaLink as any) || 'plushies');
                  const el = document.getElementById('catalog-grid');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-initial text-white font-bold text-sm px-6 py-3 rounded-2xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 group cursor-pointer"
                style={{ backgroundColor: 'var(--kk-button)' }}
              >
                <span>{activeSlide?.ctaText || 'Shop Plushies'}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                onClick={() => {
                  setActiveCategory('blind-boxes');
                  const el = document.getElementById('catalog-grid');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex-1 sm:flex-initial bg-white hover:bg-pink-50 text-gray-800 font-bold text-sm px-5 py-3 rounded-2xl border border-pink-200 hover:border-pink-300 shadow-2xs transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>🎁 Mystery Blind Boxes</span>
              </button>
            </div>
          </div>

          {/* Right Hero Image Card */}
          <div className="md:col-span-5 relative mt-2 md:mt-0">
            <div className="relative mx-auto max-w-sm md:max-w-none rounded-3xl p-3 bg-white/70 backdrop-blur-md border border-pink-200 shadow-xl transform rotate-1 hover:rotate-0 transition-transform duration-300">
              <OptimizedImage
                src={activeSlide?.image || '/assets/Products/BunnyPlush_Raw (1).png'}
                alt={activeSlide?.title || 'Cottontail Bunny Soft Plushie'}
                priority={true}
                aspectRatio="aspect-[4/3]"
                className="rounded-2xl shadow-inner"
              />
            </div>
          </div>
        </div>

        {/* Feature Highlights Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8 pt-6 border-t border-pink-200/50">
          <div className="flex items-center gap-2.5 bg-white/60 backdrop-blur-xs p-2.5 rounded-xl border border-pink-100">
            <div className="w-8 h-8 rounded-lg bg-pink-100 text-pink-600 flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-800">Fast Shipping</div>
              <div className="text-[10px] text-gray-500">Dispatched in 24hrs</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white/60 backdrop-blur-xs p-2.5 rounded-xl border border-pink-100">
            <div className="w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
              <Gift className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-800">Free Gift Box</div>
              <div className="text-[10px] text-gray-500">On orders over $35</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white/60 backdrop-blur-xs p-2.5 rounded-xl border border-pink-100">
            <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-800">100% Authentic</div>
              <div className="text-[10px] text-gray-500">Guaranteed genuine</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 bg-white/60 backdrop-blur-xs p-2.5 rounded-xl border border-pink-100">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-gray-800">Easy Returns</div>
              <div className="text-[10px] text-gray-500">30-day money back</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
