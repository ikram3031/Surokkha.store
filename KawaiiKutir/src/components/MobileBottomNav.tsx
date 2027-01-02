import React from 'react';
import { Home, User, Search, Heart, ShoppingCart } from 'lucide-react';
import { useStore } from '../store/useStore';

export const MobileBottomNav: React.FC = () => {
  const {
    activePage,
    setActivePage,
    setActiveCategory,
    setIsCartOpen,
    setIsWishlistOpen,
    setIsSearchOpen,
    setSelectedProduct,
    openProfile,
    openAuthModal,
    getCurrentMember,
    getCartItemCount,
    wishlist,
  } = useStore();

  const cartCount = getCartItemCount();
  const currentMember = getCurrentMember();

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-pink-100 shadow-lg px-2 py-1.5 safe-area-pb">
      <div className="grid grid-cols-5 items-center justify-items-center text-center">
        {/* Home */}
        <button
          onClick={() => {
            setSelectedProduct(null);
            setActivePage('home');
            setActiveCategory('all');
            scrollToTop();
          }}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-colors ${
            activePage === 'home' ? 'text-pink-600 font-bold' : 'text-gray-500 hover:text-pink-500'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">Home</span>
        </button>

        {/* Saved / Wishlist */}
        <button
          onClick={() => setIsWishlistOpen(true)}
          className="relative flex flex-col items-center justify-center py-1 px-2 rounded-xl text-gray-500 hover:text-pink-500 transition-colors"
        >
          <Heart className="w-5 h-5 mb-0.5" />
          {wishlist.length > 0 && (
            <span className="absolute top-1 right-3 w-4 h-4 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
              {wishlist.length}
            </span>
          )}
          <span className="text-[10px]">Saved</span>
        </button>

        {/* Search */}
        <button
          onClick={() => setIsSearchOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2 rounded-xl text-gray-500 hover:text-pink-500 transition-colors"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-r from-pink-400 to-rose-400 text-white flex items-center justify-center shadow-md -mt-4 transform hover:scale-105 transition-transform">
            <Search className="w-4 h-4" />
          </div>
          <span className="text-[10px] text-pink-500 font-medium">Search</span>
        </button>

        {/* Cart */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="relative flex flex-col items-center justify-center py-1 px-2 rounded-xl text-gray-500 hover:text-pink-500 transition-colors"
        >
          <ShoppingCart className="w-5 h-5 mb-0.5" />
          {cartCount > 0 && (
            <span className="absolute top-1 right-3 w-4.5 h-4.5 bg-pink-600 text-white text-[9px] font-black rounded-full flex items-center justify-center animate-bounce">
              {cartCount}
            </span>
          )}
          <span className="text-[10px]">Cart</span>
        </button>

        {/* Account / Profile */}
        <button
          onClick={() => {
            if (currentMember) {
              openProfile('info');
            } else {
              openAuthModal('login');
            }
          }}
          className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-colors ${
            activePage === 'profile' ? 'text-pink-600 font-bold' : 'text-gray-500 hover:text-pink-500'
          }`}
        >
          <User className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">{currentMember ? 'Profile' : 'Login'}</span>
        </button>
      </div>
    </nav>
  );
};
