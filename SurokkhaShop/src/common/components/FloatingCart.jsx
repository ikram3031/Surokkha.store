import React from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';

export default function FloatingCart() {
  const navigateTo = useStore((state) => state.navigateTo);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const isCartDrawerOpen = useStore((state) => state.isCartDrawerOpen);
  const currentView = useStore((state) => state.currentView);
  const getCartTotals = useStore((state) => state.getCartTotals);
  const { isBn } = useTranslation();
  const totals = getCartTotals();

  if (isCartDrawerOpen || currentView === 'checkout' || currentView === 'confirmation' || totals.itemCount <= 0) {
    return null;
  }

  const formatPrice = (val) => {
    const num = Number(val) || 0;
    if (isBn) {
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return '৳' + String(num).replace(/[0-9]/g, (d) => bnDigits[d]);
    }
    return `৳${num}`;
  };

  return (
    <div id="floatingCartContainer" className="lock-gap-shift hidden sm:block fixed bottom-5 right-5 z-40 animate-fade-in">
        <button
          onClick={openCartDrawer}
          aria-label="Open Shopping Cart"
          className="group relative flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-black via-[#4a0e1a] to-[#7f1d2d] hover:from-[#120408] hover:via-[#5e1222] hover:to-[#991b33] text-white px-3.5 py-2.5 rounded-2xl shadow-xl hover:shadow-2xl transition transform hover:-translate-y-0.5 active:translate-y-0 border border-[#991b33]/50 focus:outline-none cursor-pointer min-w-[68px]"
        >
          <div className="relative">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <span className="absolute -top-2 -right-2.5 bg-slate-950 text-white text-[10px] font-black min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-md border border-white/70">
              {totals.itemCount}
            </span>
          </div>
          <span className="text-[11px] font-extrabold text-white font-mono leading-none">
            {formatPrice(totals.subtotal)}
          </span>
        </button>
      </div>
  );
}
