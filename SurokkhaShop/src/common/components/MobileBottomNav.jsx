import React from 'react';
import { useStore } from '../store/useStore';
import { getSiteWhatsappUrl } from '../config/siteConfig';

// Renders the fixed mobile bottom navigation bar
const MobileBottomNav = () => {
  const currentView = useStore((state) => state.currentView);
  const navigateTo = useStore((state) => state.navigateTo);

  if (currentView === 'checkout' || currentView === 'product') return null;

  return (
    <div className="lock-gap-pad md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#12060b] border-t border-rose-950 shadow-[0_-4px_20px_rgba(0,0,0,0.35)] pb-safe">
      <div className="max-w-md mx-auto grid grid-cols-4 h-14">
        
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className={`flex flex-col items-center justify-center gap-0.5 w-full h-full transition-colors cursor-pointer select-none active:scale-95 ${
            currentView === 'home'
              ? 'text-white font-black'
              : 'text-white font-bold'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${currentView === 'home' ? 'bg-rose-600 text-white' : ''}`}>
            <svg className="w-5 h-5 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          </div>
          <span className="text-[11px] tracking-tight">Home</span>
        </button>

        {/* 2. Shop */}
        <button
          type="button"
          onClick={() => navigateTo('shop')}
          className={`flex flex-col items-center justify-center gap-0.5 w-full h-full transition-colors cursor-pointer select-none active:scale-95 ${
            currentView === 'shop'
              ? 'text-white font-black'
              : 'text-white font-bold'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${currentView === 'shop' ? 'bg-rose-600 text-white' : ''}`}>
            <svg className="w-5 h-5 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.67 0-1.19-.578-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
            </svg>
          </div>
          <span className="text-[11px] tracking-tight">Shop</span>
        </button>

        {/* 3. Offers */}
        <button
          type="button"
          onClick={() => navigateTo('combo')}
          className={`flex flex-col items-center justify-center gap-0.5 w-full h-full transition-colors cursor-pointer select-none active:scale-95 ${
            currentView === 'combo'
              ? 'text-white font-black'
              : 'text-white font-bold'
          }`}
        >
          <div className={`p-1 rounded-xl transition-all ${currentView === 'combo' ? 'bg-rose-600 text-white' : ''}`}>
            <svg className="w-5 h-5 stroke-[2.2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013.361-6.867 8.21 8.21 0 003 2.48z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1.401A3.75 3.75 0 0012 18z" />
            </svg>
          </div>
          <span className="text-[11px] tracking-tight flex items-center gap-0.5">
            <span>Offers</span>
            <span className="text-[9px]">🔥</span>
          </span>
        </button>


        {/* 4. WhatsApp */}
        <a
          href={getSiteWhatsappUrl()}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center justify-center gap-0.5 w-full h-full text-white font-bold transition-colors cursor-pointer select-none active:scale-95"
        >
          <div className="p-1 rounded-xl">
            <svg className="w-5 h-5 text-[#25D366]" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          </div>
          <span className="text-[11px] tracking-tight">WhatsApp</span>
        </a>

      </div>
    </div>
  );
};

export default MobileBottomNav;
