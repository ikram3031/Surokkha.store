import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useStore, buildShopCategories, matchesShopCategory } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductCard from '../components/ProductCard';
import ProductCardSkeleton from '../components/ProductCardSkeleton';
import PromoComboBanner from '../components/PromoComboBanner';
import TestimonialCarousel from '../components/TestimonialCarousel';
import { setBodyScrollLocked } from '../utils/scrollLock';

const CATEGORY_BN_FALLBACK = {
  wellness: 'ওয়েলনেস',
  'sexual wellness': 'সেক্সুয়াল ওয়েলনেস',
  'personal care': 'পার্সোনাল কেয়ার',
  skincare: 'স্কিনকেয়ার',
  combo: 'কম্বো',
  'smart packs': 'স্মার্ট প্যাক',
  contraceptives: 'জন্মনিয়ন্ত্রণ',
  perfume: 'পারফিউম',
};

// Shop view for browsing, filtering, and searching products
const ShopView = () => {
  const navigateTo = useStore((state) => state.navigateTo);
  const isLoadingProducts = useStore((state) => state.isLoadingProducts);
  const products = useStore((state) => state.products);
  const productKeys = useStore((state) => state.productKeys);
  const storeCategories = useStore((state) => state.categories);

  const { t, formatNumber, isBn, getLocalizedName, getLocalizedDescription } = useTranslation();

  // Dynamic category filter ('all' or specific slug like 'combo', 'wellness', 'personal-care', etc.)
  const shopCategory = useStore((state) => state.shopCategory);
  const setShopCategory = useStore((state) => state.setShopCategory);
  const [category, setCategoryState] = useState(shopCategory || 'all');
  // Follow category picks from the menu while the shop page is already open
  useEffect(() => { setCategoryState(shopCategory || 'all'); }, [shopCategory]);
  // Every category pick also goes to the store, which puts it in the address bar
  const setCategory = (slug) => { setCategoryState(slug); setShopCategory(slug); };
  const [searchQuery, setSearchQuery] = useState('');
  // Price slider: [min, max] in taka; null means "no limit" on that side
  const [priceSel, setPriceSel] = useState([null, null]);
  const [selectedBrands, setSelectedBrands] = useState([]);

  // Default sorting keeps the store's most-ordered order within the collection on screen
  const [sortBy, setSortBy] = useState('default');
  const [inStockOnly, setInStockOnly] = useState(false);
  const PAGE_SIZE = 8; // two rows of four on desktop
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE);
  const loadMoreRef = useRef(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);

  useEffect(() => {
    if (!sortOpen) return undefined;
    const onDown = (e) => {
      if (!sortRef.current?.contains(e.target)) setSortOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('touchstart', onDown);
    };
  }, [sortOpen]);

  useEffect(() => {
    setBodyScrollLocked(mobileFilterOpen);
    return () => setBodyScrollLocked(false);
  }, [mobileFilterOpen]);

  // Base list of active (and optionally in-stock) products
  const activeProducts = useMemo(() => {
    return productKeys.map((k) => products[k]).filter((p) => {
      if (!p) return false;
      if (p.isActive === false || p.status === 'inactive') return false;
      if (inStockOnly && p.isOutOfStock) return false;
      return true;
    });
  }, [productKeys, products, inStockOnly]);

  const totalActiveCount = activeProducts.length;

  // Real dashboard categories that have products; a parent (e.g. Personal Care) also counts its sub-categories
  const dynamicCategories = useMemo(
    () => buildShopCategories(storeCategories || [], activeProducts),
    [storeCategories, activeProducts]
  );

  // Selling price used by the price filter
  const sellingPrice = (p) => {
    if (!p) return 0;
    const reg = Number(p.price != null ? p.price : (p.regularPrice || 0));
    const offer = Number(p.offerPrice);
    return offer > 0 && offer < reg ? offer : reg;
  };

  // Slider bounds come from the catalog's cheapest and dearest products
  const priceBounds = useMemo(() => {
    const prices = activeProducts.map(sellingPrice).filter((n) => n > 0);
    if (!prices.length) return [0, 0];
    return [Math.floor(Math.min(...prices) / 10) * 10, Math.ceil(Math.max(...prices) / 10) * 10];
  }, [activeProducts]);
  const minPrice = priceSel[0] ?? undefined;
  const maxPrice = priceSel[1] ?? undefined;
  const priceFiltered = priceSel[0] != null || priceSel[1] != null;

  // Brands with product counts (a product can list several brands, e.g. the Trial Pack)
  const brandsOf = (p) => {
    const names = Array.isArray(p?.brandNames) && p.brandNames.length ? p.brandNames : [p?.brandName || p?.brand].filter(Boolean);
    return names.filter((n) => typeof n === 'string' && !/^[0-9a-f]{12,}$/i.test(n.trim())).map((n) => n.trim());
  };
  const brandOptions = useMemo(() => {
    const counts = {};
    activeProducts.forEach((p) => brandsOf(p).forEach((b) => { counts[b] = (counts[b] || 0) + 1; }));
    return Object.entries(counts).sort((x, y) => y[1] - x[1]).map(([name, count]) => ({ name, count }));
  }, [activeProducts]);
  const toggleBrand = (name) => setSelectedBrands((prev) => (prev.includes(name) ? prev.filter((b) => b !== name) : [...prev, name]));

  // Normalizes text for search by lowercasing and converting Bengali numerals to ASCII
  const normalizeSearchText = (val) =>
    String(val || '')
      .replace(/[০-৯]/g, (d) => '০১২৩৪৫৬৭৮৯'.indexOf(d))
      .toLowerCase();

  // Filter and sort products pipeline
  const displayedKeys = useMemo(() => {
    const cleanQuery = normalizeSearchText(searchQuery).trim();
    const searchTerms = cleanQuery ? cleanQuery.split(/\s+/).filter(Boolean) : [];

    let list = productKeys.filter((k) => {
      const prod = products[k];
      if (!prod) return false;
      if (prod.isActive === false || prod.status === 'inactive') return false;

      // Search Filter
      if (searchTerms.length > 0) {
        const catName = typeof prod?.category === 'object' ? prod?.category?.name : prod?.category;
        const variantText = Array.isArray(prod?.variants)
          ? prod.variants.map((v) => v?.size || v?.name || '').join(' ')
          : '';
        const tagsText = Array.isArray(prod?.tags) ? prod.tags.join(' ') : '';
        const brandText = brandsOf(prod).join(' ');
        const haystack = normalizeSearchText([
          prod?.slug || k,
          prod?.name,
          prod?.title,
          prod?.name_bn,
          prod?.title_bn,
          getLocalizedName(prod),
          prod?.description,
          prod?.longDescription,
          prod?.description_bn,
          prod?.longDescription_bn,
          getLocalizedDescription(prod),
          catName,
          prod?.category_bn,
          brandText,
          prod?.brandName,
          typeof prod?.brand === 'string' ? prod.brand : '',
          tagsText,
          variantText,
        ].filter(Boolean).join(' '));

        if (!searchTerms.every((term) => haystack.includes(term))) return false;
      }

      // Category filter
      if (category !== 'all' && !matchesShopCategory(prod, category, storeCategories || [])) return false;

      // Price filter helper to get effective selling price
      const getSellingPrice = (p) => {
        if (!p) return 0;
        const reg = Number(p.price != null ? p.price : (p.regularPrice || 0));
        if (p.offerPrice != null && !isNaN(Number(p.offerPrice)) && Number(p.offerPrice) > 0 && Number(p.offerPrice) < reg) {
          return Number(p.offerPrice);
        }
        return reg;
      };

      const price = getSellingPrice(prod);
      if (minPrice !== undefined && price < minPrice) return false;
      if (maxPrice !== undefined && price > maxPrice) return false;

      // Brand filter
      if (selectedBrands.length && !brandsOf(prod).some((b) => selectedBrands.includes(b))) return false;

      // In stock check
      if (inStockOnly && prod.isOutOfStock) return false;

      return true;
    });
    // Sorting (Default: Products collection first, then Items)
    list.sort((a, b) => {
      const pA = products[a];
      const pB = products[b];
      const getSellingPrice = (p) => {
        if (!p) return 0;
        const reg = Number(p.price != null ? p.price : (p.regularPrice || 0));
        if (p.offerPrice != null && !isNaN(Number(p.offerPrice)) && Number(p.offerPrice) > 0 && Number(p.offerPrice) < reg) {
          return Number(p.offerPrice);
        }
        return reg;
      };
      const priceA = getSellingPrice(pA);
      const priceB = getSellingPrice(pB);
      switch (sortBy) {
        case 'price-asc':
          return priceA - priceB;
        case 'price-desc':
          return priceB - priceA;
        case 'default':
        default:
          // The key list already arrives most-ordered first
          return 0;
      }
    });

    return list;
  }, [productKeys, products, category, searchQuery, minPrice, maxPrice, inStockOnly, sortBy, selectedBrands, storeCategories]);

  const paginatedKeys = displayedKeys.slice(0, displayCount);
  const hasMore = displayCount < displayedKeys.length;

  // Start again from the first rows whenever the filters change
  useEffect(() => { setDisplayCount(PAGE_SIZE); }, [category, searchQuery, minPrice, maxPrice, inStockOnly, sortBy, selectedBrands]);

  // Infinite scroll: load the next rows when the sentinel below the grid comes into view
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) setDisplayCount((prev) => prev + PAGE_SIZE);
    }, { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [hasMore, displayCount]);

  const handleResetFilters = () => {
    setCategory('all');
    setSearchQuery('');
    setPriceSel([null, null]);
    setSelectedBrands([]);
    setSortBy('default');
    setInStockOnly(false);
    setDisplayCount(PAGE_SIZE);
  };

  return (
    <div className="bg-page min-h-screen pb-16">

      {/* 1. Header Banner - EXACTLY PRESERVED AS PER SCREENSHOT RULE */}
      <div className="max-md:hidden bg-gradient-to-r from-[#200b14] via-[#15050d] to-[#200b14] text-white py-12 sm:py-16 border-b border-rose-950/80 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Breadcrumb */}
          <div className="flex items-center justify-center gap-2 text-xs font-medium text-rose-200/70 mb-4">
            <button onClick={() => navigateTo('home')} className="hover:text-amber-400 transition cursor-pointer">
              {t('product_detail.breadcrumb_home', 'হোম')}
            </button>
            <span>/</span>
            <span className="text-amber-400 font-semibold">{'Shop All Products'}</span>
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-heading font-extrabold text-white tracking-tight">
            {'All Products & Combos'}
          </h1>

          <p className="text-xs sm:text-sm md:text-base text-slate-300 max-w-2xl mx-auto mt-3 leading-relaxed">
            100% genuine health, wellness and personal care products.
          </p>

        </div>
      </div>

      <div className="bg-[#110d0f] text-[#fbf5ec] border-b border-[#3a2a2e]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 sm:gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm text-[#d9cfd2] font-medium whitespace-nowrap">
                {isBn ? (
                  <>
                    মোট <strong className="text-[#fbf5ec] font-bold">{formatNumber(displayedKeys.length)}</strong>টি পণ্য
                  </>
                ) : (
                  <>
                    Showing <strong className="text-[#fbf5ec] font-bold">{displayedKeys.length}</strong> products
                  </>
                )}
              </span>
            </div>

            <div className="w-full flex-1 md:max-w-md mx-0 md:mx-4">
              <div className="relative">
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.currentTarget.blur();
                  }}
                  placeholder={isBn ? 'সার্চ করুন' : 'Search products or items...'}
                  className="w-full bg-[#261b1e] border border-[#3a2a2e] rounded-xl pl-9 pr-8 py-2 text-xs font-medium text-[#fbf5ec] placeholder:text-[#bdb2b5] focus:outline-none focus:border-[#fb7185] focus:ring-1 focus:ring-[#fb7185] [&::-webkit-search-cancel-button]:hidden"
                />
                <svg className="w-4 h-4 text-[#bdb2b5] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear Search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#ff8a5c] hover:text-white text-xs font-bold p-0.5 cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-2.5 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
                className="lg:hidden flex items-center gap-1.5 rounded-xl border border-[#3a2a2e] bg-[#261b1e] px-3 py-2 text-xs font-semibold text-[#fbf5ec] hover:bg-[#3a1520] cursor-pointer"
              >
                <svg className="h-3.5 w-3.5 text-[#fb7185]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                </svg>
                <span>{isBn ? 'ফিল্টার' : 'Filters'}</span>
              </button>

              <div className="flex items-center gap-1.5" ref={sortRef}>
                <span className="text-xs text-[#d9cfd2] font-semibold hidden sm:inline whitespace-nowrap">
                  {isBn ? 'সাজান:' : 'Sort:'}
                </span>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setSortOpen((o) => !o)}
                    aria-haspopup="listbox"
                    aria-expanded={sortOpen}
                    className="h-9 flex items-center justify-between gap-3 text-xs bg-[#261b1e] border border-[#3a2a2e] hover:border-[#fb7185] rounded-xl pl-3 pr-3 text-[#fbf5ec] font-semibold focus:outline-none focus:border-[#fb7185] cursor-pointer whitespace-nowrap"
                  >
                    <span>
                      {sortBy === 'price-asc'
                        ? (isBn ? 'দাম: কম থেকে বেশি' : 'Price: Low to High')
                        : sortBy === 'price-desc'
                        ? (isBn ? 'দাম: বেশি থেকে কম' : 'Price: High to Low')
                        : (isBn ? 'সর্ট' : 'Sort')}
                    </span>
                    <svg className={`w-3.5 h-3.5 text-[#bdb2b5] transition-transform ${sortOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                  {sortOpen && (
                    <div
                      role="listbox"
                      className="absolute right-0 mt-1.5 min-w-[175px] z-50 rounded-xl bg-[#1c1416] border border-[#3a2a2e] shadow-2xl overflow-hidden py-1"
                    >
                      {[
                        { value: 'default', label: isBn ? 'সর্ট' : 'Sort' },
                        { value: 'price-asc', label: isBn ? 'দাম: কম থেকে বেশি' : 'Price: Low to High' },
                        { value: 'price-desc', label: isBn ? 'দাম: বেশি থেকে কম' : 'Price: High to Low' },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          role="option"
                          aria-selected={sortBy === opt.value}
                          onClick={() => {
                            setSortBy(opt.value);
                            setSortOpen(false);
                          }}
                          className={`w-full text-left px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                            sortBy === opt.value
                              ? 'bg-[#3a1520] text-[#ffb3c1]'
                              : 'text-[#fbf5ec] hover:bg-[#261b1e]'
                          }`}
                        >
                          <span>{opt.label}</span>
                          {sortBy === opt.value && <span className="text-[#fb7185]">✓</span>}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-3 pb-8 sm:pt-5 sm:pb-10">

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 lg:gap-8">

          <aside
            className={`lg:block ${mobileFilterOpen
                ? 'fixed inset-0 z-[60] bg-[#110d0f] text-[#fbf5ec] flex flex-col overflow-hidden'
                : 'hidden lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto'
              } lg:relative lg:p-0 lg:bg-transparent lg:text-inherit lg:space-y-6`}
          >
            {mobileFilterOpen && (
              <div className="flex-none flex items-center justify-between px-4 py-3.5 border-b border-[#3a2a2e] bg-[#110d0f] lg:hidden">
                <h3 className="font-heading font-bold text-lg text-[#fbf5ec]">
                  {isBn ? 'ফিল্টার' : 'Filters'}
                </h3>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="text-xs font-bold text-[#e6c27a] hover:text-[#f3d9a4] underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
                  >
                    {isBn ? 'রিসেট' : 'Reset'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    aria-label="Close filters"
                    className="h-8 w-8 inline-flex items-center justify-center rounded-lg bg-[#dc2626] hover:bg-[#b91c1c] text-white text-sm font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div className={mobileFilterOpen ? 'flex-1 overflow-y-auto p-4 space-y-4' : 'space-y-6'}>
            <button
              type="button"
              onClick={handleResetFilters}
              className="hidden lg:flex w-full items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 transition-colors shadow-sm cursor-pointer"
            >
              <svg className="h-3.5 w-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{isBn ? 'সব ফিল্টার রিসেট করুন' : 'Reset All Filters'}</span>
            </button>

            <div className={`rounded-2xl p-3 sm:p-4 border shadow-2xs space-y-2 ${mobileFilterOpen ? 'bg-[#1c1416] border-[#3a2a2e]' : 'bg-white border-rose-200/60'}`}>
              <h3 className={`font-semibold text-sm uppercase tracking-wider flex items-center justify-between ${mobileFilterOpen ? 'text-[#fbf5ec]' : 'text-slate-900'}`}>
                <span>{isBn ? 'ক্যাটাগরি' : 'Categories'}</span>
                {category !== 'all' && (
                  <button
                    onClick={() => setCategory('all')}
                    className={`text-xs font-medium lowercase hover:underline cursor-pointer ${mobileFilterOpen ? 'text-[#fb7185]' : 'text-brand-700'}`}
                  >
                    {isBn ? 'মুছুন' : 'clear'}
                  </button>
                )}
              </h3>

              <div className="space-y-0.5 text-sm">
                <button
                  type="button"
                  onClick={() => setCategory('all')}
                  className={`flex w-full items-center justify-between py-1.5 px-2 rounded-lg transition-colors text-left cursor-pointer ${category === 'all'
                      ? (mobileFilterOpen ? 'bg-[#3a1520] font-semibold text-[#ffb3c1] border border-[#fb7185]/40' : 'bg-rose-50 font-semibold text-brand-900 border border-rose-200')
                      : (mobileFilterOpen ? 'text-[#d9cfd2] hover:bg-[#261b1e]' : 'text-slate-800 hover:bg-slate-50')
                    }`}
                >
                  <span>{isBn ? 'সব পণ্য' : 'All Products'}</span>
                  <span>{formatNumber(totalActiveCount)}</span>
                </button>

                {dynamicCategories.map((cat) => {
                  const bnLabel = (cat.name_bn && cat.name_bn !== cat.name)
                    ? cat.name_bn
                    : (CATEGORY_BN_FALLBACK[String(cat.name || '').trim().toLowerCase()] || cat.name);
                  const displayCatName = isBn ? bnLabel : cat.name;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => setCategory(cat.slug)}
                      className={`flex w-full items-center justify-between py-1.5 px-2 rounded-lg transition-colors text-left cursor-pointer ${category === cat.slug
                          ? (mobileFilterOpen ? 'bg-[#3a1520] font-semibold text-[#ffb3c1] border border-[#fb7185]/40' : 'bg-rose-50 font-semibold text-brand-900 border border-rose-200')
                          : (mobileFilterOpen ? 'text-[#d9cfd2] hover:bg-[#261b1e]' : 'text-slate-800 hover:bg-slate-50')
                        }`}
                    >
                      <span className={cat.depth ? 'pl-3' : ''}>{cat.depth ? '└ ' : ''}{displayCatName}</span>
                      <span>{formatNumber(cat.count)}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={`rounded-2xl p-4 sm:p-5 border shadow-2xs ${mobileFilterOpen ? 'bg-[#1c1416] border-[#3a2a2e]' : 'bg-white border-rose-200/60'}`}>
              <label className="flex items-center space-x-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  id="stock-filter"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="w-4 h-4 rounded text-brand-600 accent-rose-600 cursor-pointer"
                />
                <span className={`text-sm font-semibold ${mobileFilterOpen ? 'text-[#fbf5ec]' : 'text-black'}`}>
                  {isBn ? 'শুধুমাত্র স্টকে থাকা পণ্য' : 'In Stock Items Only'}
                </span>
              </label>
            </div>

            {priceBounds[1] > priceBounds[0] && (() => {
              const [lo, hi] = priceBounds;
              const curMin = priceSel[0] ?? lo;
              const curMax = priceSel[1] ?? hi;
              const pct = (v) => ((v - lo) / (hi - lo)) * 100;
              const setMin = (v) => setPriceSel([v <= lo ? null : Math.min(v, curMax - 10), priceSel[1]]);
              const setMax = (v) => setPriceSel([priceSel[0], v >= hi ? null : Math.max(v, curMin + 10)]);
              return (
                <div className={`rounded-2xl p-4 sm:p-5 border shadow-2xs space-y-4 ${mobileFilterOpen ? 'bg-[#1c1416] border-[#3a2a2e]' : 'bg-white border-rose-200/60'}`}>
                  <h3 className={`font-semibold text-sm uppercase tracking-wider flex items-center justify-between ${mobileFilterOpen ? 'text-[#fbf5ec]' : 'text-black'}`}>
                    <span>{isBn ? 'দাম' : 'Price'}</span>
                    {priceFiltered && (
                      <button onClick={() => setPriceSel([null, null])} className={`text-xs font-medium lowercase hover:underline cursor-pointer ${mobileFilterOpen ? 'text-[#fb7185]' : 'text-brand-700'}`}>
                        {isBn ? 'মুছুন' : 'clear'}
                      </button>
                    )}
                  </h3>
                  <div className="price-range relative h-5">
                    <div className={`absolute top-1/2 -translate-y-1/2 h-1.5 w-full rounded-full ${mobileFilterOpen ? 'bg-[#3a2a2e]' : 'bg-rose-100'}`} />
                    <div
                      className="absolute top-1/2 -translate-y-1/2 h-1.5 rounded-full bg-rose-600"
                      style={{ left: `${pct(curMin)}%`, right: `${100 - pct(curMax)}%` }}
                    />
                    <input type="range" min={lo} max={hi} step={10} value={curMin} aria-label="Minimum price"
                      onChange={(e) => setMin(Number(e.target.value))} />
                    <input type="range" min={lo} max={hi} step={10} value={curMax} aria-label="Maximum price"
                      onChange={(e) => setMax(Number(e.target.value))} />
                  </div>
                  <div className={`flex items-center justify-between text-sm font-bold ${mobileFilterOpen ? 'text-[#fda4af]' : 'text-black'}`}>
                    <span className={`rounded-lg border px-2.5 py-1 ${mobileFilterOpen ? 'border-[#3a2a2e] bg-[#261b1e]' : 'border-rose-200'}`}>৳{formatNumber(curMin)}</span>
                    <span className={`rounded-lg border px-2.5 py-1 ${mobileFilterOpen ? 'border-[#3a2a2e] bg-[#261b1e]' : 'border-rose-200'}`}>৳{formatNumber(curMax)}</span>
                  </div>
                </div>
              );
            })()}

            {brandOptions.length > 0 && (
              <div className={`rounded-2xl p-4 sm:p-5 border shadow-2xs space-y-3 ${mobileFilterOpen ? 'bg-[#1c1416] border-[#3a2a2e]' : 'bg-white border-rose-200/60'}`}>
                <h3 className={`font-semibold text-sm uppercase tracking-wider flex items-center justify-between ${mobileFilterOpen ? 'text-[#fbf5ec]' : 'text-black'}`}>
                  <span>{isBn ? 'ব্র্যান্ড' : 'Brand'}</span>
                  {selectedBrands.length > 0 && (
                    <button onClick={() => setSelectedBrands([])} className={`text-xs font-medium lowercase hover:underline cursor-pointer ${mobileFilterOpen ? 'text-[#fb7185]' : 'text-brand-700'}`}>
                      {isBn ? 'মুছুন' : 'clear'}
                    </button>
                  )}
                </h3>
                <div className="space-y-1 text-sm">
                  {brandOptions.map((b) => (
                    <label key={b.name} className={`flex items-center justify-between py-1.5 px-1 rounded-lg cursor-pointer select-none ${mobileFilterOpen ? 'hover:bg-[#261b1e]' : 'hover:bg-rose-50'}`}>
                      <span className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={selectedBrands.includes(b.name)}
                          onChange={() => toggleBrand(b.name)}
                          className="w-4 h-4 rounded accent-rose-600 cursor-pointer"
                        />
                        <span className={`font-semibold ${mobileFilterOpen ? 'text-[#fbf5ec]' : 'text-black'}`}>{b.name}</span>
                      </span>
                      <span className={mobileFilterOpen ? 'text-[#bdb2b5]' : 'text-black'}>{formatNumber(b.count)}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            </div>

            {mobileFilterOpen && (
              <div className="lg:hidden flex-none px-4 py-3 bg-[#110d0f] border-t border-[#3a2a2e]">
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  className="w-full py-3 rounded-xl bg-[#e11d48] hover:bg-[#be123c] text-sm font-bold text-white shadow-sm cursor-pointer"
                >
                  {isBn ? 'প্রয়োগ করুন' : 'Apply'}
                </button>
              </div>
            )}
          </aside>

          {/* Product Grid Area (SoulCove lg:col-span-3) */}
          <div className="lg:col-span-3">
            {isLoadingProducts ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                {Array.from({ length: 8 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
              </div>
            ) : displayedKeys.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4 text-center rounded-3xl bg-white border border-rose-200/60 shadow-2xs">
                <div className="h-16 w-16 rounded-full bg-rose-50 flex items-center justify-center text-slate-400 mb-4 text-3xl">
                  📦
                </div>
                <h3 className="text-lg font-bold text-slate-900 font-heading">
                  {isBn ? 'কোনো পণ্য পাওয়া যায়নি' : 'No products found'}
                </h3>
                <p className="mt-1 text-xs text-slate-800 max-w-sm">
                  {isBn
                    ? 'আপনার নির্বাচিত ফিল্টারে কোনো আইটেম পাওয়া যায়নি। ফিল্টার রিসেট করে আবার দেখুন।'
                    : "We couldn't find items matching your current filters. Try resetting your price or category options."}
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-6 flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-brand-700 to-rose-600 text-white rounded-xl text-xs font-bold hover:opacity-95 shadow-xs cursor-pointer"
                >
                  <span>✨</span>
                  <span>{isBn ? 'সব পণ্য দেখুন' : 'Browse All Products'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Product Cards Grid: 2 cols mobile, 3 cols tablet, 4 cols desktop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                  {paginatedKeys.map((key) => (
                    <ProductCard key={key} productKey={key} />
                  ))}
                </div>

                {/* Infinite scroll sentinel */}
                {hasMore && (
                  <div ref={loadMoreRef} className="flex justify-center py-6" aria-hidden="true">
                    <span className="h-6 w-6 rounded-full border-2 border-rose-200 border-t-rose-600 animate-spin" />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Special 3-Pack Combo Promo Banner */}
      <PromoComboBanner />

      {/* Testimonials */}
      <div className="mt-10">
        <TestimonialCarousel />
      </div>

    </div>
  );
};

export default ShopView;


