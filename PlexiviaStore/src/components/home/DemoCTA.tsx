import React from 'react';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { Sparkles, ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';

interface DemoCTAProps {
  variant: 'laptop-preview' | 'whatsapp-focus' | 'final-cta';
}

// Renders homepage promotional and customer-support CTA banners wired to active tenant config
export const DemoCTA: React.FC<DemoCTAProps> = ({ variant }) => {
  const navigateTo = useStore((state) => state.navigateTo);
  const { siteConfig } = useSiteConfig();

  if (variant === 'laptop-preview') {
    return (
      <section className="w-full py-10 sm:py-14 bg-[var(--color-plexivia-surface)]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--color-plexivia-surface)] to-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] p-6 sm:p-10 lg:p-12 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-black/40">
            <div className="max-w-xl text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-plexivia-cyan)]/10 border border-[var(--color-plexivia-cyan)]/30 text-[var(--color-plexivia-cyan)] text-[11px] font-bold tracking-wider uppercase mb-3">
                <Sparkles className="w-3 h-3" />
                <span>Seasonal Spotlight</span>
              </div>
              <h3
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-2xl sm:text-3xl lg:text-4xl font-black text-[var(--color-plexivia-white)] tracking-tight mb-3"
              >
                Designed for Everyday Style
              </h3>
              <p className="text-sm sm:text-base text-[var(--color-plexivia-muted)] leading-relaxed mb-6">
                {siteConfig.cms.about}
              </p>
              <button
                onClick={() => navigateTo('shop')}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold rounded-full bg-gradient-to-r from-[var(--color-plexivia-cyan)] to-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] shadow-lg hover:brightness-105 transition-all duration-300 transform active:scale-95 cursor-pointer"
              >
                <span>Explore Store</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="relative w-full md:w-auto flex-shrink-0 flex items-center justify-center">
              <div className="relative w-64 sm:w-80 h-44 sm:h-52 rounded-2xl bg-[var(--color-plexivia-dark)] border-2 border-[var(--color-plexivia-border)] p-3 shadow-2xl overflow-hidden group">
                <div className="flex items-center gap-1.5 pb-2 border-b border-[var(--color-plexivia-border)]/60 mb-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/60" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-500/60" />
                  <span className="text-[10px] text-[var(--color-plexivia-muted)] ml-2 font-mono">
                    {siteConfig.domain}/shop
                  </span>
                </div>
                <div className="w-full h-full rounded-lg bg-[var(--color-plexivia-surface)] p-2 flex flex-col gap-2">
                  <div className="w-full h-12 rounded bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-cyan)]/30 flex items-center px-3 justify-between">
                    <span className="text-[10px] font-bold text-[var(--color-plexivia-cyan)] uppercase">
                      {siteConfig.name}
                    </span>
                    <div className="w-12 h-3 rounded-full bg-[var(--color-plexivia-green)]/30" />
                  </div>
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <div className="rounded bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)]" />
                    <div className="rounded bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)]" />
                  </div>
                </div>
                <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-[var(--color-plexivia-cyan)]/20 rounded-full blur-2xl" />
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'whatsapp-focus') {
    return (
      <section className="w-full py-8 sm:py-12 bg-[var(--color-plexivia-surface)]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-left">
              <h3
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-xl sm:text-2xl font-bold text-[var(--color-plexivia-white)] mb-1.5"
              >
                Need Help With Your Order?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-plexivia-muted)]">
                Message the {siteConfig.name} customer care team directly on WhatsApp for fast product guidance and delivery updates.
              </p>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              <WhatsAppButton size="md" label="Chat on WhatsApp" variant="primary" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full py-14 sm:py-20 bg-gradient-to-b from-[var(--color-plexivia-dark)] to-[var(--color-plexivia-surface)] border-t border-[var(--color-plexivia-border)]/60">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h3
          style={{ fontFamily: 'var(--font-display)' }}
          className="text-2xl sm:text-4xl font-black text-[var(--color-plexivia-white)] tracking-tight mb-3"
        >
          Discover Your Next Everyday Favorite
        </h3>
        <p className="text-sm sm:text-base text-[var(--color-plexivia-muted)] max-w-xl mx-auto mb-8">
          {siteConfig.cms.announcement ||
            `Shop with confidence at ${siteConfig.name} with responsive support whenever you need us.`}
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <button
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 text-base font-bold rounded-full bg-gradient-to-r from-[var(--color-plexivia-cyan)] to-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] shadow-lg hover:brightness-105 transition-all duration-300 transform active:scale-95 cursor-pointer"
          >
            <span>Shop Collection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <WhatsAppButton size="lg" label="Chat on WhatsApp" variant="pill" />
        </div>
      </div>
    </section>
  );
};
