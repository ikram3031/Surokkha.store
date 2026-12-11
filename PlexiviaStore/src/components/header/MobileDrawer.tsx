import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Search,
  Heart,
  User,
  LogIn,
  LogOut,
  Home,
  ShoppingCart,
  Sparkles,
  Phone,
  ChevronDown,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PlexiviaLogo } from '../common/PlexiviaLogo';
import { PageView } from '../../types';

// Renders the mobile navigation drawer with expandable Shop categories/subcategories and bottom wishlist/auth icons
export const MobileDrawer: React.FC = () => {
  const {
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    activePage,
    navigateTo,
    setIsSearchOpen,
    wishlist,
    isLoggedIn,
    logout,
    showNotification,
    categories,
  } = useStore();

  const [isShopExpanded, setIsShopExpanded] = useState(false);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMobileMenuOpen, setIsMobileMenuOpen]);

  // Navigates to a page and closes the mobile drawer
  const handleNav = (page: PageView, category?: string) => {
    navigateTo(page, undefined, category);
    setIsMobileMenuOpen(false);
  };

  // Logs the user out and closes the mobile drawer
  const handleLogout = () => {
    logout();
    setIsMobileMenuOpen(false);
    showNotification('Logged out successfully');
  };

  const navItems: Array<{ page: PageView; label: string; icon: React.ReactNode }> = [
    { page: 'home', label: 'Home', icon: <Home className="w-4 h-4" /> },
    { page: 'shop', label: 'Shop', icon: <ShoppingCart className="w-4 h-4" /> },
    { page: 'offers', label: 'Offers', icon: <Sparkles className="w-4 h-4" /> },
    { page: 'contact', label: 'Contact', icon: <Phone className="w-4 h-4" /> },
  ];

  return (
    <AnimatePresence>
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setIsMobileMenuOpen(false)}
            aria-hidden="true"
          />

          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 320, mass: 0.85 }}
            className="fixed inset-y-0 left-0 max-w-xs w-full bg-plexivia-dark border-r border-plexivia-border px-5 py-3 flex flex-col justify-between shadow-2xl z-10"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation Menu"
          >
        <div className="overflow-y-auto pr-1">
          <div className="flex items-center justify-between pb-2.5 border-b border-plexivia-border">
            <PlexiviaLogo
              size="sm"
              onClick={() => {
                handleNav('home');
              }}
            />
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 bg-[#DC143C] hover:bg-[#B91C1C] text-white rounded-lg transition-colors cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="py-3 border-b border-plexivia-border">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSearchOpen(true);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-plexivia-surface border border-plexivia-border text-sm text-plexivia-muted hover:text-plexivia-cyan transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-plexivia-cyan" />
                <span>Search Products</span>
              </span>
              <kbd className="text-[10px] bg-plexivia-card px-1.5 py-0.5 rounded border border-plexivia-border">
                Search
              </kbd>
            </button>
          </div>

          <nav className="py-3 space-y-1">
            <span className="block px-3.5 text-[11px] font-semibold uppercase tracking-wider text-plexivia-muted/70 mb-1.5">
              Menu Navigation
            </span>
            {navItems.map(({ page, label, icon }) => {
              if (page === 'shop') {
                return (
                  <div key={page}>
                    <div
                      className={`w-full flex items-center justify-between rounded-xl text-sm font-medium transition-all ${
                        activePage === 'shop'
                          ? 'bg-plexivia-cyan/15 text-plexivia-cyan border border-plexivia-cyan/30 font-semibold'
                          : 'text-plexivia-muted hover:text-plexivia-white hover:bg-plexivia-surface'
                      }`}
                    >
                      <button
                        onClick={() => handleNav('shop', 'All')}
                        className="flex-1 flex items-center gap-3 px-3.5 py-2.5 text-left cursor-pointer"
                      >
                        {icon}
                        <span>{label}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsShopExpanded((prev) => !prev)}
                        aria-label="Toggle shop categories"
                        className="px-3 py-2.5 text-plexivia-muted hover:text-plexivia-cyan cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-4 h-4 transition-transform ${isShopExpanded ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </div>

                    {isShopExpanded && (
                      <div className="mt-1 ml-4 pl-3 border-l border-plexivia-border space-y-0.5">
                        <button
                          onClick={() => handleNav('shop', 'All')}
                          className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-plexivia-green hover:bg-plexivia-surface transition-colors cursor-pointer"
                        >
                          All Products
                        </button>
                        {categories.map((cat) => {
                          const subs = cat.subcategories || [];
                          const hasSubs = subs.length > 0;
                          const isSubOpen = expandedCatId === cat.id;
                          return (
                            <div key={cat.id}>
                              <div className="flex items-center justify-between rounded-lg hover:bg-plexivia-surface transition-colors">
                                <button
                                  onClick={() => handleNav('shop', cat.name)}
                                  className="flex-1 text-left px-3 py-2 text-xs text-plexivia-white hover:text-plexivia-cyan cursor-pointer"
                                >
                                  {cat.name}
                                </button>
                                {hasSubs && (
                                  <button
                                    type="button"
                                    onClick={() => setExpandedCatId(isSubOpen ? null : cat.id)}
                                    aria-label={`Toggle ${cat.name} subcategories`}
                                    className="px-2.5 py-2 text-plexivia-muted hover:text-plexivia-cyan cursor-pointer"
                                  >
                                    <ChevronDown
                                      className={`w-3.5 h-3.5 transition-transform ${isSubOpen ? 'rotate-180' : ''}`}
                                    />
                                  </button>
                                )}
                              </div>
                              {hasSubs && isSubOpen && (
                                <div className="ml-3 pl-2.5 border-l border-plexivia-border/80 space-y-0.5 my-0.5">
                                  {subs.map((sub) => (
                                    <button
                                      key={sub.id}
                                      onClick={() => handleNav('shop', sub.name)}
                                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] text-plexivia-muted hover:text-plexivia-cyan hover:bg-plexivia-surface cursor-pointer"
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
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={page}
                  onClick={() => handleNav(page)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                    activePage === page
                      ? 'bg-plexivia-cyan/15 text-plexivia-cyan border border-plexivia-cyan/30 font-semibold'
                      : 'text-plexivia-muted hover:text-plexivia-white hover:bg-plexivia-surface'
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-3 border-t border-plexivia-border">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleNav('wishlist')}
              aria-label="Wishlist"
              title="Wishlist"
              className="relative flex items-center justify-center py-2.5 rounded-xl bg-plexivia-cyan hover:bg-plexivia-cyan text-plexivia-dark transition-colors cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-3 text-[10px] font-bold bg-plexivia-dark text-plexivia-green px-1.5 py-0.2 rounded-full">
                  {wishlist.length}
                </span>
              )}
            </button>

            {isLoggedIn ? (
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  onClick={() => handleNav('profile')}
                  aria-label="My Profile"
                  title="My Profile"
                  className="flex items-center justify-center py-2.5 rounded-xl bg-plexivia-surface border border-plexivia-border text-plexivia-muted hover:text-plexivia-cyan hover:border-plexivia-cyan/40 transition-colors cursor-pointer"
                >
                  <User className="w-5 h-5" />
                </button>
                <button
                  onClick={handleLogout}
                  aria-label="Log Out"
                  title="Log Out"
                  className="flex items-center justify-center py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleNav('profile')}
                aria-label="Log In"
                title="Log In"
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-plexivia-green hover:bg-plexivia-green text-plexivia-dark font-bold text-xs transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Log In</span>
              </button>
            )}
          </div>
        </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
