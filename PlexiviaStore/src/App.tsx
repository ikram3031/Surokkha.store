import React, { useEffect, useRef } from 'react';
import { useStore } from './store/useStore';
import { Header } from './components/header/Header';
import { Footer } from './components/footer/Footer';
import { HomePage } from './components/home/HomePage';
import { ShopPage } from './components/pages/ShopPage';
import { ProductDetailsPage } from './components/pages/ProductDetailsPage';
import { OffersPage } from './components/pages/OffersPage';
import { ContactPage } from './components/pages/ContactPage';
import { WishlistPage } from './components/pages/WishlistPage';
import { CheckoutPage } from './components/pages/CheckoutPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { CartDrawer } from './components/cart/CartDrawer';
import { ProfileModal } from './components/auth/ProfileModal';
import { SearchModal } from './components/common/SearchModal';
import { Toast } from './components/common/Toast';
import { trackPageView } from './utils/analytics';

// Renders the root multi-tenant storefront application shell
const App: React.FC = () => {
  const { activePage, fetchProducts, fetchCategories, syncRouteFromLocation } = useStore();
  const isFirstMountRef = useRef(true);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  useEffect(() => {
    const handlePopState = () => {
      syncRouteFromLocation();
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [syncRouteFromLocation]);

  useEffect(() => {
    const isFirstMount = isFirstMountRef.current;
    isFirstMountRef.current = false;
    if (!isFirstMount) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    trackPageView(activePage, isFirstMount);
  }, [activePage]);

  return (
    <div className="min-h-screen bg-[var(--color-plexivia-surface)]/70 text-[var(--color-plexivia-white)] flex flex-col font-sans selection:bg-[var(--color-plexivia-cyan)]/30 selection:text-[var(--color-plexivia-cyan)]">
      <Toast />
      <Header />
      <main className="flex-1 w-full">
        {activePage === 'home' && <HomePage />}
        {activePage === 'shop' && <ShopPage />}
        {activePage === 'product-details' && <ProductDetailsPage />}
        {activePage === 'offers' && <OffersPage />}
        {activePage === 'contact' && <ContactPage />}
        {activePage === 'wishlist' && <WishlistPage />}
        {activePage === 'checkout' && <CheckoutPage />}
        {activePage === 'profile' && <ProfilePage />}
      </main>
      <Footer />
      <CartDrawer />
      <ProfileModal />
      <SearchModal />
    </div>
  );
};

export default App;
