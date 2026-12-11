import React, { useState } from 'react';
import {
  Search,
  User,
  CircleUser,
  ShoppingCart,
  Heart,
  Menu,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PlexiviaLogo } from '../common/PlexiviaLogo';
import { AnnouncementBar } from './AnnouncementBar';
import { MobileDrawer } from './MobileDrawer';
import { PageView } from '../../types';

export const Header: React.FC = () => {
  const {
    activePage,
    navigateTo,
    isLoggedIn,
    user,
    setIsSearchOpen,
    setIsCartOpen,
    setIsMobileMenuOpen,
    getCartItemCount,
    wishlist,
    categories,
  } = useStore();

  const [isShopMenuOpen, setIsShopMenuOpen] = useState(false);
  const [expandedCat, setExpandedCat] = useState<string | null>(null);

  const cartCount = getCartItemCount();
  const wishlistCount = wishlist.length;

  const navLinks: Array<{ page: PageView; label: string }> = [
    { page: 'home', label: 'Home' },
    { page: 'shop', label: 'Shop' },
    { page: 'offers', label: 'Offers' },
    { page: 'contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-40 w-full shadow-lg shadow-black/30">
      {/* LEVEL 1: Marquee Promotional Announcement Bar */}
      <AnnouncementBar />

      <div className="w-full bg-plexivia-dark border-b border-plexivia-border">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* DESKTOP HEADER (Hidden on mobile/tablet < 1024px) */}
          <div className="hidden lg:grid grid-cols-3 items-center py-1">
            {/* LEFT: Profile & Search */}
            <div className="flex items-center gap-4 justify-start">
              <button
                id="desktop-header-profile"
                onClick={() => navigateTo('profile')}
                className={`p-2 transition-colors rounded-lg relative cursor-pointer ${
                  activePage === 'profile'
                    ? 'text-plexivia-cyan bg-plexivia-cyan/20'
                    : 'text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20'
                }`}
                aria-label={isLoggedIn ? 'My Profile' : 'Log In'}
                title={isLoggedIn ? 'My Profile' : 'Log In'}
              >
                {isLoggedIn && user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-6 h-6 rounded-full object-cover border border-plexivia-cyan"
                  />
                ) : isLoggedIn ? (
                  <div className="relative">
                    <User className="w-5 h-5" />
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-plexivia-green" />
                  </div>
                ) : (
                  <CircleUser className="w-5 h-5" />
                )}
              </button>

              <button
                id="desktop-header-search"
                onClick={() => setIsSearchOpen(true)}
                className="p-2 text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20 transition-colors rounded-lg cursor-pointer"
                aria-label="Search products"
                title="Search"
              >
                <Search className="w-5 h-5" />
              </button>
            </div>

            {/* CENTER: Plexivia Logo */}
            <div className="flex items-center justify-center">
              <PlexiviaLogo
                size="md"
                showTagline={false}
                onClick={() => navigateTo('home')}
              />
            </div>

            {/* RIGHT: Wishlist & Cart */}
            <div className="flex items-center gap-4 justify-end">
              <button
                id="desktop-header-wishlist"
                onClick={() => navigateTo('wishlist')}
                className={`p-2 transition-colors rounded-lg relative cursor-pointer ${
                  activePage === 'wishlist'
                    ? 'text-plexivia-cyan bg-plexivia-cyan/20'
                    : 'text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20'
                }`}
                aria-label="Wishlist"
                title="Wishlist"
              >
                <Heart className="w-5 h-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-plexivia-cyan text-plexivia-dark text-[10px] font-extrabold flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button
                id="desktop-header-cart"
                onClick={() => setIsCartOpen(true)}
                className="p-2 text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20 transition-colors rounded-lg relative cursor-pointer"
                aria-label="Shopping Cart"
                title="Shopping Cart"
              >
                <ShoppingCart className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-plexivia-cyan text-plexivia-dark text-[10px] font-extrabold flex items-center justify-center">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* MOBILE & TABLET HEADER (< 1024px) */}
          <div className="flex lg:hidden items-center justify-between py-1">
            {/* LEFT: Hamburger Menu */}
            <button
              id="mobile-header-hamburger"
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20 rounded-lg transition-colors cursor-pointer"
              aria-label="Open mobile menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* CENTER: Plexivia Logo */}
            <PlexiviaLogo
              size="sm"
              onClick={() => navigateTo('home')}
            />

            {/* RIGHT: Cart Icon */}
            <button
              id="mobile-header-cart"
              onClick={() => setIsCartOpen(true)}
              className="p-2 text-plexivia-green bg-plexivia-cyan/10 hover:text-plexivia-cyan hover:bg-plexivia-cyan/20 transition-colors rounded-lg relative cursor-pointer"
              aria-label="Open Cart"
            >
              <ShoppingCart className="w-6 h-6" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-plexivia-cyan text-plexivia-dark text-[10px] font-bold flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* LEVEL 3: Desktop Navigation Menu Bar (Distinct secondary surface #172C30) */}
      <div className="hidden lg:block w-full bg-plexivia-card border-b border-plexivia-border">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-center py-2.5">
          <nav className="flex items-center gap-8">
            {navLinks.map(({ page, label }) => {
              const isActive = activePage === page;
              if (page === 'shop') {
                return (
                  <div
                    key={page}
                    className="relative"
                    onMouseEnter={() => setIsShopMenuOpen(true)}
                    onMouseLeave={() => {
                      setIsShopMenuOpen(false);
                      setExpandedCat(null);
                    }}
                  >
                    <button
                      id="nav-link-shop"
                      onClick={() => navigateTo('shop', undefined, 'All')}
                      className={`text-sm font-medium transition-colors relative py-1 cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1 ${
                        isActive
                          ? 'text-plexivia-cyan font-semibold'
                          : 'text-plexivia-white hover:text-plexivia-cyan'
                      }`}
                    >
                      <span>{label}</span>
                      <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isShopMenuOpen ? 'rotate-180' : ''}`} />
                      {isActive && (
                        <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-plexivia-cyan rounded-full" />
                      )}
                    </button>

                    {isShopMenuOpen && (
                      <div className="absolute left-0 top-full pt-2 w-56 z-50">
                        <div className="bg-plexivia-dark border border-plexivia-border rounded-xl shadow-2xl py-2">
                          <button
                            onClick={() => {
                              navigateTo('shop', undefined, 'All');
                              setIsShopMenuOpen(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs font-semibold text-plexivia-green hover:bg-plexivia-surface transition-colors cursor-pointer"
                          >
                            All Products
                          </button>
                          {categories.map((cat) => {
                            const subs = cat.subcategories || [];
                            const hasSubs = subs.length > 0;
                            const isSubOpen = expandedCat === cat.id;
                            return (
                              <div key={cat.id}>
                                <div className="flex items-center justify-between hover:bg-plexivia-surface transition-colors">
                                  <button
                                    onClick={() => {
                                      navigateTo('shop', undefined, cat.name);
                                      setIsShopMenuOpen(false);
                                    }}
                                    className="flex-1 text-left px-4 py-2 text-xs text-plexivia-white hover:text-plexivia-cyan cursor-pointer"
                                  >
                                    {cat.name}
                                  </button>
                                  {hasSubs && (
                                    <button
                                      type="button"
                                      onClick={() => setExpandedCat(isSubOpen ? null : cat.id)}
                                      className="px-3 py-2 text-plexivia-muted hover:text-plexivia-cyan cursor-pointer"
                                      aria-label={`Toggle ${cat.name} subcategories`}
                                    >
                                      <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isSubOpen ? 'rotate-90' : ''}`} />
                                    </button>
                                  )}
                                </div>
                                {hasSubs && isSubOpen && (
                                  <div className="pl-4 bg-plexivia-surface/50 border-l border-plexivia-border ml-4 my-0.5">
                                    {subs.map((sub) => (
                                      <button
                                        key={sub.id}
                                        onClick={() => {
                                          navigateTo('shop', undefined, sub.name);
                                          setIsShopMenuOpen(false);
                                        }}
                                        className="w-full text-left px-3 py-1.5 text-[11px] text-plexivia-muted hover:text-plexivia-cyan cursor-pointer"
                                      >
                                        {sub.name}
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <button
                  key={page}
                  id={`nav-link-${page}`}
                  onClick={() => navigateTo(page)}
                  className={`text-sm font-medium transition-colors relative py-1 cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-plexivia-cyan font-semibold'
                      : 'text-plexivia-white hover:text-plexivia-cyan'
                  }`}
                >
                  <span>{label}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-plexivia-cyan rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile Drawer */}
      <MobileDrawer />
    </header>
  );
};
