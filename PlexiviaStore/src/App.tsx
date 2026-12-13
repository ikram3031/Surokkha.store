import React, { Suspense, lazy, useEffect } from 'react';
import { useStore } from './store/useStore';
import { Header } from './components/header/Header';
import { Footer } from './components/footer/Footer';
import { HomePage } from './components/home/HomePage';
import { ShopPage } from './components/pages/ShopPage';
import { ProductDetailsPage } from './components/pages/ProductDetailsPage';
import { OffersPage } from './components/pages/OffersPage';
import { SpecialOfferPage } from './components/pages/SpecialOfferPage';
import { ContactPage } from './components/pages/ContactPage';
import { WishlistPage } from './components/pages/WishlistPage';
import { CheckoutPage } from './components/pages/CheckoutPage';
import { ProfilePage } from './components/pages/ProfilePage';
import { CartDrawer } from './components/cart/CartDrawer';
import { ProfileModal } from './components/auth/ProfileModal';
import { SearchModal } from './components/common/SearchModal';
import { Toast } from './components/common/Toast';
import { trackPageView } from './utils/analytics';

const OfferLandingPage = lazy(() => import('./offer-landing/OfferLandingPage'));
const ComboOfferLandingPage = lazy(() => import('./combo-offer-landing/ComboOfferLandingPage'));

// Renders the root multi-tenant storefront application shell
const App: React.FC = () => {
  const { activePage, navigateTo, fetchProducts, fetchCategories } = useStore();

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, [fetchProducts, fetchCategories]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/\/+$/, '').toLowerCase();
      const nextPage =
        path === '/offer'
          ? 'offer'
          : path === '/combo-offer'
            ? 'combo-offer'
            : path === '/special-offer'
              ? 'special-offer'
              : 'home';
      if (useStore.getState().activePage !== nextPage) {
        navigateTo(nextPage);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigateTo]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    trackPageView(activePage);
  }, [activePage]);

  if (activePage === 'offer') {
    return (
      <div className="min-h-screen w-full">
        <Toast />
        <Suspense fallback={null}>
          <OfferLandingPage />
        </Suspense>
      </div>
    );
  }

  if (activePage === 'combo-offer') {
    return (
      <div className="min-h-screen w-full">
        <Toast />
        <Suspense fallback={null}>
          <ComboOfferLandingPage />
        </Suspense>
      </div>
    );
  }

  if (activePage === 'special-offer') {
    return (
      <div className="min-h-screen w-full">
        <Toast />
        <SpecialOfferPage />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-plexivia-surface)] text-[var(--color-plexivia-white)] flex flex-col font-sans selection:bg-[var(--color-plexivia-cyan)]/30 selection:text-[var(--color-plexivia-cyan)]">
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
