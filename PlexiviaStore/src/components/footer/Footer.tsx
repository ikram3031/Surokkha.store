import React from 'react';
import { PlexiviaLogo } from '../common/PlexiviaLogo';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { useStore } from '../../store/useStore';
import { PageView } from '../../types';

// Renders the global footer with e-commerce store navigation, categories, and customer support links
export const Footer: React.FC = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const categories = useStore((state) => state.categories);

  const quickLinks: Array<{ label: string; page: PageView }> = [
    { label: 'Home', page: 'home' },
    { label: 'Shop All Products', page: 'shop' },
    { label: 'Offers & Discounts', page: 'offers' },
    { label: 'Contact Us', page: 'contact' },
    { label: 'Your Wishlist', page: 'wishlist' },
    { label: 'My Profile', page: 'profile' },
  ];

  return (
    <footer className="w-full bg-[#0A1315] border-t border-[#1E373D] text-[#94AFB5] pt-12 pb-8">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* 4 Column Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-12 border-b border-[#1E373D]/60 text-left">
          {/* COLUMN 1: Plexivia logo + store description */}
          <div className="space-y-4">
            <PlexiviaLogo size="md" showTagline={true} onClick={() => navigateTo('home')} />
            <p className="text-xs leading-relaxed text-[#94AFB5] pt-2">
              Plexivia is your destination for curated bags, leather wallets, plush keychains, and everyday lifestyle apparel crafted for style and durability.
            </p>
          </div>

          {/* COLUMN 2: Quick Links */}
          <div>
            <h4 className="text-xs uppercase tracking-wider font-bold text-[#F5F7F7] mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2 text-xs">
              {quickLinks.map(({ label, page }) => (
                <li key={page}>
                  <button
                    onClick={() => navigateTo(page)}
                    className="hover:text-[#58C1C3] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 3: Categories */}
          <div>
            <h4 className="text-xs uppercase tracking-wider font-bold text-[#F5F7F7] mb-4">
              Categories
            </h4>
            <ul className="space-y-2 text-xs">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => navigateTo('shop', undefined, cat.id)}
                    className="hover:text-[#58C1C3] transition-colors cursor-pointer"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* COLUMN 4: Customer Support CTA Block */}
          <div className="space-y-3">
            <h4 className="text-xs uppercase tracking-wider font-bold text-[#F5F7F7] mb-4">
              Customer Support
            </h4>
            <p className="text-xs text-[#94AFB5] mb-2">
              Have a question about sizing, shipping, or your order? Reach out to our team anytime.
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => navigateTo('contact')}
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-semibold rounded-full bg-[#58C1C3] text-[#0C1618] hover:bg-[#97CC6F] transition-all cursor-pointer"
              >
                Contact Us
              </button>
              <WhatsAppButton size="sm" variant="pill" />
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-center sm:text-left gap-3 text-xs text-[#94AFB5]">
          <div>
            © {new Date().getFullYear()} PLEXIVIA. All rights reserved.
          </div>
          <div className="text-[11px] font-medium text-[#58C1C3]">
            PLEXIVIA – Curated Lifestyle Essentials
          </div>
        </div>
      </div>
    </footer>
  );
};
