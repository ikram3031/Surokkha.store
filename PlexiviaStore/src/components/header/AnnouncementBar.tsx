import React from 'react';
import { useSiteConfig } from '../../context/SiteConfigContext';

// Renders the scrolling promotional announcement marquee from active tenant CMS settings
export const AnnouncementBar: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const promoItems =
    siteConfig.cms.promoMessages && siteConfig.cms.promoMessages.length > 0
      ? siteConfig.cms.promoMessages
      : siteConfig.cms.announcement
      ? [siteConfig.cms.announcement]
      : [];

  if (promoItems.length === 0) {
    return null;
  }

  return (
    <div className="w-full bg-[var(--color-plexivia-dark)] border-b border-[var(--color-plexivia-border)] text-[var(--color-plexivia-muted)] text-[11px] sm:text-xs py-2 overflow-hidden">
      <div className="animate-marquee flex items-center whitespace-nowrap">
        {[0, 1].map((dupIndex) => (
          <div key={dupIndex} className="flex items-center gap-8 pr-8" aria-hidden={dupIndex === 1}>
            {promoItems.map((item, idx) => (
              <React.Fragment key={`${dupIndex}-${idx}`}>
                <span className="font-medium tracking-wide text-[var(--color-plexivia-white)]/90">
                  {item}
                </span>
                <span className="text-[var(--color-plexivia-cyan)] font-bold" aria-hidden="true">
                  •
                </span>
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
