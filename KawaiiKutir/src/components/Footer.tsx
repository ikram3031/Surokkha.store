import React, { useState } from 'react';
import { Send, ShieldCheck, Mail, Check } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { subscribeNewsletter } from '../services/api';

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
    <footer
      className="border-t border-pink-200/80 pt-12 pb-24 md:pb-12 mt-16"
      style={{ backgroundColor: 'var(--kk-section-bg)', color: 'var(--kk-text)' }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Newsletter Signup Box */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-pink-200 shadow-md mb-12 max-w-3xl mx-auto text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-500 flex items-center justify-center mx-auto text-xl">
            💌
          </div>
          <h3 className="text-xl sm:text-2xl font-black text-gray-900">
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

        {/* Footer Links Grid */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-8 border-b border-pink-200/60 text-xs">
          {/* Col 1: Brand Info */}
          <div className="col-span-2 space-y-3">
            <div className="flex items-center gap-2">
              <img
                src={siteConfig.branding.primaryLogo || '/logo.png'}
                alt={`${siteConfig.name} Logo`}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/logo.png';
                }}
                className="h-8 w-auto max-h-8 object-contain"
              />
              <span className="font-extrabold text-lg text-gray-900">
                {siteConfig.name === 'KawaiiKutir' ? (
                  <>
                    Kawaii<span className="text-pink-500 font-normal">Kutir</span>
                  </>
                ) : (
                  siteConfig.name
                )}
              </span>
            </div>
            <p className="text-gray-500 text-xs leading-relaxed max-w-xs">
              {siteConfig.cms.about ||
                'Your favorite online boutique for aesthetic Japanese and Asian kawaii plushies, stationery, desk lamps, and surprise blind box collectibles.'}
            </p>
            <div className="flex items-center gap-2 text-pink-600 font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>Verified Safe & Fast Delivery Worldwide</span>
            </div>
          </div>

          {/* Col 2: Categories */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-gray-900 uppercase tracking-wider text-[11px] text-pink-600">
              Categories
            </h4>
            <ul className="space-y-1.5 text-gray-600">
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
                      className="hover:text-pink-600 transition-colors cursor-pointer text-left"
                    >
                      {cat.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Col 3: Customer Care */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-gray-900 uppercase tracking-wider text-[11px] text-pink-600">
              Customer Care
            </h4>
            <ul className="space-y-1.5 text-gray-600">
              <li>
                <button
                  onClick={() => openProfile('tracking')}
                  className="hover:text-pink-600 transition-colors cursor-pointer"
                >
                  Track Your Order
                </button>
              </li>
              <li><a href="#" className="hover:text-pink-600 transition-colors">Shipping & Delivery</a></li>
              <li><a href="#" className="hover:text-pink-600 transition-colors">Returns & Refunds</a></li>
              <li><a href="#" className="hover:text-pink-600 transition-colors">FAQ & Help Center</a></li>
              <li><a href="#" className="hover:text-pink-600 transition-colors">Contact Us</a></li>
            </ul>
          </div>

          {/* Col 4: Payment & Trust */}
          <div className="space-y-2">
            <h4 className="font-extrabold text-gray-900 uppercase tracking-wider text-[11px] text-pink-600">
              Secure Checkout
            </h4>
            <p className="text-gray-500 text-[11px]">
              Accepting Apple Pay, Google Pay, Visa, Mastercard, & PayPal.
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="bg-white border border-pink-200 px-2 py-1 rounded-md font-bold text-[10px] text-gray-700">Pay</span>
              <span className="bg-white border border-pink-200 px-2 py-1 rounded-md font-bold text-[10px] text-blue-600">G Pay</span>
              <span className="bg-white border border-pink-200 px-2 py-1 rounded-md font-bold text-[10px] text-gray-800">VISA</span>
              <span className="bg-white border border-pink-200 px-2 py-1 rounded-md font-bold text-[10px] text-gray-800">MC</span>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Row */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-gray-500">
          <div>
            {siteConfig.cms.copyright ||
              `© ${new Date().getFullYear()} ${siteConfig.name} (${siteConfig.domain}). All rights reserved. Handcrafted with 💕`}
          </div>
          <div className="flex items-center gap-4 text-[11px]">
            <a href="#" className="hover:underline">Privacy Policy</a>
            <a href="#" className="hover:underline">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
};
