import React from 'react';
import { useStore, getFeaturedCombo } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductArtwork from './ProductArtwork';

export default function PromoComboBanner() {
  const buyNowDirect = useStore((state) => state.buyNowDirect);
  const addToCart = useStore((state) => state.addToCart);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const products = useStore((state) => state.products);
  const { isBn, formatPrice, formatNumber, getLocalizedName } = useTranslation();

  const isActiveProd = (p) => Boolean(p && p.isActive !== false && !p.isOutOfStock && p.stockStatus !== 'outofstock' && p.stockStatus !== 'out_of_stock' && p.stockAmount !== 0);
  const ultimate30 = products['ultimate-30'] || Object.values(products).find((p) => isActiveProd(p) && /3-in-1/i.test(`${p.slug || ''} ${p.name || ''}`) && /30/.test(`${p.slug || ''} ${p.name || ''}`));
  const activeCombo = (isActiveProd(ultimate30) ? ultimate30 : null) || getFeaturedCombo(products);

  const comboKey = activeCombo?.slug || activeCombo?.id || 'ultimate-30';
  const comboProd = activeCombo || products[comboKey];

  if (!comboProd || comboProd.isActive === false || comboProd.isOutOfStock || comboProd.stockStatus === 'outofstock' || comboProd.stockStatus === 'out_of_stock' || comboProd.stockAmount === 0) {
    return null;
  }
  const isOutOfStock = false;


  const currentOfferPrice = Number(comboProd.offerPrice || comboProd.price || 0);
  const currentRegularPrice = Number(comboProd.regularPrice || currentOfferPrice);
  const savingsAmount = currentRegularPrice > currentOfferPrice ? currentRegularPrice - currentOfferPrice : 0;
  const savingsPercent = currentRegularPrice > 0 ? Math.round((savingsAmount / currentRegularPrice) * 100) : 0;

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    buyNowDirect(comboKey);
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(comboKey, 1, true);
    openCartDrawer();
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-[#1c0612] via-[#2c091b] to-[#13030b] border-2 border-brand-500/50 shadow-2xl p-3.5 sm:p-6 md:p-8 text-white">
        
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-rose-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
        
        <div className="absolute inset-0 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none opacity-60" />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-center">
          
          <div className="lg:col-span-6 flex flex-col items-center justify-center">
            <div
              onClick={() => !isOutOfStock && buyNowDirect(comboKey)}
              className="w-full max-w-sm rounded-3xl overflow-hidden bg-slate-900/90 border border-amber-400/50 shadow-2xl p-2 cursor-pointer transition-transform duration-300 hover:scale-[1.02]"
            >
              <ProductArtwork
                productKey={comboProd}
                customImageUrl={comboProd?.featuredImage || comboProd?.featured_image || comboProd?.imageUrl || comboProd?.image_url || (Array.isArray(comboProd?.images) && comboProd.images[0]) || null}
                sizeClass="w-full aspect-square"
                imgClassName="w-full h-full object-cover object-center rounded-2xl"
              />
            </div>
          </div>

          {/* Right Column: Promotional Copy, Price & Sales CTAs */}
          <div className="lg:col-span-6 space-y-4 text-left">
            
            {isOutOfStock ? (
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-700 text-white font-black text-xs uppercase tracking-wider shadow-md">
                <span>🚫</span>
                <span>{isBn ? 'বর্তমানে আউট অব স্টক' : 'Currently Out of Stock'}</span>
              </div>
            ) : null}

            {/* Headline */}
            <h2 className="text-xl sm:text-3xl md:text-4xl font-heading font-extrabold text-white leading-snug text-center">
              {isBn ? (
                <>
                  ৩ ধরনের ১০ পিস করে, মোট ৩০ পিস
                  <br />
                  মাত্র <span className="text-amber-400 underline decoration-amber-400/80 underline-offset-6">৳{formatNumber(currentOfferPrice)}</span> টাকায়
                </>
              ) : (
                <>
                  3 variants × 10 pcs each, total 30 pcs
                  <br />
                  Only <span className="text-amber-400 underline decoration-amber-400/80 underline-offset-6">৳{formatNumber(currentOfferPrice)}</span>
                </>
              )}
            </h2>

            {/* Detailed Price & Savings Display Box */}
            <div className="bg-slate-900/80 rounded-2xl p-4 border border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-[11px] text-rose-300 font-bold uppercase tracking-wider mb-0.5">
                  {isOutOfStock ? (isBn ? 'মূল্য (স্টক শেষ)' : 'Price (Out of Stock)') : (isBn ? 'কম্বো অফার মূল্য' : 'Combo Special Price')}
                </div>
                <div className="flex items-baseline gap-2.5">
                  <span className={`text-3xl sm:text-4xl font-black font-heading ${isOutOfStock ? 'text-slate-400' : 'text-amber-400'}`}>
                    {formatPrice(currentOfferPrice)}
                  </span>
                  {currentRegularPrice > currentOfferPrice && (
                    <span className="text-sm sm:text-base text-slate-400 line-through">
                      {formatPrice(currentRegularPrice)}
                    </span>
                  )}
                </div>
              </div>

              {/* Savings Callout */}
              {isOutOfStock ? (
                <div className="text-right">
                  <div className="inline-block bg-rose-600 text-white font-black text-xs sm:text-sm px-3 py-1 rounded-xl shadow-md">
                    {isBn ? 'স্টক শেষ' : 'Out of Stock'}
                  </div>
                </div>
              ) : savingsAmount > 0 ? (
                <div className="text-right">
                  <div className="inline-block bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 font-black text-xs sm:text-sm px-3 py-1 rounded-xl shadow-md">
                    {isBn ? `নগদ ৳${formatNumber(savingsAmount)} সাশ্রয় (${formatNumber(savingsPercent)}% ছাড়)` : `Save ৳${savingsAmount} (${savingsPercent}% OFF)`}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {isBn ? `রেগুলার: ৳${formatNumber(currentRegularPrice)}` : `Regular: ৳${currentRegularPrice}`}
                  </div>
                </div>
              ) : null}
            </div>

            {/* Action Buttons: 1-Click Buy Now & Add to Cart */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {/* Primary 1-Click Order Button */}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                className={`w-full font-extrabold text-sm sm:text-base py-3.5 px-5 rounded-2xl transition flex items-center justify-center gap-2 ${
                  isOutOfStock
                    ? 'bg-slate-700 text-slate-400 cursor-not-allowed border border-slate-600 shadow-none'
                    : 'bg-gradient-to-r from-rose-600 via-brand-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white shadow-xl hover:shadow-rose-600/30 active:scale-98 cursor-pointer border border-rose-400/40'
                }`}
              >
                <span>{isOutOfStock ? '🚫' : '⚡'}</span>
                <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'অর্ডার করুন' : 'Order Now')}</span>
              </button>

              {/* Secondary Add to Cart Button */}
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`w-full font-bold text-xs sm:text-sm py-3.5 px-5 rounded-2xl border transition flex items-center justify-center gap-2 ${
                  isOutOfStock
                    ? 'bg-white/5 text-slate-400 border-white/10 cursor-not-allowed'
                    : 'bg-white/10 hover:bg-white/20 text-white border-white/20 hover:border-white/40 cursor-pointer active:scale-98'
                }`}
              >
                <svg className={`w-4 h-4 ${isOutOfStock ? 'text-slate-400' : 'text-amber-300'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'কার্টে যোগ করুন' : 'Add to Cart')}</span>
              </button>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
