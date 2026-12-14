import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import heroMobileBg from '../views/combo-offer/box-flatlay.jpg';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'https://api.surokkha.shop';

const HeroSlider = () => {
  const [videoError, setVideoError] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches);
  const videoRef = useRef(null);

  const navigateTo = useStore((state) => state.navigateTo);
  const openProduct = useStore((state) => state.openProduct);
  const products = useStore((state) => state.products);
  const { t, isBn, formatPrice, formatNumber } = useTranslation();

  const HERO_COMBO_SLUG = 'all-in-one-special';
  const HERO_COMBO_ID = '6b075281a2c614dfac4fc573';
  const comboProd = products[HERO_COMBO_SLUG] || Object.values(products).find((p) => String(p?._id || p?.id) === HERO_COMBO_ID) || null;

  const comboKey = comboProd?.slug || HERO_COMBO_SLUG;
  const comboPrice = comboProd ? (comboProd.offerPrice || comboProd.price) : null;
  const regularPrice = Number(comboProd?.regularPrice) || 0;
  const discountPct = regularPrice > comboPrice ? Math.round(((regularPrice - comboPrice) / regularPrice) * 100) : 0;

  const handleComboCta = () => {
    openProduct(comboKey);
  };

  const videoUrl = `${API_BASE_URL}/uploads/assets/promo-video.mp4`;

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  useEffect(() => {
    if (!isMobile && videoRef.current) {
      videoRef.current.defaultMuted = true;
      videoRef.current.muted = true;
      const playPromise = videoRef.current.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {});
      }
    }
  }, [isMobile]);

  return (
    <section className={`w-full relative overflow-hidden ${
      'bg-gradient-to-br from-[#200b14] via-[#12060b] to-[#200b14] text-white border-b border-rose-950/80'
    } select-none min-h-[70vh] sm:min-h-[80vh] flex flex-col justify-center`}>
      <div className="relative w-full overflow-hidden flex-1 flex flex-col justify-center">
        
        <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none">
          {isMobile || videoError ? (
            <img
              src={heroMobileBg}
              alt=""
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-center scale-105 opacity-85"
            />
          ) : (
            <video
              ref={videoRef}
              src={videoUrl}
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              onError={() => setVideoError(true)}
              className="w-full h-full object-cover object-center scale-105 opacity-85 transition-opacity duration-1000"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/70 to-black/60 z-10" />
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[250px] bg-rose-600/15 blur-3xl pointer-events-none z-10" />
          <div className="absolute -bottom-10 right-10 w-60 h-60 bg-amber-500/10 blur-3xl pointer-events-none z-10" />
        </div>

        <div className="relative z-20 px-4 sm:px-8 md:px-12 py-10 sm:py-20 md:py-24 text-center max-w-4xl mx-auto flex flex-col items-center justify-center flex-1">
          
          <h1 className="text-[32px] sm:text-5xl md:text-6xl lg:text-[60px] font-heading font-extrabold tracking-tight leading-snug md:leading-tight mb-3 sm:mb-4 max-w-3xl text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
            {isBn ? 'প্রিমিয়াম কোয়ালিটি' : 'Premium Quality'}
            <br />
            {isBn ? 'সারা দেশে দ্রুত ডেলিভারি' : 'Fast Delivery Nationwide'}
          </h1>

          <p className="text-lg sm:text-xl md:text-2xl max-w-2xl mx-auto leading-relaxed mt-6 mb-2 sm:mb-3 text-white font-semibold drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {isBn ? '৬টি ভ্যারিয়েন্টের ৩০ পিস কম্বো প্যাক নিন' : 'Get the 30-piece combo pack of 6 variants'}
          </p>

          {comboPrice && (
            <div className="flex items-center justify-center flex-wrap gap-x-3 gap-y-1 mb-6 sm:mb-8 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
              <span className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-amber-300">
                {isBn ? `মাত্র ${formatPrice(comboPrice)}` : `Only ${formatPrice(comboPrice)}`}
              </span>
              {regularPrice > comboPrice && (
                <span className="flex items-center gap-2">
                  <span className="text-lg sm:text-2xl text-white line-through">{formatPrice(regularPrice)}</span>
                  <span className="text-xs sm:text-sm font-bold bg-rose-600 text-white px-2 py-0.5 rounded-md">
                    {isBn ? `${formatNumber(discountPct)}% ছাড়` : `${discountPct}% OFF`}
                  </span>
                </span>
              )}
            </div>
          )}

          <div className="flex flex-row items-center justify-center gap-2.5 sm:gap-4 pt-10 sm:pt-0 w-full sm:w-auto max-w-md sm:max-w-none mx-auto">
            <button
              type="button"
              onClick={handleComboCta}
              aria-label={isBn ? '🔥 ৬ ভ্যারিয়েন্ট কম্বো' : '🔥 6-Variant Combo'}
              className="flex-1 sm:flex-none sm:w-64 md:w-72 bg-gradient-to-r from-[#F43F5E] via-[#E11D48] to-[#BE123C] hover:from-[#FB7185] hover:to-[#9F1239] text-white font-bold text-sm sm:text-base px-3 sm:px-6 py-3.5 sm:py-4 rounded-2xl shadow-2xl hover:shadow-rose-600/50 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 border border-rose-400/50 text-center animate-whatsapp-vibrate ring-2 ring-rose-500/40"
            >
              <span>{isBn ? '🔥 ৬ ভ্যারিয়েন্ট কম্বো' : '🔥 6-Variant Combo'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo('shop')}
              aria-label={t('hero.shop_btn', 'সকল প্রোডাক্ট')}
              className="flex-1 sm:flex-none sm:w-64 md:w-72 font-bold text-sm sm:text-base px-3 sm:px-6 py-3.5 sm:py-4 rounded-2xl shadow-lg backdrop-blur-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-95 text-center bg-black/50 hover:bg-rose-950/40 text-rose-100 hover:text-white border-2 border-rose-500/70 hover:border-rose-400"
            >
              <span>{t('hero.shop_btn', 'সকল প্রোডাক্ট')}</span>
            </button>
          </div>

        </div>
      </div>
    </section>
  );
};

export default HeroSlider;
