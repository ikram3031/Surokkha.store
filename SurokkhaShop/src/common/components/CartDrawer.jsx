import React, { useEffect, useRef, useState } from 'react';
import { useStore, getFeaturedCombo, isGroupPieceKey } from '../store/useStore';
import TrialPackOfferCard from './TrialPackOfferCard';
import TodayOfferCartCard from './TodayOfferCartCard';
import { useTranslation } from '../i18n/useTranslation';
import ProductArtwork from './ProductArtwork';
import { setBodyScrollLocked } from '../utils/scrollLock';

export default function CartDrawer() {
  const isCartDrawerOpen = useStore((state) => state.isCartDrawerOpen);
  const closeCartDrawer = useStore((state) => state.closeCartDrawer);
  const cart = useStore((state) => state.cart);
  const products = useStore((state) => state.products);
  const setProductQty = useStore((state) => state.setProductQty);
  const getCartTotals = useStore((state) => state.getCartTotals);
  const shippingInfo = useStore((state) => state.shippingInfo);
  const navigateTo = useStore((state) => state.navigateTo);
  useStore((state) => state.customer);
  useStore((state) => state.siteWideOffers);
  const openProduct = useStore((state) => state.openProduct);
  const addComboToCart = useStore((state) => state.addComboToCart);
  const applyCoupon = useStore((state) => state.applyCoupon);
  const removeCoupon = useStore((state) => state.removeCoupon);
  const appliedCoupon = useStore((state) => state.appliedCoupon);
  const isApplyingCoupon = useStore((state) => state.isApplyingCoupon);
  const couponError = useStore((state) => state.couponError);

  const { isBn, t, formatNumber } = useTranslation();
  const [couponCodeInput, setCouponCodeInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState(null);
  const [isRendered, setIsRendered] = useState(isCartDrawerOpen);
  const [isVisible, setIsVisible] = useState(isCartDrawerOpen);
  const drawerRef = useRef(null);
  const fetchProducts = useStore((state) => state.fetchProducts);

  useEffect(() => {
    if (isCartDrawerOpen) {
      Object.keys(cart).forEach((cartKey) => {
        const baseSlug = cartKey.split(':::')[0];
        if (!products[baseSlug] && !isGroupPieceKey(baseSlug)) {
          fetchProducts(baseSlug);
        }
      });
    }
  }, [cart, products, isCartDrawerOpen, fetchProducts]);

  // Smooth Entry / Exit Animation Controller
  useEffect(() => {
    let timeoutId;
    if (isCartDrawerOpen) {
      setIsRendered(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsVisible(true);
        });
      });
    } else {
      setIsVisible(false);
      timeoutId = setTimeout(() => {
        setIsRendered(false);
      }, 470);
    }

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [isCartDrawerOpen]);

  const totals = getCartTotals();
  const effectiveCoupon = totals.appliedCoupon || appliedCoupon;
  const cartKeys = Object.keys(cart).filter((k) => cart[k] > 0);
  const cartBaseSlugs = new Set(cartKeys.map((k) => k.split(':::')[0]));

  // Finds the active in-stock product (not already in cart) with the highest percentage discount
  const { bestKey: comboProdKey, bestProd: comboProd } = (() => {
    let bestKey = null;
    let bestProd = null;
    let bestPct = 0;
    let bestSavings = 0;

    Object.entries(products || {}).forEach(([key, p]) => {
      if (!p || p.isActive === false || p.status === 'inactive') return;
      const outOfStock = Boolean(p.isOutOfStock || p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.stockAmount === 0);
      if (outOfStock) return;
      const slug = p.slug || key;
      if (cartBaseSlugs.has(key) || cartBaseSlugs.has(slug)) return;

      const reg = Number(p.regularPrice > 0 ? p.regularPrice : (p.price || 0));
      const offer = Number(p.offerPrice > 0 ? p.offerPrice : (p.price || reg));
      if (reg <= 0 || offer <= 0 || reg <= offer) return;

      const savings = reg - offer;
      const pct = (savings / reg) * 100;
      if (pct > bestPct || (pct === bestPct && savings > bestSavings)) {
        bestPct = pct;
        bestSavings = savings;
        bestKey = key;
        bestProd = p;
      }
    });

    if (!bestProd) {
      const fallback = getFeaturedCombo(products) || products['mo-smart-pack-18-pcs'] || products['mo-combo-pack'];
      return { bestKey: fallback?.slug || fallback?.id || null, bestProd: fallback || null };
    }
    return { bestKey, bestProd };
  })();

  const isComboInStock = Boolean(comboProd && !comboProd.isOutOfStock && comboProd.stockStatus !== 'outofstock' && comboProd.stockStatus !== 'out_of_stock' && comboProd.stockAmount !== 0);
  const comboOfferPrice = Number(comboProd?.offerPrice > 0 ? comboProd.offerPrice : (comboProd?.price || 0));
  const comboRegularPrice = Number(comboProd?.regularPrice > 0 ? comboProd.regularPrice : comboOfferPrice);
  const comboSavings = comboRegularPrice > comboOfferPrice ? comboRegularPrice - comboOfferPrice : 0;
  const comboName = isBn
    ? (comboProd?.name_bn || comboProd?.name || 'কম্বো প্যাক')
    : (comboProd?.name || 'Combo Pack');


  // Format price helper
  const formatPrice = (val) => {
    const num = Number(val) || 0;
    if (isBn) {
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return '৳' + String(num).replace(/[0-9]/g, (d) => bnDigits[d]);
    }
    return `৳${num}`;
  };

  // Prevent background body scroll when drawer is open
  useEffect(() => {
    setBodyScrollLocked(isRendered);
    return () => setBodyScrollLocked(false);
  }, [isRendered]);

  // Handle ESC key to close drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isCartDrawerOpen) {
        closeCartDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCartDrawerOpen, closeCartDrawer]);

  const handleCheckout = () => {
    closeCartDrawer();
    navigateTo('checkout');
  };

  const handleBrowseShop = () => {
    closeCartDrawer();
    navigateTo('shop');
  };

  const handleItemClick = (slug) => {
    closeCartDrawer();
    openProduct(slug);
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCodeInput.trim()) return;
    const res = await applyCoupon(couponCodeInput.trim());
    if (res.success) {
      setCouponFeedback({ type: 'success', message: res.message });
      setCouponCodeInput('');
    } else {
      setCouponFeedback({ type: 'error', message: res.message });
    }
  };

  const handleRemoveCoupon = () => {
    removeCoupon();
    setCouponFeedback(null);
  };

  if (!isRendered) return null;

  return (
    <div 
      className={`fixed inset-0 z-[100] overflow-hidden select-none ${
        isVisible ? 'pointer-events-auto' : 'pointer-events-none'
      }`} 
      role="dialog" 
      aria-modal="true"
    >
      {/* Backdrop Overlay with Smooth Fade */}
      <div 
        onClick={closeCartDrawer}
        className={`fixed inset-0 bg-slate-950/60 transition-opacity duration-[450ms] ease-out cursor-pointer ${
          isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden="true"
      />

      {/* Drawer Container with Smooth Slide-in / Slide-out */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10 z-[101] pointer-events-none">
        <div 
          ref={drawerRef}
          className={`w-[92vw] max-w-md sm:max-w-lg bg-[var(--header-bg)] md:bg-white text-slate-100 md:text-slate-900 shadow-2xl flex flex-col transform-gpu will-change-transform transition-transform duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] border-l border-white/10 md:border-slate-200 pointer-events-auto ${
            isVisible ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          
          {/* 1. DRAWER HEADER */}
          <div className="px-4 py-3 sm:px-5 sm:py-4 border-b border-white/10 md:border-slate-200 bg-[var(--header-bg)] md:bg-white flex items-center justify-between gap-3 flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#e11d48] text-white flex items-center justify-center shadow-xs">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <div>
                <h2 className="text-base sm:text-lg font-heading font-extrabold text-white md:text-slate-900 leading-tight">
                  {isBn ? 'কার্ট' : 'Cart'}
                </h2>
              </div>
            </div>

            {/* Close Button */}
            <button
              type="button"
              onClick={closeCartDrawer}
              aria-label="Close Cart Drawer"
              className="p-2 rounded-xl bg-red-600 text-white hover:bg-red-700 hover:text-white transition-colors cursor-pointer border border-transparent active:scale-95"
            >
              <svg className="w-5 h-5 stroke-[2.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="drawer-scroll flex-1 overflow-y-auto overflow-x-hidden p-3 sm:p-4 space-y-3">
            
            {cartKeys.length === 0 ? (
              /* EMPTY STATE */
              <div className="py-12 sm:py-16 text-center space-y-4 px-4">
                <div className="w-20 h-20 bg-rose-950/60 md:bg-rose-50 text-rose-400 md:text-rose-800 rounded-3xl flex items-center justify-center mx-auto text-3xl shadow-inner border border-rose-500/30 md:border-rose-100">
                  🛍️
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-heading font-bold text-white md:text-slate-900">
                    {isBn ? 'আপনার কার্ট খালি' : 'Your cart is empty'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300 md:text-black max-w-xs mx-auto leading-relaxed">
                    {isBn
                      ? 'আমাদের আসল MO কালেকশন দেখুন এবং আপনার পছন্দের পণ্য কার্টে যোগ করুন।'
                      : 'Explore our authentic MO lineup and add items to your cart.'}
                  </p>
                </div>

                <div className="max-w-xs mx-auto space-y-3">
                  <TodayOfferCartCard />
                  <TrialPackOfferCard />
                </div>

                <div className="pt-2 flex flex-col gap-2.5 max-w-xs mx-auto">
                  <button
                    type="button"
                    onClick={handleBrowseShop}
                    className="w-full bg-gradient-to-r from-brand-700 via-rose-600 to-brand-800 hover:from-brand-800 hover:to-brand-900 text-white text-xs sm:text-sm font-bold py-3.5 px-6 rounded-2xl shadow-md transition active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>{isBn ? '🛍️ প্রোডাক্ট ব্রাউজ করুন' : '🛍️ Browse Products'}</span>
                    <span>→</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      addComboToCart(comboProdKey || comboProd?.slug || comboProd?.id);
                    }}
                    className="w-full bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300/80 text-xs sm:text-sm font-bold py-3 px-4 rounded-2xl transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>
                      🔥 {isBn
                        ? (comboOfferPrice > 0 ? `${comboName} যোগ করুন (${formatPrice(comboOfferPrice)})` : `${comboName} যোগ করুন`)
                        : (comboOfferPrice > 0 ? `Add ${comboName} (${formatPrice(comboOfferPrice)})` : `Add ${comboName}`)}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* CART ITEMS LIST */
              <div className="space-y-3.5">
                {cartKeys.map((cartKey) => {
                  const parts = cartKey.split(':::');
                  const baseSlug = parts[0];
                  const variantName = parts[1];
                  const baseItem = products[baseSlug] || { name: baseSlug, price: 0, regularPrice: 0 };
                  const variant = variantName && baseItem.variants ? baseItem.variants.find(v => v.size === variantName) : null;
                  const item = variant ? { 
                    ...baseItem, 
                    name: baseItem.name + ' (' + variantName + ')', 
                    name_bn: (baseItem.name_bn || baseItem.name) + ' (' + variantName + ')', 
                    price: Number(variant.offerPrice > 0 ? variant.offerPrice : (variant.price || variant.regularPrice || baseItem.price || 0)), 
                    regularPrice: Number(variant.regularPrice > 0 ? variant.regularPrice : (variant.price || baseItem.regularPrice || 0)),
                    imageUrl: variant.imageUrl || baseItem.imageUrl 
                  } : baseItem;
                  const slug = baseSlug;
                  const qty = cart[cartKey];
                  const lineTotal = item.price * qty;

                  return (
                    <div 
                      key={cartKey} 
                      className="bg-[#1c1416] md:bg-white border border-[#3a2a2e] md:border-slate-200/90 rounded-2xl p-3 sm:p-4 shadow-2xs hover:border-rose-500/40 md:hover:border-slate-300 transition flex items-center gap-3.5 relative"
                    >
                      {/* Product Thumbnail */}
                      <button
                        type="button"
                        onClick={() => handleItemClick(slug)}
                        className="w-[72px] h-[72px] bg-[#261b1e] md:bg-slate-50 rounded-xl flex items-center justify-center flex-shrink-0 border border-[#3a2a2e] md:border-slate-200/80 overflow-hidden cursor-pointer hover:opacity-90"
                      >
                        <ProductArtwork productKey={item} customImageUrl={item?.imageUrl} sizeClass="w-full h-full" imgClassName="w-full h-full object-cover object-center rounded-none" roundedClass="rounded-none" />
                      </button>

                      {/* Details */}
                      <div className="flex-1 min-w-0 pr-6">
                        <button
                          type="button"
                          onClick={() => handleItemClick(slug)}
                          className="text-left font-bold text-xs sm:text-sm text-[#fbf5ec] md:text-slate-900 hover:text-rose-300 md:hover:text-brand-800 transition line-clamp-2 leading-snug cursor-pointer"
                        >
                          {item.name_bn || item.name}
                        </button>

                        {/* Low Stock Scarcity Tag */}
                        {(() => {
                          const stockAmount = Number(item.stockAmount != null ? item.stockAmount : (item.stock != null ? item.stock : 50));
                          const isLowStock = !item.isOutOfStock && stockAmount > 0 && stockAmount <= 10;
                          if (!isLowStock) return null;
                          return (
                            <div className="mt-1 flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200/70 w-fit animate-pulse">
                              <span>🔥</span>
                              <span>{isBn ? `স্টকে মাত্র ${formatNumber(stockAmount)}টি বাকি আছে!` : `Only ${stockAmount} left in stock!`}</span>
                            </div>
                          );
                        })()}

                        {/* Quantity Stepper & Subtotal in-row */}
                        <div className="flex items-center justify-between gap-2 mt-2">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setProductQty(cartKey, qty - 1)}
                              className="w-7 h-7 flex items-center justify-center rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-sm cursor-pointer transition active:scale-95"
                              aria-label="Decrease quantity"
                            >
                              -
                            </button>
                            <span className="text-sm font-extrabold text-white md:text-slate-900 font-mono min-w-[20px] text-center">
                              {formatNumber(qty)}
                            </span>
                            <button
                              type="button"
                              onClick={() => setProductQty(cartKey, Math.min(10, qty + 1))}
                              className="w-7 h-7 flex items-center justify-center rounded-full bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-sm cursor-pointer transition active:scale-95"
                              aria-label="Increase quantity"
                            >
                              +
                            </button>
                          </div>

                          <div className="flex items-baseline gap-1.5">
                            <span className="text-base sm:text-lg font-extrabold text-white md:text-slate-900 font-mono">
                              {formatPrice(lineTotal)}
                            </span>
                            {item.regularPrice > item.price && (
                              <span className="text-xs text-[#bdb2b5] md:text-slate-500 line-through font-mono">
                                {formatPrice(item.regularPrice * qty)}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Remove Button (Red Top-Right) */}
                      <button
                        type="button"
                        onClick={() => setProductQty(cartKey, 0)}
                        title={t('cart.remove', 'মুছে ফেলুন')}
                        aria-label={t('cart.remove', 'Remove Item')}
                        className="absolute top-2.5 right-2.5 text-red-600 hover:text-red-700 bg-white hover:bg-red-50 border border-red-600 p-1.5 rounded-lg transition cursor-pointer shadow-2xs"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  );
                })}

                {/* Add More Products Button */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleBrowseShop}
                    className="w-full text-xs sm:text-sm font-bold text-emerald-300 md:text-emerald-800 hover:text-emerald-200 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 py-2.5 px-4 rounded-xl shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                  >
                    <span>{isBn ? '+ আরও পণ্য যোগ করুন' : '+ Add More Products'}</span>
                  </button>
                </div>


                <TodayOfferCartCard />

                {totals.isFreeDelivery ? (
                  <div className="bg-emerald-50 border border-emerald-300 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-emerald-900 flex items-center gap-2">
                    <span>🚚</span>
                    <span>{isBn ? 'আপনার অর্ডারে ফ্রি হোম ডেলিভারি আনলক হয়েছে!' : 'Free delivery unlocked on your whole order!'}</span>
                  </div>
                ) : (
                  <TrialPackOfferCard compact />
                )}

                {/* Optional Mega Saver Nudge for highest percentage discount product */}
                {isComboInStock && comboSavings > 0 && (
                  <div className="bg-amber-50/95 border border-amber-300/80 rounded-2xl p-3 space-y-2 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold bg-[#9F1239] text-white px-2.5 py-0.5 rounded-md uppercase">
                        🔥 {isBn ? 'মেগা সেভার' : 'Mega Saver'}
                      </span>
                      {comboSavings > 0 && (
                        <span className="text-xs font-extrabold text-emerald-800 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded-md">
                          {formatPrice(comboSavings)} {isBn ? 'সাশ্রয়' : 'Savings'}
                        </span>
                      )}
                    </div>
                    <p className="text-sm sm:text-[15px] text-amber-950 font-semibold leading-snug">
                      {isBn
                        ? (comboOfferPrice > 0 ? <>{comboName} নিন মাত্র <strong className="font-black text-[#9F1239]">{formatPrice(comboOfferPrice)}</strong> টাকায়!</> : `${comboName} নিন বিশেষ ছাড়ে!`)
                        : (comboOfferPrice > 0 ? <>Get {comboName} for only <strong className="font-black text-[#9F1239]">{formatPrice(comboOfferPrice)}</strong>!</> : `Get ${comboName} with Special Savings!`)}
                    </p>
                    <button
                      type="button"
                      onClick={() => addComboToCart(comboProdKey || comboProd?.slug || comboProd?.id)}
                      className="w-full bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs sm:text-sm font-extrabold py-2 px-3 rounded-xl transition cursor-pointer shadow-xs active:scale-98"
                    >
                      {isBn ? 'যোগ করুন' : 'Add'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. DRAWER FOOTER (Order Summary & Checkout Button) */}
          {cartKeys.length > 0 && (() => {
            const cartSubtotal = Math.max(0, (Number(totals.subtotal) || 0) - (Number(totals.groupDiscount) || 0) - (Number(totals.siteWideDiscount) || 0));
            return (
              <div className="p-3 sm:p-4 border-t border-white/10 md:border-slate-200 bg-[#1c1416] md:bg-slate-50/95 space-y-2.5 flex-shrink-0">
                <div className="flex justify-between items-center text-sm font-bold text-[#fbf5ec] md:text-slate-900">
                  <span>{isBn ? 'মোট' : 'Total'}</span>
                  <span className="text-base sm:text-lg font-extrabold font-mono text-white md:text-slate-900">{formatPrice(cartSubtotal)}</span>
                </div>

                <div className="border-t border-white/10 md:border-slate-200 pt-2.5 text-sm font-semibold text-[#d9cfd2] md:text-slate-900 space-y-1">
                  <div className="flex justify-between items-center gap-2">
                    <span className="shrink-0">{isBn ? 'ডেলিভারি চার্জ' : 'Delivery'}</span>
                    {totals.isFreeDelivery ? (
                      <span className="text-[#4ade80] md:text-emerald-700 font-bold">{isBn ? 'ফ্রি' : 'FREE'}</span>
                    ) : (
                      <span className="text-xs text-[#4ade80] md:text-emerald-700 font-bold">{isBn ? '৳১০০০+ ফ্রি ডেলিভারি' : '৳1000+ Free Delivery'}</span>
                    )}
                  </div>
                  {!totals.isFreeDelivery && (
                    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] leading-snug text-[#c9bfc2] md:text-slate-600">
                      <span>{isBn ? 'ঢাকা সিটি - ৳৭০' : 'Dhaka City - ৳70'}</span>
                      <span>{isBn ? 'ঢাকা সিটির বাইরে - ৳৯০' : 'Dhaka Suburbs - ৳90'}</span>
                      <span>{isBn ? 'ঢাকার বাইরে - ৳১২০' : 'Outside Dhaka - ৳120'}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleCheckout}
                  className="w-full bg-gradient-to-r from-brand-700 via-rose-600 to-brand-800 hover:from-brand-800 hover:to-brand-900 text-white font-bold text-sm sm:text-base py-3.5 px-6 rounded-2xl shadow-lg hover:shadow-brand-800/25 transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-98"
                >
                  <span>{isBn ? 'অর্ডার করুন' : 'Order Now'}</span>
                </button>
              </div>
            );
          })()}

        </div>
      </div>
    </div>
  );
}
