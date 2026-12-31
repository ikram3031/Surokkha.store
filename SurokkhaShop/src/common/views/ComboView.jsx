import React, { useEffect, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductCard from '../components/ProductCard';
import GroupOfferCard from '../components/GroupOfferCard';
import ProductCardSkeleton from '../components/ProductCardSkeleton';
import TestimonialCarousel from '../components/TestimonialCarousel';
import { trackViewContent } from '../utils/analytics';

// Computes the highest discount percentage for a simple or variant product
const getDiscountPercent = (p) => {
  if (!p) return 0;
  let bestPct = 0;
  const regular = Number(p.regularPrice || p.price || 0);
  const offer = Number(p.offerPrice || 0);
  if (regular > 0 && offer > 0 && offer < regular) {
    bestPct = ((regular - offer) / regular) * 100;
  }
  if (p.type === 'variant' && Array.isArray(p.variants)) {
    p.variants.forEach((v) => {
      const vReg = Number(v?.price || 0);
      const vOff = Number(v?.offerPrice || 0);
      if (vReg > 0 && vOff > 0 && vOff < vReg) {
        const pct = ((vReg - vOff) / vReg) * 100;
        if (pct > bestPct) bestPct = pct;
      }
    });
  }
  return bestPct;
};

// Checks whether a product belongs to the Combo category or is a combo pack
const isComboProduct = (p, key) => {
  if (!p) return false;
  const catName = p.category && (typeof p.category === 'object' ? p.category.name : p.category);
  const inCategories =
    Array.isArray(p.categories) &&
    p.categories.some((c) => {
      const name = typeof c === 'object' ? `${c?.name || ''} ${c?.slug || ''}` : String(c || '');
      return name.toLowerCase().includes('combo') || name.includes('কম্বো');
    });
  return Boolean(
    inCategories ||
    (catName && String(catName).toLowerCase().includes('combo')) ||
    (p.category_bn && p.category_bn.includes('কম্বো')) ||
    (p.categorySlug && String(p.categorySlug).toLowerCase().includes('combo')) ||
    String(key || '').toLowerCase().includes('combo') ||
    (p.name && String(p.name).toLowerCase().includes('combo'))
  );
};

const FEATURED_COMBO_SLUGS = ['mmtuw-20', 'mmtmt-20', '20-pcs-combo-mo-pink'];

// Returns the pinned display rank for featured combos, or fallback after all pinned items
const getFeaturedComboRank = (item) => {
  const slug = String(item?.prod?.slug || item?.key || '').toLowerCase();
  const idx = FEATURED_COMBO_SLUGS.indexOf(slug);
  return idx === -1 ? FEATURED_COMBO_SLUGS.length : idx;
};

// Combo view displaying discounted combo products with featured 20-pcs combos pinned first
const ComboView = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const isLoadingProducts = useStore((state) => state.isLoadingProducts);
  const products = useStore((state) => state.products);
  const productKeys = useStore((state) => state.productKeys);
  const groupOffers = useStore((state) => state.groupOffers);
  const fetchGroupOffers = useStore((state) => state.fetchGroupOffers);
  useEffect(() => { fetchGroupOffers(); }, [fetchGroupOffers]);
  const { t, isBn } = useTranslation();

  const comboList = useMemo(() => {
    const seen = new Set();
    const list = [];
    for (const key of productKeys) {
      const p = products[key];
      if (!p) continue;
      const uid = String(p.id || p._id || key);
      if (seen.has(uid)) continue;
      if (p.isActive === false || p.status === 'inactive') continue;
      if (p.itemType === 'item' || p.type === 'item' || p.entityType === 'item') continue;
      if (!isComboProduct(p, key)) continue;
      const isOutOfStock = Boolean(
        p.isOutOfStock === true ||
        p.stockStatus === 'outofstock' ||
        p.stockStatus === 'out_of_stock' ||
        p.stockAmount === 0
      );
      if (isOutOfStock) continue;
      const pct = getDiscountPercent(p);
      if (pct <= 0) continue;
      seen.add(uid);
      list.push({ key, prod: p, pct });
    }
    list.sort((a, b) => {
      const rankDiff = getFeaturedComboRank(a) - getFeaturedComboRank(b);
      if (rankDiff !== 0) return rankDiff;
      return b.pct - a.pct;
    });
    return list;
  }, [productKeys, products]);

  useEffect(() => {
    if (comboList[0]?.prod) {
      trackViewContent(comboList[0].prod);
    }
  }, [comboList[0]?.prod?.id]);

  return (
    <div className="bg-gradient-to-b from-[#faf5f6]/50 via-white to-[#faf5f6]/40 min-h-screen text-slate-800 pb-16">

      <div className="max-md:hidden bg-gradient-to-r from-[#200b14] via-[#15050d] to-[#200b14] text-white py-12 sm:py-16 border-b border-rose-950/80 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">

          <div className="flex items-center justify-center gap-2 text-xs font-medium text-rose-200/70 mb-4">
            <button onClick={() => navigateTo('home')} className="hover:text-amber-400 transition cursor-pointer">
              {t('product_detail.breadcrumb_home', 'হোম')}
            </button>
            <span>/</span>
            <button onClick={() => navigateTo('shop')} className="hover:text-amber-400 transition cursor-pointer">
              {isBn ? 'শপ' : 'Shop'}
            </button>
            <span>/</span>
            <span className="text-amber-400 font-semibold">{isBn ? 'কম্বো অফার কালেকশন' : 'Combo Offers'}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-extrabold text-white tracking-tight leading-tight max-w-3xl mx-auto">
            <span className="text-amber-400">
              {isBn ? 'মেগা ভ্যালু বান্ডেল কালেকশন' : 'Mega Value Bundle Collection'}
            </span>
          </h1>

          <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-2xl mx-auto mt-3 leading-relaxed">
            {isBn
              ? 'আপনার প্রয়োজন অনুযায়ী সেরা ভ্যালু কম্বো প্যাক নির্বাচন করুন।'
              : 'Choose your ideal value combo pack.'}
          </p>
        </div>
      </div>

      {groupOffers.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14">
          <h2 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 mb-5">{isBn ? 'গ্রুপ অফার' : 'Group Offers'}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {groupOffers.map((o) => <GroupOfferCard key={o.id} offer={o} />)}
          </div>
        </section>
      )}

      {(isLoadingProducts || comboList.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 sm:pt-14 pb-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
            {isLoadingProducts && comboList.length === 0 ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={`skeleton-combo-${idx}`} />
              ))
            ) : (
              comboList.map(({ key, prod }) => (
                <ProductCard key={prod.id || key} productKey={key} />
              ))
            )}
          </div>
        </section>
      )}

      <div className="mt-8">
        <TestimonialCarousel theme="light" />
      </div>

    </div>
  );
};

export default ComboView;
