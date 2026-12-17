import React from 'react';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';

interface DemoCTAProps {
  variant: 'whatsapp-focus' | 'final-cta';
}

// Renders homepage customer-support and conversion CTA banners wired to active tenant config
export const DemoCTA: React.FC<DemoCTAProps> = ({ variant }) => {
  const navigateTo = useStore((state) => state.navigateTo);
  const { siteConfig } = useSiteConfig();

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
