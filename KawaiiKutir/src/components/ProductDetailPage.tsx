import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Star,
  Heart,
  ShoppingCart,
  ShieldCheck,
  Truck,
  HeartHandshake,
  Check,
  ChevronRight,
  Lock,
  MessageSquarePlus,
} from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { OptimizedImage } from './OptimizedImage';
import { ProductVariant } from '../types';
import { ProductCard } from './ProductCard';

export const ProductDetailPage: React.FC = () => {
  const { products, categories } = useSiteConfig();
  const {
    selectedProduct,
    setSelectedProduct,
    addToCart,
    toggleWishlist,
    isInWishlist,
    currency,
    setActiveCategory,
    getCurrentMember,
    openAuthModal,
    productReviews,
    addProductReview,
  } = useStore();

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    selectedProduct?.variants?.[0]
  );
  const [quantity, setQuantity] = useState(1);
  const [addedSuccess, setAddedSuccess] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewSuccess, setReviewSuccess] = useState('');

  useEffect(() => {
    if (selectedProduct) {
      setSelectedImageIndex(0);
      setSelectedVariant(selectedProduct.variants?.[0]);
      setQuantity(1);
      setAddedSuccess(false);
      setReviewRating(5);
      setReviewComment('');
      setReviewError('');
      setReviewSuccess('');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  }, [selectedProduct?.id]);

  if (!selectedProduct) return null;

  const currentMember = getCurrentMember();
  const inWishlist = isInWishlist(selectedProduct.id);
  const categoryObj = categories.find((c) => c.id === selectedProduct.category);

  const memberAddedReviews = productReviews[selectedProduct.id] || [];
  const allReviews = [...memberAddedReviews, ...(selectedProduct.reviews || [])];
  const totalReviewCount = selectedProduct.reviewCount + memberAddedReviews.length;

  const relatedProducts = products.filter(
    (p) => p.id !== selectedProduct.id && p.category === selectedProduct.category
  )
    .concat(
      products.filter(
        (p) => p.id !== selectedProduct.id && p.category !== selectedProduct.category
      )
    )
    .slice(0, 4);

  const handleAddToCart = () => {
    addToCart(selectedProduct, selectedVariant, quantity);
    setAddedSuccess(true);
    setTimeout(() => setAddedSuccess(false), 2000);
  };

  const handleCategoryClick = () => {
    setActiveCategory(selectedProduct.category);
    setSelectedProduct(null);
    setTimeout(() => {
      const el = document.getElementById('catalog-grid');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError('');
    setReviewSuccess('');

    const res = addProductReview(selectedProduct.id, reviewRating, reviewComment);
    if (res.ok) {
      setReviewComment('');
      setReviewRating(5);
      setReviewSuccess('Thank you! Your review has been posted.');
      setTimeout(() => setReviewSuccess(''), 3000);
    } else {
      setReviewError(res.error || 'Could not submit review.');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-fade-in">
      {/* Top Breadcrumb & Back Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-pink-100">
        <button
          onClick={() => setSelectedProduct(null)}
          className="inline-flex items-center gap-2 text-sm font-bold text-gray-700 hover:text-pink-600 transition-colors cursor-pointer group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Back to Shop</span>
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-gray-500">
          <button
            onClick={() => setSelectedProduct(null)}
            className="hover:text-pink-600 transition-colors cursor-pointer"
          >
            Home
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <button
            onClick={handleCategoryClick}
            className="hover:text-pink-600 transition-colors capitalize cursor-pointer"
          >
            {categoryObj?.name || selectedProduct.category.replace('-', ' ')}
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-gray-400" />
          <span className="text-gray-900 font-semibold truncate max-w-[180px] sm:max-w-xs">
            {selectedProduct.title}
          </span>
        </nav>
      </div>

      {/* Main Product Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Product Image Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="bg-pink-50/40 rounded-3xl p-3 sm:p-4 border border-pink-100">
            <OptimizedImage
              src={selectedProduct.images[selectedImageIndex] || selectedProduct.images[0]}
              alt={selectedProduct.title}
              placeholderColor={selectedProduct.placeholderColor}
              aspectRatio="aspect-square"
              className="rounded-2xl"
              priority={true}
            />
          </div>

          {selectedProduct.images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto py-1">
              {selectedProduct.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImageIndex(idx)}
                  className={`w-18 h-18 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    selectedImageIndex === idx
                      ? 'border-pink-500 shadow-sm'
                      : 'border-pink-100 opacity-65 hover:opacity-100'
                  }`}
                >
                  <OptimizedImage
                    src={img}
                    alt={`${selectedProduct.title} view ${idx + 1}`}
                    aspectRatio="aspect-square"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Product Details & Purchase Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <button
                onClick={handleCategoryClick}
                className="text-xs font-bold text-pink-500 hover:text-pink-600 uppercase tracking-wider cursor-pointer"
              >
                {selectedProduct.category.replace('-', ' ')}
              </button>
              <div className="flex items-center gap-1 text-amber-500 text-xs font-bold">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{selectedProduct.rating}</span>
                <span className="text-gray-400 font-normal">({totalReviewCount} reviews)</span>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-gray-900 leading-tight">
              {selectedProduct.title}
            </h1>
            <p className="text-sm text-gray-500 mt-1.5">{selectedProduct.subtitle}</p>
          </div>

          {/* Price Row */}
          <div className="flex items-baseline gap-3 pb-4 border-b border-pink-100">
            <span className="text-3xl font-black text-gray-900">
              {currency}
              {selectedProduct.price.toFixed(2)}
            </span>
            {selectedProduct.originalPrice && (
              <span className="text-base text-gray-400 line-through">
                {currency}
                {selectedProduct.originalPrice.toFixed(2)}
              </span>
            )}
            <span
              className={`ml-auto text-xs font-semibold ${
                selectedProduct.inStock ? 'text-emerald-600' : 'text-rose-500'
              }`}
            >
              {selectedProduct.inStock ? 'In Stock & Ready to Ship' : 'Out of Stock'}
            </span>
          </div>

          {/* Description */}
          <p className="text-sm text-gray-600 leading-relaxed">{selectedProduct.description}</p>

          {/* Variant Selector */}
          {selectedProduct.variants && selectedProduct.variants.length > 0 && (
            <div>
              <div className="text-xs font-bold text-gray-800 mb-2 flex items-center justify-between">
                <span>Color / Style:</span>
                <span className="text-pink-600">{selectedVariant?.name}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.variants.map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setSelectedVariant(v)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2 transition-all cursor-pointer ${
                      selectedVariant?.id === v.id
                        ? 'border-pink-500 bg-pink-50 text-pink-700 ring-2 ring-pink-200'
                        : 'border-pink-200 bg-white text-gray-700 hover:bg-pink-50/50'
                    }`}
                  >
                    {v.colorHex && (
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-gray-300"
                        style={{ backgroundColor: v.colorHex }}
                      />
                    )}
                    <span>{v.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quantity & Add to Cart Row */}
          <div className="pt-2 space-y-3">
            <div className="flex items-center gap-4">
              <span className="text-xs font-bold text-gray-800">Quantity:</span>
              <div className="flex items-center border border-pink-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3.5 py-2 text-gray-600 hover:bg-pink-50 font-bold text-sm cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="px-4 text-sm font-extrabold text-gray-800">{quantity}</span>
                <button
                  onClick={() => setQuantity(quantity + 1)}
                  className="px-3.5 py-2 text-gray-600 hover:bg-pink-50 font-bold text-sm cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={handleAddToCart}
                disabled={!selectedProduct.inStock}
                className={`flex-1 py-3.5 px-6 rounded-2xl font-bold text-sm text-white shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  addedSuccess
                    ? 'bg-emerald-500 hover:bg-emerald-600'
                    : 'bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 shadow-pink-200'
                }`}
              >
                {addedSuccess ? (
                  <>
                    <Check className="w-4 h-4 animate-bounce" />
                    <span>Added to Cart!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>
                      Add to Cart • {currency}
                      {(selectedProduct.price * quantity).toFixed(2)}
                    </span>
                  </>
                )}
              </button>

              <button
                onClick={() => toggleWishlist(selectedProduct.id)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  inWishlist
                    ? 'border-rose-300 bg-rose-50 text-rose-500'
                    : 'border-pink-200 hover:bg-pink-50 text-gray-500'
                }`}
                aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
              >
                <Heart className={`w-5 h-5 ${inWishlist ? 'fill-rose-500' : ''}`} />
              </button>
            </div>
          </div>

          {/* Store Guarantees */}
          <div className="grid grid-cols-3 gap-2.5 pt-4 border-t border-pink-100 text-[11px] text-gray-600">
            <div className="flex items-center gap-2 bg-pink-50/40 p-2.5 rounded-xl border border-pink-100">
              <Truck className="w-4 h-4 text-pink-500 shrink-0" />
              <span>Ships in 24 hrs</span>
            </div>
            <div className="flex items-center gap-2 bg-pink-50/40 p-2.5 rounded-xl border border-pink-100">
              <ShieldCheck className="w-4 h-4 text-pink-500 shrink-0" />
              <span>100% Authentic</span>
            </div>
            <div className="flex items-center gap-2 bg-pink-50/40 p-2.5 rounded-xl border border-pink-100">
              <HeartHandshake className="w-4 h-4 text-pink-500 shrink-0" />
              <span>30-Day Returns</span>
            </div>
          </div>
        </div>
      </div>

      {/* Below Main Product: Left = Product Highlights, Right = Reviews & Add Review */}
      <section className="mt-12 pt-8 border-t border-pink-100 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Product Highlights */}
        <div className="lg:col-span-5">
          <div className="bg-pink-50/40 p-5 sm:p-6 rounded-3xl border border-pink-100 space-y-3">
            <h2 className="text-sm font-extrabold text-gray-900 uppercase tracking-wider">
              Product Highlights
            </h2>
            {selectedProduct.features && selectedProduct.features.length > 0 ? (
              <ul className="text-sm text-gray-600 space-y-2.5 pl-4 list-disc leading-relaxed">
                {selectedProduct.features.map((feat, i) => (
                  <li key={i}>{feat}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-gray-600 leading-relaxed">
                {selectedProduct.description}
              </p>
            )}
          </div>
        </div>

        {/* Right: Customer Reviews & Member Review Form */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-extrabold text-gray-900">
              Customer Reviews ({totalReviewCount})
            </h2>
            <div className="flex items-center gap-1 text-amber-500 text-sm font-bold">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              <span>{selectedProduct.rating} out of 5</span>
            </div>
          </div>

          {/* Write a Review (Logged-in members only) */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-pink-100 shadow-2xs">
            {currentMember ? (
              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-gray-800">
                    <MessageSquarePlus className="w-4 h-4 text-pink-500" />
                    <span>Write a Review as {currentMember.fullName}</span>
                  </div>

                  {/* Interactive Star Rating */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5 cursor-pointer transition-transform hover:scale-110"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {reviewError && (
                  <div className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
                    {reviewError}
                  </div>
                )}

                {reviewSuccess && (
                  <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" />
                    <span>{reviewSuccess}</span>
                  </div>
                )}

                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share what you loved about this item..."
                  className="w-full text-xs sm:text-sm p-3 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500 resize-none"
                />

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs px-5 py-2 rounded-xl shadow-2xs transition-colors cursor-pointer"
                  >
                    Post Review
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-pink-50 text-pink-500 flex items-center justify-center shrink-0">
                    <Lock className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-gray-900">
                      Members Only Review
                    </div>
                    <p className="text-xs text-gray-500">
                      Please sign in or register as a member to write a review.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('register')}
                    className="bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 font-bold text-xs px-4 py-2 rounded-xl transition-colors cursor-pointer"
                  >
                    Register
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Reviews List */}
          {allReviews.length > 0 ? (
            <div className="space-y-3">
              {allReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="bg-pink-50/30 p-4 rounded-2xl border border-pink-100 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {rev.avatar ? (
                        <img
                          src={rev.avatar}
                          alt={rev.userName}
                          className="w-8 h-8 rounded-full object-cover border border-pink-200"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-pink-500 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          {rev.userName
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-bold text-xs text-gray-900">{rev.userName}</div>
                        <div className="flex items-center gap-0.5">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                    </div>
                    <span className="text-[11px] text-gray-400">{rev.date}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-pink-50/20 p-6 rounded-2xl border border-pink-100 text-center text-xs text-gray-500">
              No reviews yet for this item. Be the first member to share your thoughts!
            </div>
          )}
        </div>
      </section>

      {/* Related Products */}
      <section className="mt-12 pt-8 border-t border-pink-100">
        <h2 className="text-lg sm:text-xl font-extrabold text-gray-900 mb-5">
          You May Also Like
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 sm:gap-6">
          {relatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>
    </div>
  );
};
