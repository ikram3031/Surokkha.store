import React from 'react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useStore } from '../../store/useStore';
import { HeaderPromoItem } from '../../config/tenants';
import { PageView } from '../../types';

const VALID_PAGES: PageView[] = [
  'home',
  'shop',
  'offers',
  'contact',
  'wishlist',
  'checkout',
  'profile',
];

// Renders the scrolling promotional announcement marquee from active tenant CMS headerPromos
export const AnnouncementBar: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const navigateTo = useStore((state) => state.navigateTo);

  const structuredPromos: HeaderPromoItem[] = Array.isArray(siteConfig.cms.headerPromos)
    ? siteConfig.cms.headerPromos
        .map((item) => ({
          text: String(item?.text || '').trim(),
          link: String(item?.link || '').trim(),
        }))
        .filter((item) => item.text)
    : [];

  const rawAnnouncement = String(siteConfig.cms.announcement || '').trim();
  const fallbackPromos: HeaderPromoItem[] = rawAnnouncement
    ? rawAnnouncement
        .split(/[·|\n]/)
        .map((item) => item.trim())
        .filter(Boolean)
        .map((text) => ({ text, link: '' }))
    : (siteConfig.cms.promoMessages || [])
        .map((item) => String(item || '').trim())
        .filter(Boolean)
        .map((text) => ({ text, link: '' }));

  const promoItems = structuredPromos.length > 0 ? structuredPromos : fallbackPromos;

  if (promoItems.length === 0) {
    return null;
  }

  const repeat = promoItems.length === 1 ? 4 : 2;
  const totalChars = promoItems.reduce((sum, item) => sum + item.text.length, 0) * repeat;
  const marqueeDurationSec = Math.max(45, Math.round(totalChars * 0.35));

  // Handles navigation for internal storefront routes or lets external links open normally
  const handlePromoClick = (e: React.MouseEvent, link: string) => {
    if (!link || /^https?:\/\//i.test(link)) return;
    e.preventDefault();
    const candidate = link.replace(/^\/+|\/+$/g, '').toLowerCase() as PageView;
    if (VALID_PAGES.includes(candidate)) {
      navigateTo(candidate);
      return;
    }
    window.location.href = link;
  };

  return (
    <div className="group w-full bg-[var(--color-plexivia-dark)] border-b border-[var(--color-plexivia-border)] text-[var(--color-plexivia-muted)] text-[11px] sm:text-xs py-2 overflow-hidden">
      <div
        className="animate-marquee group-hover:[animation-play-state:paused] flex items-center whitespace-nowrap"
        style={{ animationDuration: `${marqueeDurationSec}s` }}
      >
        {[0, 1].map((dupIndex) => (
          <div key={dupIndex} className="flex items-center gap-8 pr-8" aria-hidden={dupIndex === 1}>
            {Array.from({ length: repeat }).flatMap((_, repIdx) =>
              promoItems.map((item, idx) => (
                <React.Fragment key={`${dupIndex}-${repIdx}-${idx}`}>
                  {item.link ? (
                    <a
                      href={item.link}
                      tabIndex={dupIndex === 1 ? -1 : undefined}
                      onClick={(e) => handlePromoClick(e, item.link)}
                      className="font-medium tracking-wide text-[var(--color-plexivia-white)]/90 hover:text-[var(--color-plexivia-cyan)] transition-colors cursor-pointer"
                    >
                      {item.text}
                    </a>
                  ) : (
                    <span className="font-medium tracking-wide text-[var(--color-plexivia-white)]/90">
                      {item.text}
                    </span>
                  )}
                  <span className="text-[var(--color-plexivia-cyan)] font-bold" aria-hidden="true">
                    •
                  </span>
                </React.Fragment>
              ))
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
