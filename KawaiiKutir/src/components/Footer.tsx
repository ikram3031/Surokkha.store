import React, { useState } from 'react';
import { Send, ShieldCheck, Mail, Check } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { subscribeNewsletter } from '../services/api';

// Renders the newsletter signup section above the dark primary footer
export const Footer: React.FC = () => {
  const { siteConfig, categories } = useSiteConfig();
  const openProfile = useStore((s) => s.openProfile);
  const setActiveCategory = useStore((s) => s.setActiveCategory);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      await subscribeNewsletter(email);
      setSubscribed(true);
      setTimeout(() => {
        setEmail('');
        setSubscribed(false);
      }, 3000);
    }
  };

  return (
    <>
      <section
        className="py-12 mt-16 border-t border-pink-200/70"
        style={{ backgroundColor: 'var(--kk-section-bg)', color: 'var(--kk-text)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-200 shadow-md max-w-3xl mx-auto text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-500 flex items-center justify-center mx-auto text-xl">
              💌
            </div>
            <h3 className="text-xl sm:text-2xl font-black" style={{ color: 'var(--kk-primary)' }}>
              Join the Kawaii Kutir Club & Save 15%
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 max-w-md mx-auto">
              Get secret discount drops, restock alerts, and a free digital kawaii phone wallpaper set!
            </p>

            <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-pink-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address..."
                  className="w-full text-xs sm:text-sm pl-10 pr-4 py-2.5 rounded-full border border-pink-200 focus:outline-hidden focus:border-pink-500 bg-pink-50/30"
                />
              </div>
              <button
                type="submit"
                className="text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-full shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ backgroundColor: 'var(--kk-button)' }}
              >
                {subscribed ? (
                  <>
                    <Check className="w-4 h-4 animate-bounce" />
                    <span>Subscribed! 🎉</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>Get 15% Off</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </section>

      <footer
        className="pt-12 pb-24 md:pb-12 text-white"
        style={{ backgroundColor: 'var(--kk-primary)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-8 border-b border-white/15 text-xs">
            <div className="col-span-2 space-y-3">
              <div className="flex items-center gap-2">
                <img
                  src={siteConfig.branding.darkLogo || siteConfig.branding.primaryLogo || '/logo.png'}
                  alt={`${siteConfig.name} Logo`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/logo.png';
                  }}
                  className="h-9 w-auto max-h-9 object-contain"
                />
              </div>
              <p className="text-white/75 text-xs leading-relaxed max-w-xs">
                {siteConfig.cms.about ||
                  'Your favorite online boutique for aesthetic Japanese and Asian kawaii plushies, stationery, desk lamps, and surprise blind box collectibles.'}
              </p>
              <div className="flex items-center gap-2 font-medium" style={{ color: 'var(--kk-accent)' }}>
                <ShieldCheck className="w-4 h-4" />
                <span>Verified Safe & Fast Delivery Worldwide</span>
              </div>
            </div>

            <div className="space-y-2">
              <h4
                className="font-extrabold uppercase tracking-wider text-[11px]"
                style={{ color: 'var(--kk-accent)' }}
              >
                Categories
              </h4>
              <ul className="space-y-1.5 text-white/80">
                {categories
                  .filter((c) => c.id !== 'all')
                  .slice(0, 5)
                  .map((cat) => (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveCategory(cat.id);
                          const el = document.getElementById('catalog-grid');
                          if (el) el.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="hover:text-white transition-colors cursor-pointer text-left"
                      >
                        {cat.name}
                      </button>
                    </li>
                  ))}
              </ul>
            </div>

            <div className="space-y-2">
              <h4
                className="font-extrabold uppercase tracking-wider text-[11px]"
                style={{ color: 'var(--kk-accent)' }}
              >
                Customer Care
              </h4>
              <ul className="space-y-1.5 text-white/80">
                <li>
                  <button
                    onClick={() => openProfile('tracking')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Track Your Order
                  </button>
                </li>
                <li><a href="#" className="hover:text-white transition-colors">Shipping & Delivery</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Returns & Refunds</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ & Help Center</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact Us</a></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4
                className="font-extrabold uppercase tracking-wider text-[11px]"
                style={{ color: 'var(--kk-accent)' }}
              >
                Secure Checkout
              </h4>
              <p className="text-white/75 text-[11px]">
                Accepting Apple Pay, Google Pay, Visa, Mastercard, & PayPal.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                <span className="bg-white/10 border border-white/20 px-2 py-1 rounded-md font-bold text-[10px] text-white">Pay</span>
                <span className="bg-white/10 border border-white/20 px-2 py-1 rounded-md font-bold text-[10px] text-white">G Pay</span>
                <span className="bg-white/10 border border-white/20 px-2 py-1 rounded-md font-bold text-[10px] text-white">VISA</span>
                <span className="bg-white/10 border border-white/20 px-2 py-1 rounded-md font-bold text-[10px] text-white">MC</span>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/70">
            <div>
              {siteConfig.cms.copyright ||
                `© ${new Date().getFullYear()} ${siteConfig.name} (${siteConfig.domain}). All rights reserved. Handcrafted with 💕`}
            </div>
            <div className="flex items-center gap-4 text-[11px]">
              <a href="#" className="hover:text-white hover:underline">Privacy Policy</a>
              <a href="#" className="hover:text-white hover:underline">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
};
