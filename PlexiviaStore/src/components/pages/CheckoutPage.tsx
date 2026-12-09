import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, CreditCard, Smartphone, Truck, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { CONFIG } from '../../config';
import { PageHeader } from '../common/PageHeader';

export const CheckoutPage: React.FC = () => {
  const {
    cart,
    getCartSubtotal,
    navigateTo,
    submitOrder,
    isPlacingOrder,
    user,
    addresses,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const nameParts = (user?.name || 'Aarav Rahman').split(' ');

  const [isOrdered, setIsOrdered] = useState(false);
  const [orderNumber, setOrderNumber] = useState('PLX-84920');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'card'>('cod');

  const [formData, setFormData] = useState({
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: user?.email || '',
    phone: defaultAddr?.phone || user?.phone || '',
    address: defaultAddr?.street || '',
    city: defaultAddr?.city || 'Dhaka',
    postalCode: defaultAddr?.postalCode || '',
  });

  const subtotal = getCartSubtotal();
  const shipping = subtotal >= 2000 || subtotal === 0 ? 0 : 120;
  const total = subtotal + shipping;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);
    try {
      const res = await submitOrder({
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        postalCode: formData.postalCode,
        paymentMethod,
      });
      if (res.orderId) {
        setOrderNumber(res.orderId);
      }
      setIsOrdered(true);
    } catch (err: any) {
      setOrderError(err.message || 'Failed to place order. Please check inputs and try again.');
    }
  };

  if (isOrdered) {
    return (
      <div className="w-full bg-[#0C1618] pb-16">
        <PageHeader
          kicker="Order Complete"
          title="Order Confirmed"
          breadcrumbs={[
            { label: 'Home', page: 'home' },
            { label: 'Shop', page: 'shop' },
            { label: 'Order Confirmed' },
          ]}
        />
        <div className="max-w-lg mx-auto px-4 pt-12 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#97CC6F]/20 border border-[#97CC6F] flex items-center justify-center text-[#97CC6F]">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-[#58C1C3]">
            Order Confirmed
          </span>
          <h2 className="text-3xl font-black text-[#F5F7F7] mt-2 mb-4 font-['Space_Grotesk']">
            Thank You for Your Order!
          </h2>
          <p className="text-sm text-[#94AFB5] leading-relaxed mb-6">
            Thank you for shopping with Plexivia, <strong className="text-[#F5F7F7]">{formData.firstName} {formData.lastName}</strong>. Your order is now being prepared and you can follow live delivery updates from your profile.
          </p>

          <div className="p-5 rounded-2xl bg-[#122225] border border-[#1E373D] text-left text-xs text-[#94AFB5] space-y-2 mb-8">
            <div className="flex justify-between">
              <span>Order Number:</span>
              <span className="text-[#F5F7F7] font-mono">{orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Address:</span>
              <span className="text-[#F5F7F7]">{formData.address}, {formData.city}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment:</span>
              <span className="text-[#58C1C3] uppercase font-semibold">{paymentMethod}</span>
            </div>
            <div className="flex justify-between border-t border-[#1E373D] pt-2 text-sm font-bold text-[#F5F7F7]">
              <span>Total Due:</span>
              <span className="text-[#97CC6F]">{CONFIG.currencySymbol}{total.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={() => navigateTo('profile')}
              className="px-6 py-3 rounded-xl bg-[#97CC6F] hover:bg-[#58C1C3] text-[#0C1618] font-bold text-sm transition-colors"
            >
              Track Order in Profile
            </button>
            <button
              onClick={() => navigateTo('shop')}
              className="px-6 py-3 rounded-xl bg-[#15272B] border border-[#1E373D] text-[#F5F7F7] hover:border-[#58C1C3] text-sm font-semibold transition-colors"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-[#0C1618] pb-16">
      <PageHeader
        kicker="Secure Checkout"
        title="Checkout & Shipping Details"
        subtitle="Complete your delivery address and preferred payment method"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Shop', page: 'shop' },
          { label: 'Checkout' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <button
          onClick={() => navigateTo('shop')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#58C1C3] hover:text-[#97CC6F] mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shopping</span>
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Shipping Details Form */}
          <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
            <div className="bg-[#122225] border border-[#1E373D] rounded-2xl p-6 space-y-4">
              <h2 className="text-sm uppercase font-bold tracking-wider text-[#58C1C3]">
                1. Customer & Shipping Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    First Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                  Street Address
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    City / Town
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94AFB5] mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="w-full bg-[#15272B] border border-[#1E373D] focus:border-[#58C1C3] focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-[#F5F7F7]"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="bg-[#122225] border border-[#1E373D] rounded-2xl p-6 space-y-4">
              <h2 className="text-sm uppercase font-bold tracking-wider text-[#58C1C3]">
                2. Select Payment Method
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all ${
                    paymentMethod === 'cod'
                      ? 'bg-[#58C1C3]/15 border-[#58C1C3] text-[#F5F7F7]'
                      : 'bg-[#15272B] border-[#1E373D] text-[#94AFB5]'
                  }`}
                >
                  <Truck className={`w-5 h-5 ${paymentMethod === 'cod' ? 'text-[#58C1C3]' : ''}`} />
                  <div>
                    <div className="text-xs font-bold">Cash on Delivery</div>
                    <div className="text-[11px] opacity-70">Pay when delivered</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('bkash')}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all ${
                    paymentMethod === 'bkash'
                      ? 'bg-[#58C1C3]/15 border-[#58C1C3] text-[#F5F7F7]'
                      : 'bg-[#15272B] border-[#1E373D] text-[#94AFB5]'
                  }`}
                >
                  <Smartphone className={`w-5 h-5 ${paymentMethod === 'bkash' ? 'text-[#58C1C3]' : ''}`} />
                  <div>
                    <div className="text-xs font-bold">bKash / Nagad</div>
                    <div className="text-[11px] opacity-70">Fast mobile payment</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('card')}
                  className={`p-4 rounded-xl border text-left flex flex-col justify-between gap-3 transition-all ${
                    paymentMethod === 'card'
                      ? 'bg-[#58C1C3]/15 border-[#58C1C3] text-[#F5F7F7]'
                      : 'bg-[#15272B] border-[#1E373D] text-[#94AFB5]'
                  }`}
                >
                  <CreditCard className={`w-5 h-5 ${paymentMethod === 'card' ? 'text-[#58C1C3]' : ''}`} />
                  <div>
                    <div className="text-xs font-bold">Credit / Debit Card</div>
                    <div className="text-[11px] opacity-70">Visa & Mastercard</div>
                  </div>
                </button>
              </div>
            </div>

            {orderError && (
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
                {orderError}
              </div>
            )}

            <button
              type="submit"
              disabled={cart.length === 0 || isPlacingOrder}
              className="w-full py-4 bg-[#97CC6F] hover:bg-[#58C1C3] disabled:opacity-50 text-[#0C1618] font-bold text-base rounded-xl transition-all shadow-xl shadow-[#97CC6F]/20 flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed"
            >
              {isPlacingOrder ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Submitting Order...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-5 h-5" />
                  <span>Place Order</span>
                </>
              )}
            </button>
          </form>

          {/* Order Summary on Right Column */}
          <div className="lg:col-span-5 bg-[#122225] border border-[#1E373D] rounded-2xl p-6 space-y-5">
            <h3 className="text-sm uppercase font-bold tracking-wider text-[#F5F7F7]">
              Order Summary ({cart.length} items)
            </h3>

            <div className="max-h-80 overflow-y-auto space-y-3 divide-y divide-[#1E373D]/50 pr-1">
              {cart.map(({ product, quantity }) => (
                <div key={product.id} className="pt-3 first:pt-0 flex items-center gap-3">
                  <div className="w-14 h-14 rounded-lg overflow-hidden bg-[#0C1618] flex-shrink-0">
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-semibold text-[#F5F7F7] truncate">{product.name}</h4>
                    <span className="text-[11px] text-[#94AFB5]">Qty: {quantity} × {product.priceFormatted}</span>
                  </div>
                  <span className="text-xs font-bold text-[#58C1C3]">
                    {CONFIG.currencySymbol}{(product.price * quantity).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-[#1E373D] space-y-2 text-xs text-[#94AFB5]">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-[#F5F7F7] font-semibold">{CONFIG.currencySymbol}{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-[#97CC6F] font-semibold">
                  {shipping === 0 ? 'Free' : `${CONFIG.currencySymbol}${shipping}`}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-[#F5F7F7] pt-2 border-t border-[#1E373D]">
                <span>Total Due</span>
                <span className="text-[#58C1C3] text-base">{CONFIG.currencySymbol}{total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
