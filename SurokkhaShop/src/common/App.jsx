import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useStore, parseRouteFromLocation } from './store/useStore';
import { trackPageView } from './utils/analytics';
import Navbar from './components/SurokkhaNavbar';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import Toast from './components/Toast';
import FloatingCart from './components/FloatingCart';
import MobileBottomNav from './components/MobileBottomNav';
import CartDrawer from './components/CartDrawer';
import SeoHead from './components/SeoHead';
import PageLoader from './components/PageLoader';

import HomeView from './views/HomeView';

const ShopView = lazy(() => import('./views/ShopView'));
const ProductDetailView = lazy(() => import('./views/ProductDetailView'));
const ComboView = lazy(() => import('./views/ComboView'));
const CheckoutView = lazy(() => import('./views/CheckoutView'));
const ConfirmationView = lazy(() => import('./views/ConfirmationView'));
const TermsView = lazy(() => import('./views/TermsView'));
const PrivacyView = lazy(() => import('./views/PrivacyView'));
const RefundView = lazy(() => import('./views/RefundView'));
const FaqView = lazy(() => import('./views/FaqView'));
const ContactView = lazy(() => import('./views/ContactView'));
const AccountView = lazy(() => import('./views/AccountView'));
const NotFoundView = lazy(() => import('./views/NotFoundView'));

export default function App() {
  const currentView = useStore((state) => state.currentView);
  const shopCategory = useStore((state) => state.shopCategory);
  const selectedProductSlug = useStore((state) => state.selectedProductSlug);
  const hasFetchedAllProducts = useStore((state) => state.hasFetchedAllProducts);
  const [minTimerDone, setMinTimerDone] = useState(false);
  const [safetyDone, setSafetyDone] = useState(false);
  const routeKey = `${currentView}:${shopCategory || ''}:${selectedProductSlug || ''}`;

  useEffect(() => {
    setMinTimerDone(false);
    setSafetyDone(false);
    const minTimer = setTimeout(() => setMinTimerDone(true), 500);
    const safetyTimer = setTimeout(() => setSafetyDone(true), 3000);
    return () => {
      clearTimeout(minTimer);
      clearTimeout(safetyTimer);
    };
  }, [routeKey]);

  const routeLoading = !minTimerDone || (!hasFetchedAllProducts && !safetyDone);
  const fetchProducts = useStore((state) => state.fetchProducts);
  const fetchCategories = useStore((state) => state.fetchCategories);
  const fetchPopularity = useStore((state) => state.fetchPopularity);
  const navigateTo = useStore((state) => state.navigateTo);
  const openCartDrawer = useStore((state) => state.openCartDrawer);

  useEffect(() => {
    if (fetchCategories) fetchCategories();
    if (fetchPopularity) fetchPopularity();
    const initial = parseRouteFromLocation();
    trackPageView(initial.view, typeof window !== 'undefined' ? window.location.pathname : '/');
    // /item/:slug and /items are served by the product and shop views, so the initial route has to be applied
    if (initial.view === 'item' || initial.view === 'items') navigateTo(initial.view, initial.slug, true);
    if (initial.openCart) {
      openCartDrawer();
    }
  }, [fetchCategories, openCartDrawer, navigateTo]);

  useEffect(() => {
    const state = useStore.getState();
    if (!state.hasFetchedAllProducts) {
      fetchProducts();
    }
  }, [fetchProducts]);

  // Sync state when user clicks browser Back/Forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const { view, slug, openCart } = parseRouteFromLocation();
      navigateTo(view, slug, true);
      if (openCart) {
        openCartDrawer();
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [navigateTo, openCartDrawer]);

  return (
    <div className={`min-h-screen flex flex-col antialiased ${currentView === 'checkout' ? 'bg-[#110d0f] pb-0' : 'bg-page text-slate-800 pb-14 md:pb-0'}`}>
      <SeoHead />
      <Navbar />
      <PageLoader visible={routeLoading} />

      <main id="appContent" className="flex-grow">
        <div key={routeKey} className="animate-page-enter">
          <Suspense fallback={<PageLoader />}>
          {currentView === 'home' && <HomeView />}
          {currentView === 'shop' && <ShopView />}
          {currentView === 'product' && <ProductDetailView />}
          {currentView === 'combo' && <ComboView />}
          {currentView === 'checkout' && <CheckoutView />}
          {currentView === 'confirmation' && <ConfirmationView />}
          {currentView === 'terms' && <TermsView />}
          {currentView === 'privacy' && <PrivacyView />}
          {currentView === 'refund' && <RefundView />}
          {currentView === 'faq' && <FaqView />}
          {currentView === 'contact' && <ContactView />}
          {currentView === 'account' && <AccountView />}
          {currentView === 'notfound' && <NotFoundView />}
          </Suspense>
        </div>
      </main>

      <Footer />
      <FloatingWhatsApp />
      <FloatingCart />
      <MobileBottomNav />
      <Toast />
      
      {/* Interactive Slide-Over Cart Drawer */}
      <CartDrawer />
    </div>
  );
}
