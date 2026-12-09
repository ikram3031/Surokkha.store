import React from 'react';
import {
  X,
  Search,
  Heart,
  User,
  LogIn,
  LogOut,
  Home,
  ShoppingBag,
  Sparkles,
  Phone,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { PlexiviaLogo } from '../common/PlexiviaLogo';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { PageView } from '../../types';

// Renders the mobile navigation drawer with search, menu links, bottom wishlist/auth icons, and WhatsApp CTA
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
  } = useStore();

  if (!isMobileMenuOpen) return null;

  // Navigates to a page and closes the mobile drawer
  const handleNav = (page: PageView) => {
    navigateTo(page);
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
    { page: 'shop', label: 'Shop', icon: <ShoppingBag className="w-4 h-4" /> },
    { page: 'offers', label: 'Offers', icon: <Sparkles className="w-4 h-4" /> },
    { page: 'contact', label: 'Contact', icon: <Phone className="w-4 h-4" /> },
  ];

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
        onClick={() => setIsMobileMenuOpen(false)}
        aria-hidden="true"
      />

      <div
        className="fixed inset-y-0 left-0 max-w-xs w-full bg-[#0C1618] border-r border-[#1E373D] px-5 py-3 flex flex-col justify-between shadow-2xl z-10 transition-transform duration-300"
        role="dialog"
        aria-modal="true"
        aria-label="Mobile Navigation Menu"
      >
        <div>
          <div className="flex items-center justify-between pb-2.5 border-b border-[#1E373D]">
            <PlexiviaLogo
              size="sm"
              onClick={() => {
                handleNav('home');
              }}
            />
            <button
              onClick={() => setIsMobileMenuOpen(false)}
              className="p-2 text-[#94AFB5] hover:text-[#F5F7F7] rounded-lg hover:bg-[#15272B] transition-colors cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="py-3 border-b border-[#1E373D]">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                setIsSearchOpen(true);
              }}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#122225] border border-[#1E373D] text-sm text-[#94AFB5] hover:text-[#58C1C3] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Search className="w-4 h-4 text-[#58C1C3]" />
                <span>Search Products</span>
              </span>
              <kbd className="text-[10px] bg-[#15272B] px-1.5 py-0.5 rounded border border-[#1E373D]">
                Search
              </kbd>
            </button>
          </div>

          <nav className="py-3 space-y-1">
            <span className="block px-3.5 text-[11px] font-semibold uppercase tracking-wider text-[#94AFB5]/70 mb-1.5">
              Menu Navigation
            </span>
            {navItems.map(({ page, label, icon }) => (
              <button
                key={page}
                onClick={() => handleNav(page)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer ${
                  activePage === page
                    ? 'bg-[#58C1C3]/15 text-[#58C1C3] border border-[#58C1C3]/30 font-semibold'
                    : 'text-[#94AFB5] hover:text-[#F5F7F7] hover:bg-[#122225]'
                }`}
              >
                {icon}
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-3 border-t border-[#1E373D] space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleNav('wishlist')}
              aria-label="Wishlist"
              title="Wishlist"
              className="relative flex items-center justify-center py-2.5 rounded-xl bg-[#122225] border border-[#1E373D] text-[#94AFB5] hover:text-[#58C1C3] hover:border-[#58C1C3]/40 transition-colors cursor-pointer"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-3 text-[10px] font-bold bg-[#97CC6F] text-[#0C1618] px-1.5 py-0.2 rounded-full">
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
                  className="flex items-center justify-center py-2.5 rounded-xl bg-[#122225] border border-[#1E373D] text-[#94AFB5] hover:text-[#58C1C3] hover:border-[#58C1C3]/40 transition-colors cursor-pointer"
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
                className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#97CC6F] hover:bg-[#82ba5a] text-[#0C1618] font-bold text-xs transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                <span>Log In</span>
              </button>
            )}
          </div>

          <WhatsAppButton size="md" label="Chat on WhatsApp" className="w-full" />
        </div>
      </div>
    </div>
  );
};
