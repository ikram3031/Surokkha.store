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
    <>
      {/* Mobile Sticky Bottom Floating Cart Bar */}
      <div className="lock-gap-shift sm:hidden fixed bottom-16 inset-x-3 z-40 animate-fade-in">
        <div className="bg-slate-900/95 backdrop-blur-md text-white p-2.5 px-4 rounded-2xl shadow-2xl border border-slate-700/80 flex items-center justify-between gap-3">
          <div 
            onClick={openCartDrawer}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <div className="relative">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center text-white shadow-xs">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <span className="absolute -top-1.5 -right-1.5 bg-rose-400 text-slate-950 text-[10px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-xs">
                {totals.itemCount}
              </span>
            </div>
            <div>
              <div className="text-[11px] text-slate-300">
                {isBn ? `${totals.itemCount}টি আইটেম` : `${totals.itemCount} items`}
              </div>
              <div className="flex items-baseline gap-1 flex-wrap text-sm font-extrabold text-white font-heading">
                <span>{formatPrice(totals.subtotal)}</span>
                <span
                  className={`text-[10px] font-medium ${totals.isFreeDelivery ? 'text-emerald-300' : 'text-slate-300'}`}
                  style={isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : undefined}
                >
                  {totals.isFreeDelivery
                    ? (isBn ? '+ ফ্রি ডেলিভারি' : '+ Free delivery')
                    : (isBn ? '+ ডেলিভারি চার্জ' : '+ Delivery charge')}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openCartDrawer}
              className="text-xs font-semibold text-slate-300 hover:text-white px-2.5 py-2 rounded-xl transition cursor-pointer"
            >
              {isBn ? 'কার্ট' : 'Cart'}
            </button>
            <button
              type="button"
              onClick={() => navigateTo('checkout')}
              className="bg-gradient-to-r from-brand-600 via-rose-600 to-brand-700 hover:from-brand-700 hover:to-brand-800 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-md transition active:scale-98 cursor-pointer flex items-center gap-1"
            >
              <span>{isBn ? 'অর্ডার করুন' : 'Checkout'}</span>
              <span>→</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop Floating Cart Pill (Bottom Right) */}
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
    </>
  );
}
