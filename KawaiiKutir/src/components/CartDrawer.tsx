import React, { useState } from 'react';
import { X, Trash2, ShoppingCart, ArrowRight, Sparkles, Tag, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/useStore';
import { OptimizedImage } from './OptimizedImage';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    getCartSubtotal,
    currency,
    setIsCheckoutOpen,
  } = useStore();

  const [promoCode, setPromoCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<number>(0);
  const [promoError, setPromoError] = useState('');
  const [promoSuccess, setPromoSuccess] = useState('');

  if (!isCartOpen) return null;

  const FREE_SHIPPING_THRESHOLD = 35;
  const subtotal = getCartSubtotal();
  const discountAmount = (subtotal * appliedDiscount) / 100;
  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const freeShippingProgress = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);
  const shippingFee = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : 4.99;
  const total = Math.max(0, subtotal - discountAmount + shippingFee);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    setPromoError('');
    setPromoSuccess('');

    const clean = promoCode.trim().toUpperCase();
    if (clean === 'KAWAII10') {
      setAppliedDiscount(10);
      setPromoSuccess('10% Kawaii discount applied! 🎉');
    } else if (clean === 'FREESHIP') {
      setAppliedDiscount(5);
      setPromoSuccess('Special discount applied!');
    } else {
      setPromoError('Invalid coupon code. Try KAWAII10!');
    }
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-fade-in">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={() => setIsCartOpen(false)}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
          {/* Drawer Header */}
          <div className="p-4 sm:p-5 border-b border-pink-100 flex items-center justify-between bg-pink-50/50">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-pink-500 text-white flex items-center justify-center font-bold">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-extrabold text-base text-gray-900">Your Kawaii Cart</h2>
                <span className="text-[11px] text-pink-600 font-semibold">
                  {cart.length} unique item{cart.length === 1 ? '' : 's'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setIsCartOpen(false)}
              className="p-2 rounded-full hover:bg-pink-100 text-gray-500 transition-colors cursor-pointer"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Progress Meter */}
          <div className="bg-pink-100/60 p-3 px-5 border-b border-pink-200/60">
            <div className="flex items-center justify-between text-xs font-bold text-gray-800 mb-1.5">
              {remainingForFreeShipping > 0 ? (
                <span>Add {currency}{remainingForFreeShipping.toFixed(2)} more for FREE Shipping! 🚚</span>
              ) : (
                <span className="text-pink-600 flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" /> You unlocked FREE Express Shipping!
                </span>
              )}
              <span className="text-[10px] text-pink-600 font-mono">{Math.round(freeShippingProgress)}%</span>
            </div>
            <div className="w-full h-2 bg-white rounded-full overflow-hidden p-0.5 border border-pink-200">
              <div
                className="h-full bg-gradient-to-r from-pink-400 to-rose-500 rounded-full transition-all duration-500"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>

          {/* Cart Item List */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 divide-y divide-pink-50">
            {cart.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-pink-100 text-pink-400 flex items-center justify-center mx-auto text-2xl">
                  🛒
                </div>
                <h3 className="font-bold text-gray-800">Your cart is empty!</h3>
                <p className="text-xs text-gray-500 max-w-xs mx-auto">
                  Explore our cute plushies, stationery, and blind boxes to add some aesthetic joy.
                </p>
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="bg-pink-500 text-white font-bold text-xs px-5 py-2.5 rounded-full shadow-md hover:bg-pink-600 transition-all inline-block cursor-pointer"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.map((item, idx) => (
                <div key={idx} className="pt-4 first:pt-0 flex gap-3.5 items-center">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden border border-pink-100 shrink-0 bg-pink-50">
                    <OptimizedImage
                      src={item.product.images[0]}
                      alt={item.product.title}
                      aspectRatio="aspect-square"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                      {item.product.title}
                    </h4>
                    {item.selectedVariant && (
                      <div className="text-[10px] text-pink-600 font-medium">
                        Style: {item.selectedVariant.name}
                      </div>
                    )}
                    <div className="font-black text-sm text-gray-900 mt-1">
                      {currency}
                      {item.product.price.toFixed(2)}
                    </div>
                  </div>

                  {/* Quantity & Delete Controls */}
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center border border-pink-200 rounded-lg overflow-hidden bg-white">
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity - 1, item.selectedVariant?.id)
                        }
                        className="px-2 py-0.5 text-xs font-bold text-gray-600 hover:bg-pink-50 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 text-xs font-extrabold text-gray-800">{item.quantity}</span>
                      <button
                        onClick={() =>
                          updateQuantity(item.product.id, item.quantity + 1, item.selectedVariant?.id)
                        }
                        className="px-2 py-0.5 text-xs font-bold text-gray-600 hover:bg-pink-50 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.product.id, item.selectedVariant?.id)}
                      className="text-[10px] text-gray-400 hover:text-rose-500 flex items-center gap-0.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Cart Footer Summary */}
          {cart.length > 0 && (
            <div className="p-4 sm:p-5 border-t border-pink-100 bg-pink-50/30 space-y-3">
              {/* Promo Code Form */}
              <form onSubmit={handleApplyPromo} className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-2.5 text-pink-400" />
                  <input
                    type="text"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    placeholder="Coupon code (KAWAII10)"
                    className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-400 bg-white"
                  />
                </div>
                <button
                  type="submit"
                  className="bg-pink-100 hover:bg-pink-200 text-pink-700 text-xs font-bold px-3 py-2 rounded-xl transition-colors cursor-pointer"
                >
                  Apply
                </button>
              </form>

              {promoSuccess && <div className="text-[11px] font-bold text-emerald-600">{promoSuccess}</div>}
              {promoError && <div className="text-[11px] font-bold text-rose-500">{promoError}</div>}

              {/* Price Calculations */}
              <div className="space-y-1.5 text-xs text-gray-600 pt-2 border-t border-pink-100">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-bold text-gray-900">
                    {currency}
                    {subtotal.toFixed(2)}
                  </span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-pink-600">
                    <span>Discount ({appliedDiscount}%):</span>
                    <span className="font-bold">
                      -{currency}
                      {discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Estimated Shipping:</span>
                  <span className="font-bold text-gray-900">
                    {shippingFee === 0 ? 'FREE' : `${currency}${shippingFee.toFixed(2)}`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-black text-gray-900 pt-2 border-t border-pink-200">
                  <span>Total Amount:</span>
                  <span className="text-pink-600">
                    {currency}
                    {total.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Checkout Button */}
              <button
                onClick={handleProceedToCheckout}
                className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-extrabold text-sm rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Express Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-2 text-[10px] text-gray-400 font-medium pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>256-Bit SSL Encrypted & Express Dispatch</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
