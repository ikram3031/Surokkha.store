import React, { useEffect, useState } from 'react';
import { ArrowLeft, Minus, Plus, ShoppingBag, Heart, Check, Share2 } from 'lucide-react';
import { useStore, mapApiItemToProduct, getActiveCatalogCollection } from '../../store/useStore';
import { ProductDetailsSkeleton } from '../common/Skeleton';
import { ProductRecommendations } from '../product/ProductRecommendations';
import { trackViewContent } from '../../utils/analytics';
import { apiGetItemById } from '../../services/api';
import { sanitizeRichHtml } from '../../utils/sanitizeHtml';
import { Product } from '../../types';

// Displays comprehensive product specifications, media preview, quantity selector, and cart actions
export const ProductDetailsPage: React.FC = () => {
  const {
    selectedProductId,
    navigateTo,
    addToCart,
    toggleWishlist,
    isInWishlist,
    showNotification,
    products,
    featuredProducts,
    recordRecentlyViewed,
  } = useStore();

  const [quantity, setQuantity] = useState(1);
  const [selectedThumb, setSelectedThumb] = useState(0);
  const [fetchedProduct, setFetchedProduct] = useState<Product | null>(null);

  const storeProduct =
    products.find((p) => p.id === selectedProductId || p.slug === selectedProductId) ||
    featuredProducts.find((p) => p.id === selectedProductId || p.slug === selectedProductId) ||
    products[0];
  const product =
    fetchedProduct && (fetchedProduct.id === selectedProductId || fetchedProduct.slug === selectedProductId)
      ? fetchedProduct
      : storeProduct;

  useEffect(() => {
    setSelectedThumb(0);
    if (!selectedProductId) return;
    let cancelled = false;
    apiGetItemById(selectedProductId, getActiveCatalogCollection())
      .then((res) => {
        if (cancelled) return;
        const p = res?.data || res;
        if (p && (p._id || p.id)) {
          const mapped = mapApiItemToProduct(p);
          setFetchedProduct({
            ...mapped,
            image: mapped.image || storeProduct?.image || '',
            description: mapped.description || storeProduct?.description || '',
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedProductId]);

  useEffect(() => {
    if (product?.id) {
      trackViewContent(product);
      recordRecentlyViewed(product.id);
    }
  }, [product?.id]);

  if (!product) {
    return <ProductDetailsSkeleton />;
  }

  const isWishlisted = isInWishlist(product.id);
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const discountPct = hasDiscount
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  // Adds active product with chosen quantity to cart
  const handleAddToCart = () => {
    addToCart(product, quantity);
  };

  // Shares current product URL or copies link to clipboard
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: product.name,
        text: product.description,
        url: window.location.href,
      }).catch(() => {});
    } else {
      navigator.clipboard?.writeText(window.location.href);
      showNotification('Product link copied to clipboard!');
    }
  };

  const thumbnails = [product.image].filter(Boolean);

  return (
    <div className="w-full pb-16">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
        {/* Back to Shop Link */}
        <button
          onClick={() => navigateTo('shop')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-red-500 hover:text-red-400 mb-6 sm:mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shop</span>
        </button>

        {/* Product Details Layout: Desktop 2-column, Mobile Image First */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-14 items-start">
          {/* LEFT: 1:1 Square Product Image & Gallery */}
          <div className="space-y-4">
            <div className="relative w-full aspect-square rounded-2xl overflow-hidden bg-plexivia-surface border border-plexivia-border shadow-2xl">
              <img
                src={thumbnails[selectedThumb] || product.image}
                alt={product.name}
                className="w-full h-full object-cover object-center"
              />
              <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-plexivia-card/80 border border-plexivia-cyan/30 text-plexivia-cyan text-[10px] font-bold uppercase tracking-wider backdrop-blur-sm">
                {product.category}
              </span>
            </div>

            {/* Thumbnail Selectors */}
            <div className="flex items-center gap-3">
              {thumbnails.map((thumb, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedThumb(idx)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    selectedThumb === idx
                      ? 'border-plexivia-cyan shadow-md shadow-plexivia-cyan/20'
                      : 'border-plexivia-border opacity-70 hover:opacity-100'
                  }`}
                  aria-label={`View image thumbnail ${idx + 1}`}
                >
                  <img
                    src={thumb}
                    alt={`${product.name} angle ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>

          {/* RIGHT: Product Information & Purchase Controls */}
          <div className="text-left space-y-6">
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-plexivia-cyan">
                {product.category}
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-plexivia-white tracking-tight mt-1 font-['Space_Grotesk']">
                {product.name}
              </h2>
              <div className="flex items-baseline flex-wrap gap-3 mt-3">
                <span className="text-2xl sm:text-3xl font-extrabold text-plexivia-white tabular-nums">
                  {product.priceFormatted}
                </span>
                {hasDiscount && (
                  <>
                    <span className="text-base sm:text-lg font-semibold text-plexivia-muted line-through tabular-nums">
                      ৳ {product.originalPrice!.toLocaleString()}
                    </span>
                    {discountPct > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-plexivia-cyan/15 text-plexivia-cyan border border-plexivia-cyan/30">
                        -{discountPct}% OFF
                      </span>
                    )}
                  </>
                )}
                {product.freeDelivery && !product.directOffer && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-plexivia-green/15 text-plexivia-green border border-plexivia-green/30">
                    Free Delivery
                  </span>
                )}
              </div>
              {product.directOffer && (
                <div className="mt-3 inline-flex flex-wrap items-center gap-2 px-3 py-1.5 rounded-xl bg-plexivia-cyan/10 border border-plexivia-cyan/30 text-xs">
                  <span className="font-bold text-plexivia-white">{product.directOffer.name}:</span>
                  {product.directOffer.discountPercent > 0 && (
                    <span className="font-bold text-plexivia-cyan">
                      {product.directOffer.discountPercent}% OFF
                    </span>
                  )}
                  {product.directOffer.freeDelivery && (
                    <span className="font-bold text-plexivia-green">Free Delivery</span>
                  )}
                </div>
              )}
            </div>

            <div className="h-px bg-plexivia-border" />

            {/* Quantity Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-plexivia-muted">
                Quantity:
              </label>
              <div className="inline-flex items-center rounded-xl bg-plexivia-surface border border-plexivia-border p-1">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  className="w-9 h-9 flex items-center justify-center text-plexivia-muted hover:text-plexivia-white disabled:opacity-40 transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-12 text-center text-sm font-bold text-plexivia-white">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-9 h-9 flex items-center justify-center text-plexivia-muted hover:text-plexivia-white transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Action Buttons: Add to Cart & Add to Wishlist */}
            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
              <button
                onClick={handleAddToCart}
                className="w-full sm:flex-1 py-3.5 px-6 bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm sm:text-base rounded-xl transition-all shadow-lg shadow-plexivia-green/20 flex items-center justify-center gap-2 cursor-pointer active:scale-95"
              >
                <ShoppingBag className="w-5 h-5" />
                <span>Add to Cart</span>
              </button>

              <button
                onClick={() => toggleWishlist(product.id)}
                className={`w-full sm:w-auto py-3.5 px-5 rounded-xl border font-semibold text-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  isWishlisted
                    ? 'bg-plexivia-cyan/20 border-plexivia-cyan text-plexivia-cyan'
                    : 'bg-plexivia-surface border-plexivia-border text-plexivia-muted hover:text-plexivia-white hover:border-plexivia-cyan'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current text-plexivia-cyan' : ''}`} />
                <span>{isWishlisted ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
              </button>

              <button
                onClick={handleShare}
                className="p-3.5 rounded-xl bg-plexivia-surface border border-plexivia-border text-plexivia-muted hover:text-plexivia-white hover:border-plexivia-cyan transition-colors hidden sm:flex"
                title="Share product"
                aria-label="Share product"
              >
                <Share2 className="w-4 h-4" />
              </button>
            </div>

            {/* Product Details & Specifications */}
            <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-5 space-y-4">
              <h3 className="text-xs uppercase font-bold tracking-wider text-plexivia-white">
                Product Details
              </h3>
              <div
                className="text-sm text-plexivia-muted leading-relaxed space-y-2 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-plexivia-white [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-plexivia-white [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-plexivia-white [&_strong]:text-plexivia-white [&_b]:text-plexivia-white [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:text-plexivia-cyan [&_a]:underline [&_p:empty]:hidden"
                dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.description) }}
              />

              {product.features && product.features.length > 0 && (
                <div className="pt-2 border-t border-plexivia-border/60 space-y-2">
                  {product.features.map((feat, i) => (
                    <div key={i} className="flex items-center gap-2.5 text-xs text-plexivia-white">
                      <Check className="w-3.5 h-3.5 text-plexivia-cyan flex-shrink-0" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Customer Support Banner */}
            <div className="p-4 rounded-xl bg-plexivia-card border border-plexivia-border flex items-center justify-between gap-4">
              <div>
                <span className="text-[11px] font-bold text-plexivia-cyan uppercase block">
                  Need Assistance With This Item?
                </span>
                <p className="text-xs text-plexivia-muted">
                  Ask about sizing, stock, or bulk orders with our support team.
                </p>
              </div>
              <button
                onClick={() => navigateTo('contact')}
                className="px-4 py-2 rounded-lg bg-plexivia-cyan text-plexivia-dark text-xs font-bold hover:bg-plexivia-green transition-colors whitespace-nowrap cursor-pointer"
              >
                Contact Us
              </button>
            </div>
          </div>
        </div>

        <ProductRecommendations currentProduct={product} />
      </div>
    </div>
  );
};
