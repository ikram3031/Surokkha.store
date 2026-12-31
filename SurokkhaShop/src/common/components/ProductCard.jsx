import React from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductArtwork from './ProductArtwork';
import { hasProductVariants, getEffectiveUnitPrice, getProductMinMaxEffectivePrice } from '../utils/pricing';

// Renders a responsive product card with variant-safe cart and buy-now actions
const ProductCard = ({ productKey, className = '' }) => {
  const products = useStore((state) => state.products);
  const cart = useStore((state) => state.cart);
  const addToCart = useStore((state) => state.addToCart);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const buyNowDirect = useStore((state) => state.buyNowDirect);
  const openProduct = useStore((state) => state.openProduct);
  const { isBn, formatNumber } = useTranslation();

  const prod = products[productKey];
  if (!prod) return null;

  const isOutOfStock = Boolean(prod.isOutOfStock || prod.stockStatus === 'outofstock' || prod.stockStatus === 'out_of_stock' || prod.stockAmount === 0);

  const currentCartQty = Object.entries(cart || {}).reduce((sum, [k, q]) => {
    if (k === productKey || k.startsWith(`${productKey}:::`)) return sum + (Number(q) || 0);
    return sum;
  }, 0);

  const hasVariants = hasProductVariants(prod);
  const currentRegularPrice = Number(prod.regularPrice || prod.price || 0);
  const currentOfferPrice = getEffectiveUnitPrice(prod);
  const hasDiscount = !hasVariants && currentRegularPrice > 0 && currentOfferPrice > 0 && currentOfferPrice < currentRegularPrice;
  const savingsAmount = hasDiscount ? currentRegularPrice - currentOfferPrice : 0;
  const discountPercent = hasDiscount && currentRegularPrice > 0 ? Math.round((savingsAmount / currentRegularPrice) * 100) : 0;

  const { min: minPrice, max: maxPrice } = getProductMinMaxEffectivePrice(prod);

  const formatPrice = (val) => {
    const num = Number(val) || 0;
    if (isBn) {
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return '৳' + String(num).replace(/[0-9]/g, (d) => bnDigits[d]);
    }
    return `৳${num}`;
  };

  const localizedName = isBn ? (prod.name_bn || prod.name) : (prod.name || prod.title);
  const rawPackLabel = isBn ? (prod.packSize_bn || prod.packSize) : (prod.packSize || prod.packSize_bn);
  const packLabel = (() => {
    const cleanPack = String(rawPackLabel || '').trim();
    if (!cleanPack || /à¦|à§|â€/.test(cleanPack)) return '';
    const namePieceMatch = String(localizedName || '').match(/(\d+)\s*(?:pieces?|pcs|পিস|টি)\b/i);
    const packPieceMatch = cleanPack.match(/(\d+)\s*(?:pieces?|pcs|পিস|টি)\b/i);
    if (namePieceMatch && packPieceMatch && Number(namePieceMatch[1]) !== Number(packPieceMatch[1])) return '';
    return cleanPack;
  })();

  const isProduct = prod.itemType !== 'item' && prod.type !== 'item';
  const isCombo = isProduct && String(prod.categorySlug || '').toLowerCase() === 'combo';

  return (
    <div
      className={`group bg-white rounded-2xl border transition-all duration-300 flex flex-col justify-between overflow-hidden relative shadow-2xs hover:shadow-lg hover:-translate-y-0.5 min-w-0 ${
        isOutOfStock
          ? 'border-slate-200 opacity-90'
          : isCombo
          ? 'border-amber-300/80 hover:border-amber-400 ring-1 ring-amber-100/60'
          : 'border-slate-200/90 hover:border-brand-500/60'
      } ${currentCartQty > 0 ? 'ring-2 ring-brand-600/30 border-brand-600' : ''} ${className}`}
    >
      <div
        onClick={() => openProduct(productKey)}
        className="cursor-pointer relative overflow-hidden bg-white w-full aspect-square flex items-center justify-center"
      >
        <ProductArtwork
          productKey={productKey}
          customImageUrl={prod?.featuredImage || prod?.featured_image || prod?.imageUrl || prod?.image_url || prod?.product_image || (Array.isArray(prod?.images) && prod.images.length > 0 ? prod.images[0] : null) || (Array.isArray(prod?.gallery) && prod.gallery.length > 0 ? prod.gallery[0] : null)}
          sizeClass="w-full h-full aspect-square"
          imgClassName="w-full h-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
          roundedClass="rounded-none"
          sizes="(max-width: 767px) 100vw, 400px"
        />

        {hasDiscount && discountPercent > 0 && (
          <div
            className="absolute top-2 left-2 z-20 pointer-events-none select-none w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center drop-shadow-md"
            title={`${discountPercent}% Discount`}
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <defs>
                <linearGradient id="offerBadgeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#BE123C" />
                  <stop offset="50%" stopColor="#E11D48" />
                  <stop offset="100%" stopColor="#9F1239" />
                </linearGradient>
              </defs>
              <path
                d="M 91.35 45.08 Q 96 50 91.35 54.92 Q 86.71 59.84 88.28 66.42 Q 89.84 73 83.36 74.94 Q 76.87 76.87 74.94 83.36 Q 73 89.84 66.42 88.28 Q 59.84 86.71 54.92 91.35 Q 50 96 45.08 91.35 Q 40.16 86.71 33.58 88.28 Q 27 89.84 25.06 83.36 Q 23.13 76.87 16.64 74.94 Q 10.16 73 11.72 66.42 Q 13.29 59.84 8.64 54.92 Q 4 50 8.64 45.08 Q 13.29 40.16 11.72 33.58 Q 10.16 27 16.64 25.06 Q 23.13 23.13 25.06 16.64 Q 27 10.16 33.58 11.72 Q 40.16 13.29 45.08 8.64 Q 50 4 54.92 8.64 Q 59.84 13.29 66.42 11.72 Q 73 10.16 74.94 16.64 Q 76.87 23.13 83.36 25.06 Q 89.84 27 88.28 33.58 Q 86.71 40.16 91.35 45.08 Z"
                fill="url(#offerBadgeGrad)"
                stroke="#F3D58D"
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
            </svg>
            <div
              className="absolute inset-0 flex items-center justify-center text-white"
              style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif", fontVariantNumeric: 'lining-nums tabular-nums' }}
            >
              <span className="text-xs sm:text-sm font-semibold leading-none">
                {formatNumber(discountPercent)}%
              </span>
            </div>
          </div>
        )}

        {prod?.freeDelivery && (
          <div
            className="absolute bottom-3 left-0 z-20 pointer-events-none select-none bg-[#F3D58D] text-[#110d0f] pl-3.5 pr-7 py-2 sm:py-2.5 flex items-center gap-2 shadow-md"
            style={{
              clipPath: 'polygon(0 0, 100% 0, calc(100% - 14px) 50%, 100% 100%, 0 100%)',
              ...(isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : {})
            }}
          >
            <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M1 3h13v11H1V3zm13 4h4l3 3v4h-7V7z" />
              <circle cx="5.5" cy="17.5" r="2.25" />
              <circle cx="17.5" cy="17.5" r="2.25" />
            </svg>
            <span className="text-sm sm:text-base font-extrabold leading-none whitespace-nowrap">
              {isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
            </span>
          </div>
        )}

        {isOutOfStock ? (
          <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center pointer-events-none z-10">
            <span className="bg-rose-600 text-white text-[11px] sm:text-xs font-black px-3 py-1 rounded-full shadow-md uppercase tracking-wider">
              {isBn ? 'স্টক শেষ' : 'Out of Stock'}
            </span>
          </div>
        ) : (
          <div className="absolute inset-0 bg-slate-900/5 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center pointer-events-none">
            <span className="bg-white/95 text-slate-900 text-[11px] font-bold px-3 py-1 rounded-full shadow-xs border border-slate-200 backdrop-blur-xs">
              {isBn ? 'বিস্তারিত দেখুন' : 'Quick View'}
            </span>
          </div>
        )}
      </div>

      <div className="p-2.5 sm:p-3 flex flex-col flex-grow justify-between bg-white min-w-0">
        <div className="min-w-0">
          <h3
            onClick={() => openProduct(productKey)}
            className="text-[13px] sm:text-[15px] font-extrabold text-slate-900 hover:text-brand-700 transition cursor-pointer line-clamp-2 break-words leading-snug font-heading"
            title={localizedName}
          >
            {localizedName}
          </h3>
          {packLabel && (
            <p className="text-[11px] font-medium text-slate-500 mt-0.5 truncate">
              {packLabel}
            </p>
          )}
        </div>

        <div className="mt-1.5">
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span
                  className={`text-base sm:text-lg font-bold tracking-tight ${isOutOfStock ? 'text-black' : 'text-brand-800'}`}
                  style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif", fontVariantNumeric: 'lining-nums tabular-nums' }}
                >
                  {hasVariants ? (minPrice !== maxPrice ? `${formatPrice(minPrice)} - ${formatPrice(maxPrice)}` : formatPrice(minPrice)) : formatPrice(currentOfferPrice)}
                </span>
                {hasDiscount && (
                  <span
                    className="text-xs text-slate-500 line-through font-normal"
                    style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif", fontVariantNumeric: 'lining-nums tabular-nums' }}
                  >
                    {formatPrice(currentRegularPrice)}
                  </span>
                )}
              </div>
            </div>

            {isOutOfStock ? (
              <span className="shrink-0 text-[10px] sm:text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200/70 px-2 py-0.5 rounded-md whitespace-nowrap">
                {isBn ? 'স্টক শেষ' : 'Out of Stock'}
              </span>
            ) : hasDiscount && savingsAmount > 0 ? (
              <span
                className="shrink-0 text-right text-[11px] sm:text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-lg whitespace-nowrap"
                style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif", fontVariantNumeric: 'lining-nums tabular-nums' }}
              >
                {isBn ? `${formatPrice(savingsAmount)} ছাড়` : `${formatPrice(savingsAmount)} OFF`}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => !isOutOfStock && (hasVariants ? openProduct(productKey) : buyNowDirect(productKey))}
              className={`flex-1 min-w-0 text-xs font-bold py-2 px-2 rounded-xl transition flex items-center justify-center gap-1 ${
                isOutOfStock
                  ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-r from-brand-700 via-rose-600 to-brand-800 hover:from-brand-800 hover:to-brand-900 text-white shadow-xs hover:shadow-brand-800/20 active:scale-95 cursor-pointer'
              }`}
            >
              {isOutOfStock ? (
                <>
                  <span>🚫</span>
                  <span className="whitespace-nowrap">{isBn ? 'স্টক শেষ' : 'Out of Stock'}</span>
                </>
              ) : hasVariants ? (
                <>
                  <span>⚙️</span>
                  <span className="whitespace-nowrap">{isBn ? 'বাছাই করুন' : 'Select'}</span>
                </>
              ) : (
                <>
                  <span>⚡</span>
                  <span className="whitespace-nowrap">{isBn ? 'অর্ডার করুন' : 'Order Now'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => {
                if (isOutOfStock) return;
                if (hasVariants) {
                  openProduct(productKey);
                  return;
                }
                addToCart(productKey, 1, true);
                openCartDrawer();
              }}
              className={`p-2 shrink-0 rounded-xl transition flex items-center justify-center ${
                isOutOfStock
                  ? 'border border-slate-200 bg-slate-100 text-slate-300 cursor-not-allowed'
                  : 'border border-brand-200/90 bg-brand-50 hover:bg-brand-100 text-brand-800 hover:text-brand-900 active:scale-95 cursor-pointer shadow-2xs'
              }`}
              title={isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : hasVariants ? (isBn ? 'ভ্যারিয়েন্ট বাছাই করুন' : 'Select Variation') : (isBn ? 'কার্টে যোগ করুন' : 'Add to Cart')}
              aria-label={isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : hasVariants ? (isBn ? 'ভ্যারিয়েন্ট বাছাই করুন' : 'Select Variation') : (isBn ? 'কার্টে যোগ করুন' : 'Add to Cart')}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
