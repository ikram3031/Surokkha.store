import React, { useEffect } from 'react';
import NotFoundView from './views/NotFoundView';
import { useStore, parseRouteFromLocation } from './store/useStore';
import { trackSitePage } from './utils/analytics';
import Navbar from './components/SurokkhaNavbar';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import Toast from './components/Toast';
import FloatingCart from './components/FloatingCart';
import MobileBottomNav from './components/MobileBottomNav';
import CartDrawer from './components/CartDrawer';
import SeoHead from './components/SeoHead';

import HomeView from './views/HomeView';
import ShopView from './views/ShopView';
import ProductDetailView from './views/ProductDetailView';
import ComboView from './views/ComboView';
import CheckoutView from './views/CheckoutView';
import ConfirmationView from './views/ConfirmationView';
import TermsView from './views/TermsView';
import PrivacyView from './views/PrivacyView';
import RefundView from './views/RefundView';
import FaqView from './views/FaqView';
import ContactView from './views/ContactView';
import AccountView from './views/AccountView';

export default function App() {
  const currentView = useStore((state) => state.currentView);
  const fetchProducts = useStore((state) => state.fetchProducts);
  const fetchCategories = useStore((state) => state.fetchCategories);
  const fetchPopularity = useStore((state) => state.fetchPopularity);
  const navigateTo = useStore((state) => state.navigateTo);
  const openCartDrawer = useStore((state) => state.openCartDrawer);

  useEffect(() => {
    if (fetchCategories) fetchCategories();
    if (fetchPopularity) fetchPopularity();
    const initial = parseRouteFromLocation();
    trackSitePage(initial.view);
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
    <div className="min-h-screen flex flex-col bg-white antialiased text-slate-800 pb-14 md:pb-0">
      <SeoHead />
      <Navbar />

      <main id="appContent" className="flex-grow">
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
