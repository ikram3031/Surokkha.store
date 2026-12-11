import React, { useEffect, useState } from 'react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { resolveMediaUrl } from '../../services/api';

interface PlexiviaLogoProps {
  className?: string;
  showTagline?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

// Splits a brand name into primary and accented segments for styled wordmark rendering
const splitBrandName = (name: string): [string, string] => {
  const clean = (name || 'Store').trim();
  const dotIdx = clean.indexOf('.');
  if (dotIdx > 0) {
    return [clean.slice(0, dotIdx), clean.slice(dotIdx)];
  }
  const mid = Math.ceil(clean.length / 2);
  return [clean.slice(0, mid), clean.slice(mid)];
};

// Renders the active tenant logo image or styled brand wordmark fallback
export const PlexiviaLogo: React.FC<PlexiviaLogoProps> = ({
  className = '',
  size = 'md',
  onClick,
}) => {
  const { siteConfig } = useSiteConfig();
  const rawLogo = siteConfig.branding.primaryLogo || siteConfig.branding.darkLogo || '';
  const logoUrl = rawLogo ? resolveMediaUrl(rawLogo) : '';
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [logoUrl]);

  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';
  const imgHeight = 'h-[44px] lg:h-[52px]';
  const [firstPart, secondPart] = splitBrandName(siteConfig.name);

  return (
    <div
      onClick={onClick}
      className={`inline-flex flex-col items-center justify-center py-2 cursor-pointer select-none group transition-opacity hover:opacity-90 ${className}`}
      role="button"
      tabIndex={0}
      aria-label={`${siteConfig.name} Home`}
    >
      {!imageError && logoUrl ? (
        <div className="flex items-center gap-2">
          <img
            src={logoUrl}
            alt={siteConfig.name}
            className={`${imgHeight} w-auto object-contain transition-transform duration-300 group-hover:scale-105`}
            onError={() => setImageError(true)}
          />
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <span
            style={{ fontFamily: 'var(--font-display)' }}
            className={`font-black tracking-[0.14em] text-[var(--color-plexivia-white)] ${textSize} uppercase`}
          >
            {firstPart}
            <span className="text-[var(--color-plexivia-cyan)]">{secondPart}</span>
          </span>
        </div>
      )}
    </div>
  );
};
