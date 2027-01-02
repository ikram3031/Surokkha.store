import React from 'react';
import { ShoppingCart, Heart, Search, Sparkles, User } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';

export const Header: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const {
    getCartItemCount,
    wishlist,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsSearchOpen,
    setSelectedProduct,
    setActivePage,
    openProfile,
    openAuthModal,
    getCurrentMember,
  } = useStore();

  const itemCount = getCartItemCount();
  const currentMember = getCurrentMember();

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-pink-100 shadow-xs transition-all">
      {/* Top Banner Notice */}
      <div
        className="text-white text-xs font-medium py-1.5 px-4 text-center flex items-center justify-center gap-2 overflow-hidden"
        style={{
          background: 'linear-gradient(90deg, var(--kk-button), var(--kk-accent), var(--kk-secondary))',
        }}
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>{siteConfig.cms.announcement || '🌸 Spring Sakura Festival: Free Shipping on orders over $35 + Free Kawaii Gift Box!'}</span>
      </div>

      {/* Main Header Bar (Desktop & Tablet) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              setSelectedProduct(null);
              setActivePage('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2 group focus:outline-hidden"
            aria-label={`${siteConfig.name} Home`}
          >
            <img
              src={siteConfig.branding.primaryLogo || '/logo.png'}
              alt={`${siteConfig.name} Logo`}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/logo.png';
              }}
              className="h-10 w-auto max-h-10 object-contain group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="font-extrabold text-xl tracking-tight text-gray-900 group-hover:text-pink-600 transition-colors">
                {siteConfig.name === 'KawaiiKutir' ? (
                  <>
                    Kawaii<span className="text-pink-500 font-normal">Kutir</span>
                  </>
                ) : (
                  siteConfig.name
                )}
              </span>
              <span className="text-[10px] text-pink-400 -mt-1 font-medium tracking-wide">
                Cute Cottage • カワイイ
              </span>
            </div>
          </a>
        </div>

        {/* Right Actions & Utilities */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Search Icon Trigger */}
          <button
            onClick={() => setIsSearchOpen(true)}
            className="p-2.5 rounded-full text-gray-700 hover:text-pink-500 hover:bg-pink-50 transition-all flex items-center justify-center group cursor-pointer"
            aria-label="Search"
            title="Search"
          >
            <Search className="w-5 h-5 group-hover:scale-110 transition-transform" />
          </button>

          {/* Wishlist Button */}
          <button
            onClick={() => setIsWishlistOpen(true)}
            className="relative p-2.5 rounded-full text-gray-700 hover:text-pink-500 hover:bg-pink-50 transition-all flex items-center justify-center group"
            aria-label="Wishlist"
          >
            <Heart className="w-5 h-5 group-hover:scale-110 transition-transform" />
            {wishlist.length > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
                {wishlist.length}
              </span>
            )}
          </button>

          {/* Member Profile / Login Button */}
          {currentMember ? (
            <button
              onClick={() => openProfile('info')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-pink-50 hover:bg-pink-100 text-pink-700 border border-pink-200 text-xs font-bold transition-colors cursor-pointer"
              aria-label="Member Profile"
            >
              <User className="w-3.5 h-3.5" />
              <span className="max-w-[90px] truncate">
                {currentMember.fullName.split(' ')[0]}
              </span>
            </button>
          ) : (
            <button
              onClick={() => openAuthModal('login')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white hover:bg-pink-50 text-gray-700 hover:text-pink-600 border border-pink-200 text-xs font-bold transition-colors cursor-pointer"
              aria-label="Sign In or Register"
            >
              <User className="w-3.5 h-3.5" />
              <span>Login</span>
            </button>
          )}

          {/* Shopping Cart Drawer Trigger */}
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white rounded-full px-3.5 py-2 flex items-center gap-2 shadow-xs hover:shadow-md transition-all group cursor-pointer"
            aria-label="View Shopping Cart"
          >
            <ShoppingCart className="w-4 h-4 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold hidden sm:inline">Cart</span>
            {itemCount > 0 && (
              <span className="bg-white text-pink-600 text-xs font-black px-1.5 py-0.5 rounded-full min-w-[20px] text-center shadow-2xs">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
