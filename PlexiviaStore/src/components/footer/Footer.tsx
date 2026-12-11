import React from 'react';
import { Facebook, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { PlexiviaLogo } from '../common/PlexiviaLogo';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { PageView } from '../../types';

// Renders the global footer with tenant branding, navigation, categories, and support links
export const Footer: React.FC = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const categories = useStore((state) => state.categories);
  const { siteConfig } = useSiteConfig();

  const quickLinks: Array<{ label: string; page: PageView }> = [
    { label: 'Home', page: 'home' },
    { label: 'Shop All Products', page: 'shop' },
    { label: 'Offers & Discounts', page: 'offers' },
    { label: 'Contact Us', page: 'contact' },
    { label: 'Your Wishlist', page: 'wishlist' },
    { label: 'My Profile', page: 'profile' },
  ];

  const copyrightText =
    siteConfig.cms.copyright || `© ${new Date().getFullYear()} ${siteConfig.name}. All rights reserved.`;

  return (
    <footer className="w-full bg-[var(--color-plexivia-dark)] border-t border-[var(--color-plexivia-border)] text-[var(--color-plexivia-muted)] pt-12 pb-8">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-12 border-b border-[var(--color-plexivia-border)]/60 text-left">
          <div className="space-y-4">
            <PlexiviaLogo size="md" onClick={() => navigateTo('home')} />
            <p className="text-xs leading-relaxed text-[var(--color-plexivia-muted)] pt-2">
              {siteConfig.cms.about}
            </p>
            <div className="space-y-1.5 text-xs text-[var(--color-plexivia-muted)]">
              {siteConfig.contact.email && (
                <a
                  href={`mailto:${siteConfig.contact.email}`}
                  className="flex items-center gap-2 hover:text-[var(--color-plexivia-cyan)] transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{siteConfig.contact.email}</span>
                </a>
              )}
              {siteConfig.contact.phone && (
                <a
                  href={`tel:${siteConfig.contact.phone.replace(/\s+/g, '')}`}
                  className="flex items-center gap-2 hover:text-[var(--color-plexivia-cyan)] transition-colors"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>{siteConfig.contact.phone}</span>
                </a>
              )}
              {siteConfig.contact.address && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span>{siteConfig.contact.address}</span>
                </div>
              )}
            </div>
            {(siteConfig.contact.facebookUrl || siteConfig.contact.instagramUrl) && (
              <div className="flex items-center gap-2.5 pt-1">
                {siteConfig.contact.facebookUrl && (
                  <a
                    href={siteConfig.contact.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${siteConfig.name} Facebook`}
                    className="w-8 h-8 rounded-lg bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] hover:border-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-muted)] hover:text-[var(--color-plexivia-cyan)] flex items-center justify-center transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
                {siteConfig.contact.instagramUrl && (
                  <a
                    href={siteConfig.contact.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`${siteConfig.name} Instagram`}
                    className="w-8 h-8 rounded-lg bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] hover:border-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-muted)] hover:text-[var(--color-plexivia-cyan)] flex items-center justify-center transition-colors"
                  >
                    <Instagram className="w-4 h-4" />
                  </a>
                )}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-wider font-bold text-[var(--color-plexivia-white)] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs">
              {quickLinks.map(({ label, page }) => (
                <li key={page}>
                  <button
                    onClick={() => navigateTo(page)}
                    className="hover:text-[var(--color-plexivia-cyan)] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs uppercase tracking-wider font-bold text-[var(--color-plexivia-white)] mb-4">
              Categories
            </h4>
            <ul className="space-y-2 text-xs">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => navigateTo('shop', undefined, cat.id)}
                    className="hover:text-[var(--color-plexivia-cyan)] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider font-bold text-[var(--color-plexivia-white)] mb-4">
              Customer Support
            </h4>
            <p className="text-xs text-[var(--color-plexivia-muted)] mb-2">
              Have a question about sizing, shipping, or your order? Reach out to our team anytime.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => navigateTo('contact')}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-full bg-[var(--color-plexivia-cyan)] text-[var(--color-plexivia-dark)] hover:bg-[var(--color-plexivia-green)] transition-all cursor-pointer"
              >
                Contact Us
              </button>
              <WhatsAppButton size="sm" variant="pill" />
            </div>
          </div>
        </div>

        <div className="pt-6 flex items-center justify-center text-center text-xs text-[var(--color-plexivia-muted)]">
          <div>{copyrightText}</div>
        </div>
      </div>
    </footer>
  );
};
