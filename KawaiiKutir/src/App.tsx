import React, { useEffect } from 'react';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { CategoryBar } from './components/CategoryBar';
import { ProductGrid } from './components/ProductGrid';
import { CustomerReviews } from './components/CustomerReviews';
import { ProductDetailPage } from './components/ProductDetailPage';
import { ProfilePage } from './components/ProfilePage';
import { AuthModal } from './components/AuthModal';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { SearchModal } from './components/SearchModal';
import { CheckoutModal } from './components/CheckoutModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { Footer } from './components/Footer';
import { useStore } from './store/useStore';
import { useSiteConfig } from './context/SiteConfigContext';

export default function App() {
  const { products } = useSiteConfig();
  const activePage = useStore((s) => s.activePage);
  const setActivePage = useStore((s) => s.setActivePage);
  const selectedProduct = useStore((s) => s.selectedProduct);
  const setSelectedProduct = useStore((s) => s.setSelectedProduct);

  // Sync URL query param on initial load and browser back/forward navigation
  useEffect(() => {
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const productId = params.get('product');
      const pageParam = params.get('page');

      if (productId) {
        const found = products.find((p) => p.id === productId) || null;
        setSelectedProduct(found);
      } else if (pageParam === 'profile') {
        setSelectedProduct(null);
        setActivePage('profile');
      } else {
        setSelectedProduct(null);
        setActivePage('home');
      }
    };

    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, [products, setSelectedProduct, setActivePage]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const currentProduct = params.get('product');
    const currentPage = params.get('page');

    if (activePage === 'product' && selectedProduct) {
      if (currentProduct !== selectedProduct.id || currentPage) {
        params.delete('page');
        params.set('product', selectedProduct.id);
        window.history.pushState({ productId: selectedProduct.id }, '', `?${params.toString()}`);
      }
    } else if (activePage === 'profile') {
      if (currentPage !== 'profile' || currentProduct) {
        params.delete('product');
        params.set('page', 'profile');
        window.history.pushState({ page: 'profile' }, '', `?${params.toString()}`);
      }
    } else {
      if (currentProduct || currentPage) {
        params.delete('product');
        params.delete('page');
        const nextUrl = params.toString() ? `?${params.toString()}` : window.location.pathname;
        window.history.pushState({}, '', nextUrl);
      }
    }
  }, [activePage, selectedProduct]);

  return (
    <div
      className="min-h-screen font-sans antialiased selection:bg-[var(--kk-accent)]/30 selection:text-[var(--kk-primary)] flex flex-col"
      style={{ backgroundColor: 'var(--kk-bg)', color: 'var(--kk-text)' }}
    >
      {/* Navigation Header */}
      <Header />

      {activePage === 'product' && selectedProduct ? (
        <main className="flex-1">
          <ProductDetailPage />
        </main>
      ) : activePage === 'profile' ? (
        <main className="flex-1">
          <ProfilePage />
        </main>
      ) : (
        <>
          {/* Hero Promotional Banner */}
          <HeroBanner />

          {/* Category Pills Bar */}
          <CategoryBar />

          {/* Main Content Product Catalog */}
          <main className="flex-1">
            <ProductGrid />
          </main>

          {/* Customer Reviews & Social Proof */}
          <CustomerReviews />
        </>
      )}

      {/* Footer */}
      <Footer />

      {/* Drawers & Modals */}
      <AuthModal />
      <CartDrawer />
      <WishlistDrawer />
      <SearchModal />
      <CheckoutModal />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav />
    </div>
  );
}
