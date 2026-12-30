import React, { useState, useEffect, useRef } from 'react';
import { useStore, isSingleQtyItem } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductArtwork from '../components/ProductArtwork';
import ProductCard from '../components/ProductCard';
import ProductDetailSkeleton from '../components/ProductDetailSkeleton';
import ProductAssistPopup from '../components/ProductAssistPopup';
import { trackViewContent } from '../utils/analytics';
import { SITE_CONFIG, getSiteWhatsappUrl } from '../config/siteConfig';
import { hasProductVariants, getEffectiveUnitPrice, isVariantOutOfStock } from '../utils/pricing';

const API_BASE_URL = SITE_CONFIG.apiBaseUrl;

// Product detail view displaying product gallery, specs, pricing, and purchase controls
const ProductDetailView = () => {
  const selectedSlug = useStore((state) => state.selectedProductSlug);
  const navigateTo = useStore((state) => state.navigateTo);
  const openProduct = useStore((state) => state.openProduct);
  const addToCart = useStore((state) => state.addToCart);
  const addMultipleToCart = useStore((state) => state.addMultipleToCart);
  const addComboToCart = useStore((state) => state.addComboToCart);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const isLoadingProducts = useStore((state) => state.isLoadingProducts);
  const fetchProducts = useStore((state) => state.fetchProducts);

  const products = useStore((state) => state.products);
  const productKeys = useStore((state) => state.productKeys);

  const {
    t,
    isBn,
    formatPrice,
    formatNumber,
    getLocalizedName,
    getLocalizedTagline,
    getLocalizedDescription,
    getLocalizedShortDescription,
    getLocalizedLongDescription,
    getLocalizedFeatures
  } = useTranslation();

  const [quantity, setQuantity] = useState(1);
  const [variantQuantities, setVariantQuantities] = useState({});
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState(false);
  const [detailedProduct, setDetailedProduct] = useState(null);
  const [variationError, setVariationError] = useState('');
  const [showStickyBar, setShowStickyBar] = useState(false);
  const variationSectionRef = useRef(null);
  const purchaseActionsRef = useRef(null);
  const baseProduct = products[selectedSlug] ||
    (selectedSlug && Object.values(products).find(p => p.slug === selectedSlug || p.did === selectedSlug || p.id === selectedSlug || p._id === selectedSlug)) ||
    (!selectedSlug && productKeys.length > 0 && products[productKeys[0]]) ||
    (!selectedSlug && Object.values(products).length > 0 && Object.values(products)[0]) ||
    null;

  // The raw detail response can carry brand IDs instead of names; keep the brand already resolved in the store
  const product = detailedProduct
    ? {
        ...baseProduct,
        ...detailedProduct,
        brand: baseProduct ? ((baseProduct.brandNames || []).join(', ') || baseProduct.brand) : '',
        // Prices stay as the store resolved them (bad offer prices dropped), so the page matches the cart
        ...(baseProduct ? { price: baseProduct.price, regularPrice: baseProduct.regularPrice, offerPrice: baseProduct.offerPrice } : {}),
        // Stock also stays as the store resolved it, so an in-stock product with an untracked amount of 0 is not shown as sold out
        ...(baseProduct ? { stockStatus: baseProduct.stockStatus, isOutOfStock: baseProduct.isOutOfStock, stockAmount: baseProduct.stockAmount } : {}),
      }
    : baseProduct;

  const hasVariants = hasProductVariants(product);

  const isOutOfStock = Boolean(
    product?.isOutOfStock ||
    product?.stockStatus === 'outofstock' ||
    product?.stockStatus === 'out_of_stock' ||
    (!hasVariants && product?.stockStatus !== 'instock' && product?.stockAmount === 0)
  );

  const stockAmount = Number(product?.stockAmount != null ? product.stockAmount : (product?.stock != null ? product.stock : 50));
  const isLowStock = !isOutOfStock && stockAmount > 0 && stockAmount <= 10;

  const currentRegularPrice = Math.max(Number(product?.regularPrice) || 0, Number(product?.price) || 0);
  const hasOfferPrice = product?.offerPrice != null && !isNaN(Number(product.offerPrice)) && Number(product.offerPrice) > 0 && Number(product.offerPrice) < currentRegularPrice;
  const currentOfferPrice = hasOfferPrice ? Number(product.offerPrice) : currentRegularPrice;

  const hasDiscount = hasOfferPrice;

  let displayRegularPrice = currentRegularPrice;
  let displayOfferPrice = currentOfferPrice;
  let displayHasDiscount = hasDiscount;
  let minPrice = currentOfferPrice;
  let maxPrice = currentOfferPrice;
  let isRange = false;

  let anySelected = false;
  let totalSelectedQuantity = 0;

  if (hasVariants) {
    let totalSelectedPrice = 0;
    let totalSelectedRegularPrice = 0;
    
    Object.entries(variantQuantities).forEach(([size, q]) => {
      if (q > 0) {
        anySelected = true;
        totalSelectedQuantity += q;
        const v = product?.variants?.find(va => va.size === size);
        if (v) {
          const vOffer = getEffectiveUnitPrice(v, currentOfferPrice);
          const vReg = Number(v.regularPrice > 0 ? v.regularPrice : (v.price || vOffer));
          totalSelectedPrice += vOffer * q;
          totalSelectedRegularPrice += vReg * q;
        }
      }
    });

    if (anySelected) {
      displayOfferPrice = totalSelectedPrice;
      displayRegularPrice = totalSelectedRegularPrice;
      displayHasDiscount = displayRegularPrice > displayOfferPrice;
      isRange = false;
    } else {
      const prices = product?.variants?.filter(v => !isVariantOutOfStock(v)).map(v => getEffectiveUnitPrice(v, currentOfferPrice)).filter(p => p > 0) || [];
      const fallbackPrices = prices.length > 0 ? prices : (product?.variants?.map(v => getEffectiveUnitPrice(v, currentOfferPrice)).filter(p => p > 0) || []);
      if (fallbackPrices.length > 0) {
        minPrice = Math.min(...fallbackPrices);
        maxPrice = Math.max(...fallbackPrices);
        if (minPrice !== maxPrice) isRange = true;
      }
    }
  } else {
    // Multiply by quantity for simple products
    displayOfferPrice = currentOfferPrice * quantity;
    displayRegularPrice = currentRegularPrice * quantity;
    displayHasDiscount = displayRegularPrice > displayOfferPrice;
  }

  const localizedName = getLocalizedName(product);
  const localizedTagline = getLocalizedTagline(product);
  const localizedDescription = getLocalizedDescription(product);
  const localizedShortDescription = getLocalizedShortDescription ? getLocalizedShortDescription(product) : '';
  const localizedLongDescription = getLocalizedLongDescription ? getLocalizedLongDescription(product) : localizedDescription;
  // Plain text for comparison: drop tags, decode &amp;, collapse whitespace
  const toPlain = (html) => (html || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
  const cleanShort = toPlain(localizedShortDescription);
  const cleanLong = toPlain(localizedLongDescription);
  // Hide the short text when it repeats (or is part of) the full description shown below
  const hasDistinctShortDesc = cleanShort.length > 0 && cleanShort !== cleanLong && !cleanLong.includes(cleanShort);
  const localizedFeatures = getLocalizedFeatures(product);

  // Slug whose detail was already fetched; the effect re-runs when isLoadingProducts toggles, so this stops a refetch loop
  const fetchedDetailSlugRef = useRef(null);

  useEffect(() => {
    const fetchSingle = async () => {
      if (!selectedSlug) return;
      if (isLoadingProducts) return; // Wait for the main list to resolve itemType first
      if (fetchedDetailSlugRef.current === selectedSlug) return;
      fetchedDetailSlugRef.current = selectedSlug;

      setIsFetchingDetail(true);
      let type = 'product';
      if (baseProduct && baseProduct.itemType === 'item') {
        type = 'item';
      }
      const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
      let url = `${cleanBase}/api/v1/${type}s/${selectedSlug}`;
      try {
        let res = await fetch(url);
        if (!res.ok && type === 'product') {
          url = `${cleanBase}/api/v1/items/${selectedSlug}`;
          res = await fetch(url);
          if (res.ok) type = 'item';
        }
        if (res.ok) {
          const json = await res.json();
          const fetchedObj = json?.data || json;
          if (fetchedObj && (fetchedObj.id || fetchedObj._id || fetchedObj.slug)) {
            setDetailedProduct(fetchedObj);
            if (!products[selectedSlug] || !products[selectedSlug].variants) {
              fetchProducts(selectedSlug, type);
            }
          }
        }
      } catch (err) {
        console.error('Failed to fetch single product details:', err);
      } finally {
        setIsFetchingDetail(false);
      }
    };
    fetchSingle();
  }, [selectedSlug, baseProduct?.itemType, isLoadingProducts]);

  useEffect(() => {
    if (product) {
      trackViewContent(product);
      setSelectedImage(null);
      setQuantity(1);
      setVariantQuantities({});
      setSelectedVariant(null);
      setVariationError('');
    }
  }, [product?.id]);

  useEffect(() => {
    const el = purchaseActionsRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShowStickyBar(false);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickyBar(!entry.isIntersecting);
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product?.id, isOutOfStock]);

  const resolveImgUrl = (img) => {
    if (!img || typeof img !== 'string') return null;
    const trimmed = img.trim();
    if (!trimmed || trimmed === '#' || trimmed === '/#' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'undefined') {
      return null;
    }
    const cleanBase = (API_BASE_URL || 'https://api.surokkha.shop').replace(/\/$/, '');
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      try {
        const urlObj = new URL(trimmed);
        if ((urlObj.hostname === 'localhost' || urlObj.hostname === '127.0.0.1') && urlObj.pathname.startsWith('/uploads')) {
          return cleanBase ? `${cleanBase}${urlObj.pathname}${urlObj.search}` : trimmed;
        }
      } catch (_) { }
      return trimmed;
    }
    if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
      return trimmed;
    }
    const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
  };

  const toHighRes = (url) => {
    if (!url || typeof url !== 'string') return url;
    return url.replace(/\/thumb_([^/]+)$/, '/$1').replace(/\/thumb\/([^/]+)$/, '/$1');
  };

  const primaryCandidate = product?.featuredImage || product?.featured_image || product?.imageUrl || product?.image_url || product?.product_image || product?.image || (Array.isArray(product?.images) && product.images.length > 0 ? product.images[0] : null) || (Array.isArray(product?.gallery) && product.gallery.length > 0 ? product.gallery[0] : null);

  const baseRawImages = (Array.isArray(product?.images) && product.images.length > 0) ? product.images : ((Array.isArray(product?.gallery) && product.gallery.length > 0) ? product.gallery : (primaryCandidate ? [primaryCandidate] : []));
  const variantImages = hasVariants ? (product?.variants?.map(v => v.imageUrl).filter(Boolean) || []) : [];
  // Featured image (imageUrl) is shown first; gallery and variant images follow as thumbnails
  const rawImages = Array.from(new Set([primaryCandidate, ...baseRawImages, ...variantImages].filter(Boolean)));
  
  const galleryImages = rawImages
    .map(toHighRes)
    .map(resolveImgUrl)
    .filter((url, i, arr) => url && arr.indexOf(url) === i);

  const otherKeys = productKeys.filter((k) => {
    if (k === product?.id || k === product?.slug) return false;
    const p = products[k];
    if (!p) return false;
    const isOut = Boolean(p.isOutOfStock || p.stockStatus === 'outofstock' || p.stockStatus === 'out_of_stock' || p.stockAmount === 0);
    return !isOut;
  }).slice(0, 8); // best sellers first (productKeys are sorted by order count): 2 rows of 4

  // Validates variation selection and navigates to checkout with selected items
  const handleBuyNow = () => {
    if (isOutOfStock) return;
    const cartProductKey = product.slug || product.id;
    if (hasVariants) {
      const selectedVariants = Object.entries(variantQuantities).filter(([_, q]) => q > 0);
      if (selectedVariants.length === 0) {
        setVariationError(isBn ? 'অনুগ্রহ করে অন্তত একটি ভেরিয়েশনের পরিমাণ নির্বাচন করুন' : 'Please select quantity for at least one variation');
        variationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      setVariationError('');
      const variantsData = selectedVariants.map(([size, q]) => {
        const v = product.variants.find(va => va.size === size);
        return { variant: v, quantity: q };
      }).filter(item => item.variant);
      addMultipleToCart(cartProductKey, variantsData, false);
    } else {
      addToCart(cartProductKey, quantity, false, null);
    }
    navigateTo('checkout');
  };

  // Validates variation selection and adds selected items to cart drawer
  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const cartProductKey = product.slug || product.id;
    if (hasVariants) {
      const selectedVariants = Object.entries(variantQuantities).filter(([_, q]) => q > 0);
      if (selectedVariants.length === 0) {
        setVariationError(isBn ? 'অনুগ্রহ করে অন্তত একটি ভেরিয়েশনের পরিমাণ নির্বাচন করুন' : 'Please select quantity for at least one variation');
        variationSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      setVariationError('');
      const variantsData = selectedVariants.map(([size, q]) => {
        const v = product.variants.find(va => va.size === size);
        return { variant: v, quantity: q };
      }).filter(item => item.variant);
      addMultipleToCart(cartProductKey, variantsData, true);
    } else {
      addToCart(cartProductKey, quantity, true, null);
    }
    openCartDrawer();
  };

  if (isLoadingProducts && (!product || !product.id)) {
    return <ProductDetailSkeleton />;
  }

  // Not in the loaded list yet: wait for the single-product lookup before saying "not found"
  if (!product && selectedSlug && (isFetchingDetail || fetchedDetailSlugRef.current !== selectedSlug)) {
    return <ProductDetailSkeleton />;
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-slate-50 border border-slate-200 text-slate-400 flex items-center justify-center text-4xl shadow-inner">
          🔍
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900">
          {isBn ? 'পণ্যটি খুঁজে পাওয়া যায়নি' : 'Product Not Found'}
        </h2>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white font-bold text-xs sm:text-sm hover:bg-slate-800 transition cursor-pointer shadow-md"
          >
            <span>{isBn ? 'সকল পণ্য দেখুন' : 'Browse Products'}</span>
            <span>→</span>
          </button>
        </div>
      </div>
    );
  }

  if (!isLoadingProducts && isOutOfStock) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-6">
        <div className="w-20 h-20 mx-auto rounded-full bg-rose-50 border border-rose-200 text-rose-500 flex items-center justify-center text-4xl shadow-inner">
          📦
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900">
          {isBn ? 'পণ্যটি বর্তমানে স্টকে নেই' : 'Product Currently Out of Stock'}
        </h2>
        <p className="text-xs sm:text-sm text-black max-w-md mx-auto leading-relaxed">
          {isBn
            ? 'দুঃখিত, আপনি যে পণ্যটি দেখছেন তা বর্তমানে আউট অব স্টক রয়েছে। আমাদের স্টকে থাকা অন্যান্য প্রিমিয়াম সামগ্রী দেখতে শপ ভিজিট করুন।'
            : 'Sorry, the product you are looking for is currently out of stock. Please browse our active in-stock collection.'}
        </p>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 text-white font-bold text-xs sm:text-sm hover:bg-slate-800 transition cursor-pointer shadow-md"
          >
            <span>{isBn ? 'সকল ইন-স্টক পণ্য দেখুন' : 'Browse In-Stock Products'}</span>
            <span>→</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-2.5 pb-24 sm:py-6 space-y-3 sm:space-y-7 overflow-x-hidden">

      {product.freeDelivery && (
        <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3">
          <span className="text-2xl leading-none">🚚</span>
          <div>
            <div className="text-sm sm:text-base font-extrabold text-emerald-900">
              {isBn ? 'এই প্রোডাক্টের সাথে পাবেন ফ্রি হোম ডেলিভারি!' : 'Free home delivery with this product!'}
            </div>
            <div className="text-xs sm:text-sm text-black mt-0.5">
              {isBn ? 'এই প্রোডাক্টটি অর্ডারে থাকলে পুরো অর্ডারে কোনো ডেলিভারি চার্জ লাগবে না।' : 'With this product in your order, there is no delivery charge on the whole order.'}
            </div>
          </div>
        </div>
      )}

      {/* Breadcrumb Navigation */}
      <button
        type="button"
        onClick={() => (window.history.length > 1 ? window.history.back() : navigateTo('shop'))}
        className="sm:hidden inline-flex items-center gap-1.5 bg-[#e11d48] hover:bg-[#be123c] text-white font-bold text-xs px-3 py-2 rounded-[10px] shadow-sm cursor-pointer active:scale-95 transition"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 19l-7-7 7-7" />
        </svg>
        <span style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}>
          {isBn ? 'ফিরে যান' : 'Back'}
        </span>
      </button>
      <div className="hidden sm:flex items-center gap-2 !mt-3 text-xs font-medium text-black">
        <button onClick={() => navigateTo('home')} className="hover:text-brand-700 cursor-pointer">
          {t('product_detail.breadcrumb_home', 'Home')}
        </button>
        <span>/</span>
        <button onClick={() => navigateTo('home')} className="hover:text-brand-700 cursor-pointer">
          {t('product_detail.breadcrumb_products', 'Products')}
        </button>
        <span>/</span>
        <span className="text-slate-900 font-bold">{localizedName}</span>
      </div>

      {/* PRODUCT DETAILS MAIN GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-[40%_50%] gap-3.5 sm:gap-6 lg:gap-x-[10%] items-start">

        {/* Product Large Visual Presentation & Gallery */}
        <div className="space-y-3">
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden aspect-square w-full sm:max-w-md lg:max-w-none mx-auto relative shadow-xs">
            <ProductArtwork
              productKey={product}
              customImageUrl={selectedImage || (galleryImages.length > 0 ? galleryImages[0] : primaryCandidate)}
              sizeClass="w-full h-full aspect-square"
              imgClassName="w-full h-full object-cover object-center"
            />
            {isOutOfStock && (
              <div className="absolute inset-0 bg-slate-900/40 flex items-center justify-center pointer-events-none z-10">
                <span className="bg-rose-600 text-white text-xs sm:text-sm font-black px-4 py-1.5 rounded-full shadow-lg uppercase tracking-wider">
                  {isBn ? 'আউট অব স্টক' : 'Out of Stock'}
                </span>
              </div>
            )}
          </div>

          {/* Thumbnail Gallery (If multiple gallery images exist) */}
          {galleryImages && galleryImages.length > 1 && (
            <div className="flex items-center justify-center gap-2.5 overflow-x-auto pb-1 scrollbar-thin max-w-md lg:max-w-none mx-auto">
              {galleryImages.map((imgUrl, idx) => {
                const currentActive = selectedImage || galleryImages[0];
                const isSelected = currentActive === imgUrl;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(imgUrl)}
                    aria-label={`${localizedName} thumbnail ${idx + 1}`}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 aspect-square rounded-xl overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer p-0.5 bg-white ${isSelected
                        ? 'border-brand-700 shadow-xs ring-2 ring-brand-700/20'
                        : 'border-slate-200 hover:border-brand-300 opacity-70 hover:opacity-100'
                      }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${localizedName} thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover rounded-lg"
                      loading="lazy"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-2.5 sm:space-y-5">
          <div>
            {product.brand && !/^[0-9a-f]{12,}$/i.test(String(product.brand).trim()) && (
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-black uppercase tracking-wide">
                  {t('brand', 'Brand')}: {product.brand}
                </span>
              </div>
            )}
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-heading font-extrabold text-slate-900 leading-tight">
              {localizedName}
            </h1>
            {hasDistinctShortDesc && (
              <p className="text-xs sm:text-sm text-black leading-relaxed mt-1.5">
                {cleanShort}
              </p>
            )}
          </div>

          {/* Active dashboard Direct Offer on this product */}
          {product?.directOffer && (
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
              <span className="font-bold text-slate-900">{product.directOffer.name}:</span>
              {product.directOffer.discountPercent > 0 && (
                <span className="rounded-full bg-rose-100 px-2.5 py-0.5 font-bold text-rose-700">
                  {isBn ? `${formatNumber(product.directOffer.discountPercent)}% ছাড়` : `${product.directOffer.discountPercent}% OFF`}
                </span>
              )}
              {product.directOffer.freeDelivery && (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-700">
                  {isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                </span>
              )}
            </div>
          )}

          {/* Price display with Offer Price and struck-through Regular Price */}
          <div className="border-y border-slate-200/80 py-2 sm:py-3">
            <div className="flex items-center justify-between gap-4">
              <div className="flex flex-wrap items-baseline gap-3 sm:gap-4">
                <div>
                  <span className={`text-3xl sm:text-4xl font-extrabold font-heading ${isOutOfStock ? 'text-black' : 'text-[#E11D48]'}`}>
                    {hasVariants && !anySelected && isRange ? `${formatPrice(minPrice)} - ${formatPrice(maxPrice)}` : (hasVariants && !anySelected && !isRange ? formatPrice(minPrice) : formatPrice(displayOfferPrice))}
                  </span>
                </div>
                {displayHasDiscount && (
                  <div className="pl-3 border-l border-slate-200 flex items-baseline self-end mb-1">
                    <span className="text-lg sm:text-xl text-slate-400 line-through font-normal">
                      {formatPrice(displayRegularPrice)}
                    </span>
                  </div>
                )}
              </div>

              {/* Right Side: Out of Stock Badge */}
              <div className="flex-shrink-0">
                {isOutOfStock ? (
                  <span className="text-[11px] font-bold text-rose-800 bg-rose-50 border border-rose-300 px-3 py-1 rounded-full uppercase tracking-wider flex items-center gap-1 shadow-2xs">
                    <span>🚫</span>
                    <span>{isBn ? 'বর্তমানে আউট অব স্টক' : 'Currently Out of Stock'}</span>
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {isLowStock && (
            <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-rose-50 border border-rose-300 rounded-2xl p-3 sm:p-4 space-y-1.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-base sm:text-xl shrink-0">🔥</span>
                  <p className="text-xs sm:text-sm font-extrabold text-rose-950 leading-snug">
                    {isBn ? `স্টক সীমিত! মাত্র ${formatNumber(stockAmount)}টি বাকি আছে!` : `Limited Stock! Only ${stockAmount} units remaining!`}
                  </p>
                </div>
                <span className="text-[11px] font-black bg-rose-600 text-white px-2.5 py-0.5 rounded-full shadow-xs whitespace-nowrap shrink-0">
                  {isBn ? `অনলি ${formatNumber(stockAmount)}টি বাকি` : `Only ${stockAmount} left`}
                </span>
              </div>
              <p className="text-[11px] text-rose-700 leading-snug">
                {isBn ? 'স্টক দ্রুত শেষ হচ্ছে, এখনই আপনার অর্ডার নিশ্চিত করুন।' : 'High demand item. Complete your order before it runs out.'}
              </p>
            </div>
          )}


          {/* Detailed Description */}
          <div
            className="bg-white border border-slate-200 p-3 sm:p-4 rounded-xl shadow-xs"
            style={isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : undefined}
          >
            <h3 className="text-sm sm:text-base font-bold tracking-wide text-slate-900 mb-1">
              {t('productDescriptionHeading', 'Product Description')}
            </h3>
            <div
              className="text-sm sm:text-base text-slate-800 leading-relaxed [&_p]:my-1 [&_p:empty]:hidden [&_br+br]:hidden [&_h1]:my-1 [&_h2]:my-1 [&_h3]:my-1 [&_ul]:my-1"
              dangerouslySetInnerHTML={{ __html: localizedLongDescription || localizedDescription }}
            />
          </div>

          {/* Variations Selection & Quantity */}
          {hasVariants ? (
            <div ref={variationSectionRef} className="pt-2 pb-1 border-t border-slate-100 space-y-3">
              <h3 className="text-sm sm:text-base font-bold uppercase tracking-wider text-slate-800 mb-2">
                {isBn ? 'ভেরিয়েশন ও পরিমাণ নির্বাচন করুন' : 'Select Variations & Quantity'}
              </h3>
              {variationError && (
                <div role="alert" className="bg-rose-50 border border-rose-300 text-rose-700 text-xs sm:text-sm font-bold px-3 py-2 rounded-xl flex items-center gap-2">
                  <span>⚠</span>
                  <span>{variationError}</span>
                </div>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {product.variants.map((v, i) => {
                  const qty = variantQuantities[v.size] || 0;
                  const vOutOfStock = isOutOfStock || isVariantOutOfStock(v);
                  const vPrice = getEffectiveUnitPrice(v, currentOfferPrice);
                  const vReg = Number(v.regularPrice > 0 ? v.regularPrice : (v.price || 0));
                  const isSelected = !vOutOfStock && (qty > 0 || selectedVariant?.size === v.size);
                  return (
                    <div
                      key={i}
                      onClick={() => {
                        if (vOutOfStock) return;
                        setSelectedVariant(v);
                        if (v.imageUrl) {
                          const resolved = resolveImgUrl(v.imageUrl);
                          if (resolved) setSelectedImage(resolved);
                        }
                      }}
                      className={`relative flex flex-col items-center justify-between p-2 sm:p-3 rounded-xl border transition-all text-center gap-1.5 ${vOutOfStock
                          ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                          : isSelected
                            ? 'border-brand-600 bg-brand-50 shadow-xs ring-1 ring-brand-600/30 cursor-pointer'
                            : 'border-slate-200 bg-white hover:border-brand-300 hover:bg-slate-50 cursor-pointer'
                        }`}
                    >
                      {vOutOfStock && (
                        <span className="absolute top-1.5 right-1.5 z-10 bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                          {isBn ? 'স্টক শেষ' : 'Out of Stock'}
                        </span>
                      )}
                      <div className="w-full aspect-square bg-white rounded-lg overflow-hidden border border-slate-100 flex items-center justify-center p-1 mb-0.5">
                        {v.imageUrl ? (
                          <img src={resolveImgUrl(v.imageUrl)} alt={v.size} className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-slate-300 text-3xl">📦</div>
                        )}
                      </div>

                      <div className="w-full flex-1 flex flex-col justify-center min-h-[2.25rem] min-w-0">
                        <span className="font-bold text-slate-800 text-xs sm:text-sm leading-tight line-clamp-2 break-words">
                          {v.size}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-center gap-1.5 font-mono">
                        <span className="text-xs sm:text-sm font-extrabold text-[#E11D48]">
                          {formatPrice(vPrice)}
                        </span>
                        {vReg > vPrice && (
                          <span className="text-[11px] text-slate-400 line-through">
                            {formatPrice(vReg)}
                          </span>
                        )}
                      </div>

                      <div className="w-full flex justify-center mt-auto pt-1 pb-1">
                        <div className="flex items-center justify-between w-full max-w-[120px] px-1 py-0.5 border border-slate-200 bg-white rounded-lg shadow-sm" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={vOutOfStock}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (vOutOfStock) return;
                              setVariantQuantities(prev => ({
                                ...prev,
                                [v.size]: Math.max(0, (prev[v.size] || 0) - 1)
                              }));
                              setSelectedVariant(v);
                              if (v.imageUrl) {
                                const resolved = resolveImgUrl(v.imageUrl);
                                if (resolved) setSelectedImage(resolved);
                              }
                            }}
                            className={`w-7 h-7 flex items-center justify-center rounded-md font-extrabold text-base transition-colors ${vOutOfStock ? 'text-slate-400 cursor-not-allowed' : 'text-[#E11D48] hover:bg-rose-50 hover:text-[#BE123C]'}`}
                          >
                            -
                          </button>
                          <span className="w-6 text-center font-extrabold text-slate-900 text-sm">{qty}</span>
                          <button
                            type="button"
                            disabled={vOutOfStock}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (vOutOfStock) return;
                              setVariationError('');
                              setVariantQuantities(prev => ({
                                ...prev,
                                [v.size]: (prev[v.size] || 0) + 1
                              }));
                              setSelectedVariant(v);
                              if (v.imageUrl) {
                                const resolved = resolveImgUrl(v.imageUrl);
                                if (resolved) setSelectedImage(resolved);
                              }
                            }}
                            className={`w-7 h-7 flex items-center justify-center rounded-md font-extrabold text-base transition-colors ${vOutOfStock ? 'text-slate-400 cursor-not-allowed' : 'text-[#E11D48] hover:bg-rose-50 hover:text-[#BE123C]'}`}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="pt-2 space-y-3">
              <div className="flex items-center gap-4">
                <span
                  className="text-sm sm:text-base font-bold text-slate-800"
                  style={isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : undefined}
                >
                  {t('quantity', 'Quantity:')}
                </span>
                <div className={`inline-flex items-center border rounded-xl ${isOutOfStock ? 'border-slate-200 bg-slate-100 opacity-60' : 'border-slate-300 bg-slate-50'}`}>
                  <button
                    type="button"
                    disabled={isOutOfStock}
                    onClick={() => !isOutOfStock && setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className={`px-3 py-2 font-extrabold text-base sm:text-lg leading-none ${isOutOfStock ? 'text-slate-400 cursor-not-allowed' : 'text-[#E11D48] hover:text-[#BE123C] cursor-pointer'}`}
                  >
                    -
                  </button>
                  <span className="px-4 py-2 text-sm sm:text-base font-bold text-slate-900 bg-white min-w-[2.5rem] text-center">
                    {formatNumber(quantity)}
                  </span>
                  <button
                    type="button"
                    disabled={isOutOfStock || isSingleQtyItem(product)}
                    onClick={() => !isOutOfStock && !isSingleQtyItem(product) && setQuantity((q) => Math.min(10, q + 1))}
                    aria-label="Increase quantity"
                    className={`px-3 py-2 font-extrabold text-base sm:text-lg leading-none ${isOutOfStock || isSingleQtyItem(product) ? 'text-slate-400 cursor-not-allowed' : 'text-[#E11D48] hover:text-[#BE123C] cursor-pointer'}`}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          <div ref={purchaseActionsRef} className="pt-1 space-y-2.5">
            {hasVariants && anySelected && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-slate-900">
                  <span>
                    {isBn
                      ? `নির্বাচিত আইটেম: ${formatNumber(totalSelectedQuantity)}টি`
                      : `Selected: ${totalSelectedQuantity} item${totalSelectedQuantity > 1 ? 's' : ''}`}
                  </span>
                  <span className="text-[#E11D48] font-extrabold font-mono">
                    {isBn ? `মোট: ${formatPrice(displayOfferPrice)}` : `Total: ${formatPrice(displayOfferPrice)}`}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[11px] text-slate-700">
                  {Object.entries(variantQuantities)
                    .filter(([_, q]) => q > 0)
                    .map(([size, q]) => (
                      <span key={size} className="bg-white border border-slate-200 rounded-md px-2 py-0.5 font-semibold break-words">
                        {size} × {formatNumber(q)}
                      </span>
                    ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3 pt-1">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                aria-label={`${isBn ? 'কার্টে রাখুন' : 'Add to Cart'} - ${localizedName}`}
                style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
                className={`w-full text-sm font-bold py-3.5 px-2 sm:px-4 rounded-xl border transition flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${isOutOfStock
                    ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                    : 'bg-[#E11D48] hover:bg-[#BE123C] text-white border-[#E11D48] shadow-md cursor-pointer'
                  }`}
              >
                <svg className={`w-4 h-4 shrink-0 ${isOutOfStock ? 'text-slate-400' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'কার্টে রাখুন' : 'Add to Cart')}</span>
              </button>
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleBuyNow}
                aria-label={`${isBn ? 'অর্ডার করুন' : 'Buy Now'} - ${localizedName}`}
                style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
                className={`w-full text-sm font-bold py-3.5 px-2 sm:px-4 rounded-xl transition flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap ${isOutOfStock
                    ? 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-300'
                    : 'bg-[#6B0F1A] hover:bg-[#4A0A12] text-white shadow-md cursor-pointer'
                  }`}
              >
                <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'অর্ডার করুন' : 'Buy Now')}</span>
                {!isOutOfStock && (
                  <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {!product.freeDelivery && (
            <div
              className="bg-white border border-slate-200 p-3 sm:p-4 rounded-xl shadow-xs flex items-start gap-3 text-sm sm:text-base text-slate-700"
              style={isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : undefined}
            >
              <div className="w-9 h-9 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17a2 2 0 11-4 0 2 2 0 014 0zM19 17a2 2 0 11-4 0 2 2 0 014 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16V6a1 1 0 00-1-1H4a1 1 0 00-1 1v10a1 1 0 001 1h1m8-1a1 1 0 01-1 1H9m4-1V8a1 1 0 011-1h2.586a1 1 0 01.707.293l3.414 3.414a1 1 0 01.293.707V16a1 1 0 01-1 1h-1m-6-1a1 1 0 001 1h1M5 17a2 2 0 104 0m-4 0a2 2 0 114 0m6 0a2 2 0 104 0m-4 0a2 2 0 114 0" />
                </svg>
              </div>
              <div className="space-y-0.5 leading-relaxed min-w-0">
                <div className="text-sm sm:text-base font-bold text-slate-900">
                  {isBn ? 'ডেলিভারি চার্জ ও সময়' : 'Delivery Charge & Time'}
                </div>
                <div className="text-xs sm:text-sm break-words">
                  {isBn
                    ? 'ঢাকা সিটি / ঢাকার ভেতরে - ৳৭০ · ঢাকার বাইরে - ৳১২০'
                    : 'Inside Dhaka - ৳70 · Outside Dhaka - ৳120'}
                </div>
                <div className="text-xs sm:text-sm font-semibold text-emerald-700">
                  {isBn
                    ? '২৪–৭২ ঘণ্টার মধ্যে হোম ডেলিভারি।'
                    : 'Home delivery within 24–72 hours.'}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* FULL PRODUCT DETAILS & TECHNICAL SPECIFICATIONS SECTION (ABOVE OTHER PRODUCTS) */}
      {(() => {
        const rawSpecs = (isBn ? product.specifications_bn : product.specifications) || product.specifications || product.technicalSpecs || {};
        let specsObj = {};
        if (Array.isArray(rawSpecs)) {
          rawSpecs.forEach((entry) => {
            if (entry && typeof entry === 'object') {
              const k = entry.key || entry.label || entry.name;
              const v = entry.value || entry.val || entry.content;
              if (k && v != null) specsObj[k] = v;
            }
          });
        } else if (rawSpecs && typeof rawSpecs === 'object') {
          specsObj = rawSpecs;
        }
        const entries = Object.entries(specsObj);
        const hasSpecs = entries.length > 0;

        const activeBenefits = (isBn ? product.benefits_bn : product.benefits) || product.benefits || [];
        const hasBenefits = Array.isArray(activeBenefits) && activeBenefits.length > 0;
        const hasFeatures = Array.isArray(localizedFeatures) && localizedFeatures.length > 0;
        const hasRightSide = hasBenefits || hasFeatures;

        if (!hasSpecs && !hasRightSide) return null;

        return (
          <div className="pt-8 border-t border-slate-200/90 space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-heading font-extrabold text-slate-900">
                {isBn ? 'পণ্যের বিস্তারিত স্পেসিফিকেশন' : 'Product Details & Specifications'}
              </h2>
              <p className="text-xs text-black mt-0.5">
                {isBn ? 'পণ্যের গুণগত বৈশিষ্ট্য ও বিস্তারিত বিবরণ' : 'Detailed product characteristics and quality specifications'}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Technical Specifications */}
              {hasSpecs && (
                <div className={`${hasRightSide ? 'lg:col-span-6' : 'lg:col-span-12'} bg-slate-50/90 border border-slate-200 rounded-2xl p-5 space-y-4`}>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-brand-600"></span>
                      <span>{t('specs_title', 'Technical & Quality Specifications')}</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {entries.map(([label, val], idx) => (
                      <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                        <span className="text-[11px] text-black block font-semibold">{label}:</span>
                        <span className="font-bold text-slate-900 mt-0.5 block">{String(val)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Key Features & Benefits */}
              {hasRightSide && (
                <div className={`${hasSpecs ? 'lg:col-span-6' : 'lg:col-span-12'} bg-slate-50/90 border border-slate-200 rounded-2xl p-5 space-y-4`}>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                    <span>{isBn ? 'মূল বৈশিষ্ট্য ও সুবিধাসমূহ' : 'Key Characteristics & Benefits'}</span>
                  </h3>

                  {hasBenefits ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-800">
                      {activeBenefits.map((b, idx) => {
                        const title = typeof b === 'object' ? (b.title || '') : b;
                        const desc = typeof b === 'object' ? (b.desc || b.description || '') : '';
                        return (
                          <div key={idx} className="bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs text-left">
                            <div className="flex items-center gap-1.5 font-bold text-slate-900">
                              <span className="text-brand-700">✓</span>
                              <span>{title}</span>
                            </div>
                            {desc && <p className="text-[11px] text-black mt-1 leading-relaxed font-normal">{desc}</p>}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-800">
                      {localizedFeatures.map((f, idx) => (
                        <div key={idx} className="flex items-center gap-2 bg-white p-3 rounded-xl border border-slate-200/70 shadow-2xs">
                          <span className="text-brand-700 font-bold">✓</span>
                          <span className="font-semibold text-slate-900">{f}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* DYNAMIC SECTIONS & FAQS (New Schema Support) */}
      {(() => {
        const activeSections = (isBn ? product.sections_bn : product.sections) || product.sections || [];
        const activeFaqs = (isBn ? product.faqs_bn : product.faqs) || product.faqs || [];

        const validSections = Array.isArray(activeSections) ? activeSections.filter(Boolean) : [];
        const validFaqs = Array.isArray(activeFaqs) ? activeFaqs.filter(Boolean) : [];

        if (validSections.length === 0 && validFaqs.length === 0) return null;

        return (
          <div className="pt-8 border-t border-slate-200/90 space-y-8">
            {/* Custom Content Sections */}
            {validSections.length > 0 && (
              <div className="space-y-6">
                {validSections.map((sec, idx) => {
                  const title = typeof sec === 'object' ? (sec.title || sec.heading || '') : '';
                  const content = typeof sec === 'object' ? (sec.content || sec.body || sec.text || sec.description || '') : String(sec);
                  if (!title && !content) return null;
                  return (
                    <div key={idx} className="bg-white border border-slate-200/80 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-2 text-left">
                      {title && (
                        <h3 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                          {title}
                        </h3>
                      )}
                      {content && (
                        <div className="text-xs sm:text-sm text-black leading-relaxed whitespace-pre-line">
                          {content}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Product FAQs */}
            {validFaqs.length > 0 && (
              <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="text-xl">💬</span>
                  <h3 className="text-base sm:text-lg font-bold font-heading text-slate-900">
                    {isBn ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions (FAQ)'}
                  </h3>
                </div>
                <div className="space-y-3">
                  {validFaqs.map((faq, idx) => {
                    const q = typeof faq === 'object' ? (faq.question || faq.q || faq.title || '') : '';
                    const a = typeof faq === 'object' ? (faq.answer || faq.a || faq.content || '') : String(faq);
                    if (!q && !a) return null;
                    return (
                      <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200/70 shadow-2xs space-y-1.5 text-left">
                        {q && (
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 flex items-start gap-2">
                            <span className="text-brand-700 font-extrabold">Q:</span>
                            <span>{q}</span>
                          </h4>
                        )}
                        {a && (
                          <p className="text-xs text-black pl-5 leading-relaxed">
                            {a}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* ADD MORE PRODUCTS (AFTER PRODUCT) */}
      {otherKeys.length > 0 && (
        <div className="pt-3 sm:pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3
              className="text-base sm:text-lg font-heading font-bold text-slate-900 whitespace-nowrap"
              style={isBn ? { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" } : undefined}
            >
              {isBn ? 'অন্যান্য প্রোডাক্ট' : 'Other Products'}
            </h3>
            <button
              type="button"
              onClick={addComboToCart}
              className="shrink-0 text-xs sm:text-sm font-bold bg-[#E11D48] hover:bg-[#BE123C] text-white py-1.5 px-3 sm:py-2 sm:px-4 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
            >
              {isBn ? 'আরও দেখুন →' : 'See More →'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
            {otherKeys.map((k) => (
              <ProductCard key={k} productKey={k} />
            ))}
          </div>
        </div>
      )}

      {showStickyBar && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 py-2.5 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] flex items-center gap-2">
          <a
            href={getSiteWhatsappUrl(isBn ? `হ্যালো, আমি ${localizedName} সম্পর্কে জানতে চাই` : `Hello, I want to ask about ${localizedName}`)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="w-12 h-11 shrink-0 rounded-xl bg-[#25D366] hover:bg-[#1fb858] text-[#110d0f] flex items-center justify-center shadow-sm transition"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          </a>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleAddToCart}
            style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
            className={`flex-1 min-w-0 h-11 text-xs font-bold px-2 rounded-xl border transition flex items-center justify-center gap-1 whitespace-nowrap ${isOutOfStock
                ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-[#E11D48] hover:bg-[#BE123C] text-white border-[#E11D48] shadow-sm cursor-pointer'
              }`}
          >
            <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'কার্টে রাখুন' : 'Add to Cart')}</span>
          </button>
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={handleBuyNow}
            style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
            className={`flex-1 min-w-0 h-11 text-xs font-bold px-2 rounded-xl transition flex items-center justify-center gap-1 whitespace-nowrap ${isOutOfStock
                ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                : 'bg-[#6B0F1A] hover:bg-[#4A0A12] text-white shadow-sm cursor-pointer'
              }`}
          >
            <span>{isOutOfStock ? (isBn ? 'স্টক শেষ' : 'Out of Stock') : (isBn ? 'অর্ডার করুন' : 'Buy Now')}</span>
          </button>
        </div>
      )}
      <ProductAssistPopup productName={localizedName} isBn={isBn} />
    </div>
  );
};

export default ProductDetailView;
