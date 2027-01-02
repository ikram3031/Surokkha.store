import React, { useState, useEffect } from 'react';
import { X, CheckCircle2, ShieldCheck, CreditCard, Truck, PackageCheck } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useSiteConfig } from '../context/SiteConfigContext';
import { submitStorefrontOrder } from '../services/api';
import { OrderDetails } from '../types';

export const CheckoutModal: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  const {
    isCheckoutOpen,
    setIsCheckoutOpen,
    cart,
    clearCart,
    getCartSubtotal,
    currency,
    lastPlacedOrder,
    addOrder,
    getCurrentMember,
    openProfile,
  } = useStore();

  const currentMember = getCurrentMember();

  const [step, setStep] = useState<'form' | 'success'>('form');
  const [paymentMethod, setPaymentMethod] = useState<'apple-pay' | 'google-pay' | 'card'>('apple-pay');
  const [formData, setFormData] = useState({
    fullName: currentMember?.fullName || '',
    email: currentMember?.email || '',
    address: currentMember?.address || '',
    city: currentMember?.city || '',
    zipCode: currentMember?.zipCode || '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isCheckoutOpen && currentMember) {
      setFormData((prev) => ({
        fullName: currentMember.fullName || prev.fullName,
        email: currentMember.email || prev.email,
        address: currentMember.address || prev.address,
        city: currentMember.city || prev.city,
        zipCode: currentMember.zipCode || prev.zipCode,
      }));
    }
  }, [isCheckoutOpen, currentMember?.id]);

  if (!isCheckoutOpen) return null;

  const subtotal = getCartSubtotal();
  const shipping = subtotal >= 35 ? 0 : 4.99;
  const total = subtotal + shipping;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const prefix = siteConfig.orderPrefix || 'KKT';
    const orderNum = Math.floor(100000 + Math.random() * 900000);
    const apiRes = await submitStorefrontOrder({
      customerName: formData.fullName,
      email: formData.email,
      address: `${formData.address}, ${formData.city} ${formData.zipCode}`.trim(),
      paymentMethod,
      items: cart.map((item) => ({
        productId: item.product.id,
        name: item.product.title,
        variant: item.selectedVariant?.name || '',
        quantity: item.quantity,
        price: item.product.price,
      })),
      subtotal,
      shippingCost: shipping,
      totalAmount: total,
    });

    const remoteOrderId = apiRes?.data?.orderId || apiRes?.orderId;
    const newOrder: OrderDetails = {
      orderId: String(remoteOrderId || `${prefix}-${orderNum}`),
      memberId: currentMember?.id,
      trackingNumber: `${prefix}TRK-${orderNum}`,
      items: [...cart],
      subtotal,
      discount: 0,
      shipping,
      total,
      shippingAddress: formData,
      paymentMethod,
      createdAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'processing',
      estimatedDelivery: '3 - 5 Business Days',
    };

    addOrder(newOrder);
    clearCart();
    setIsSubmitting(false);
    setStep('success');
  };

  const handleClose = () => {
    setIsCheckoutOpen(false);
    setStep('form');
  };

  const handleTrackOrder = () => {
    const orderId = lastPlacedOrder?.orderId;
    setIsCheckoutOpen(false);
    setStep('form');
    openProfile('tracking', orderId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-fade-in overflow-y-auto">
      <div className="fixed inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative w-full max-w-xl bg-white rounded-3xl shadow-2xl overflow-hidden z-10 border border-pink-100 my-auto">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-pink-100 flex items-center justify-between bg-pink-50/50">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛍️</span>
            <div>
              <h2 className="font-black text-lg text-gray-900">
                {step === 'form' ? 'Express Checkout' : 'Order Confirmed! 🎉'}
              </h2>
              <span className="text-[11px] text-pink-600 font-semibold">
                {step === 'form'
                  ? 'Fast & Secure Encrypted Checkout'
                  : 'Thank you for shopping at Kawaii Kutir'}
              </span>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-2 rounded-full hover:bg-pink-100 text-gray-500 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'form' ? (
          <form onSubmit={handlePlaceOrder} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Express One-Click Payment Options */}
            <div>
              <span className="text-xs font-bold text-gray-700 block mb-2 uppercase tracking-wider">
                1-Click Express Payment
              </span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('apple-pay')}
                  className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    paymentMethod === 'apple-pay'
                      ? 'border-gray-900 bg-gray-900 text-white shadow-md'
                      : 'border-pink-200 bg-gray-50 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-sm">Pay</span>
                  <span className="text-[10px] opacity-80">Apple Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('google-pay')}
                  className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    paymentMethod === 'google-pay'
                      ? 'border-blue-600 bg-blue-600 text-white shadow-md'
                      : 'border-pink-200 bg-gray-50 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <span className="text-sm font-black">G Pay</span>
                  <span className="text-[10px] opacity-80">Google Pay</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-3 rounded-2xl border text-xs font-bold transition-all flex flex-col items-center gap-1 cursor-pointer ${
                    paymentMethod === 'card'
                      ? 'border-pink-500 bg-pink-500 text-white shadow-md'
                      : 'border-pink-200 bg-gray-50 text-gray-800 hover:bg-gray-100'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span className="text-[10px]">Credit Card</span>
                </button>
              </div>
            </div>

            {/* Address Details */}
            <div className="space-y-3 pt-2">
              <span className="text-xs font-bold text-gray-700 block uppercase tracking-wider">
                Shipping Destination
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    placeholder="Aimi Tanaka"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="742 Sakura Blossom Way, Suite 402"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">City</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    placeholder="San Francisco"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-gray-600 block mb-1">
                    Zip / Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.zipCode}
                    onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                    placeholder="94107"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-pink-200 focus:outline-hidden focus:border-pink-500"
                  />
                </div>
              </div>
            </div>

            {/* Submit Action */}
            <div className="pt-4 border-t border-pink-100">
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white font-extrabold text-sm rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Processing Order...</span>
                  </span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      Pay {currency}
                      {total.toFixed(2)} & Complete Order
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          /* Order Confirmation View */
          <div className="p-6 text-center space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div>
              <h3 className="text-xl font-black text-gray-900">Order Placed Successfully!</h3>
              <p className="text-xs text-gray-500 mt-1">
                Order ID:{' '}
                <span className="font-mono font-bold text-pink-600">
                  {lastPlacedOrder?.orderId}
                </span>{' '}
                • Tracking:{' '}
                <span className="font-mono font-bold text-gray-700">
                  {lastPlacedOrder?.trackingNumber}
                </span>
              </p>
            </div>

            {/* Tracking Status Timeline */}
            <div className="bg-pink-50/60 p-4 rounded-2xl border border-pink-100 text-left space-y-3">
              <div className="text-xs font-bold text-gray-800 mb-2 flex items-center justify-between">
                <span>Shipping Timeline</span>
                <span className="text-[11px] text-emerald-600 font-semibold">
                  Estimated 3-5 Days
                </span>
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="w-6 h-6 rounded-full bg-pink-500 text-white flex items-center justify-center shrink-0">
                  <PackageCheck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-gray-800">Order Processing & Quality Check</div>
                  <div className="text-[10px] text-gray-500">
                    Preparing cute packaging and free gift
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 text-xs opacity-60">
                <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center shrink-0">
                  <Truck className="w-3.5 h-3.5" />
                </div>
                <div>
                  <div className="font-bold text-gray-800">Dispatch & Carrier Transit</div>
                  <div className="text-[10px] text-gray-500">
                    Tracking code will be emailed to {lastPlacedOrder?.shippingAddress.email}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={handleTrackOrder}
                className="flex-1 py-3 bg-white hover:bg-pink-50 text-pink-600 border border-pink-200 font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                <span>Track Order</span>
              </button>
              <button
                onClick={handleClose}
                className="flex-1 py-3 bg-pink-500 hover:bg-pink-600 text-white font-bold text-xs rounded-2xl shadow-md transition-all cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
