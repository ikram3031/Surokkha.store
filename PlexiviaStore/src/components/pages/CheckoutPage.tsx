import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Smartphone, Truck, Loader2 } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { CONFIG } from '../../config';
import { PageHeader } from '../common/PageHeader';
import { trackInitiateCheckout } from '../../utils/analytics';
import { OrderVerifyModal } from '../checkout/OrderVerifyModal';

const BD_DISTRICTS = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria',
  'Chandpur', 'Chapainawabganj', 'Chattogram', 'Chuadanga', 'Comilla', "Cox's Bazar",
  'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj',
  'Habiganj', 'Jamalpur', 'Jashore', 'Jhalokati', 'Jhenaidah', 'Joypurhat',
  'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur',
  'Lalmonirhat', 'Madaripur', 'Magura', 'Manikganj', 'Meherpur', 'Moulvibazar',
  'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi',
  'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh',
  'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur',
  'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet',
  'Tangail', 'Thakurgaon',
];

// Normalizes Bangla digits and +880 prefix into an 11-digit BD mobile number
const normalizeBdPhone = (raw: string): string => {
  const en = String(raw || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const digits = en.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('88') && digits.length === 13) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('1')) return `0${digits}`;
  return digits;
};

// Validates BD mobile format and rejects obvious fake/repeated-digit numbers
const isValidBdPhone = (raw: string): boolean => {
  const phone = normalizeBdPhone(raw);
  if (!/^01[3-9]\d{8}$/.test(phone)) return false;
  if (/^01[3-9](\d)\1{7}$/.test(phone)) return false;
  return true;
};

// Checkout page with BD validation, spam protection, Order Summary before Place Order, and verification modal
export const CheckoutPage: React.FC = () => {
  const {
    cart,
    getCartSubtotal,
    navigateTo,
    submitOrder,
    isPlacingOrder,
    user,
    addresses,
    isLoggedIn,
  } = useStore();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const nameParts = (user?.name || '').split(' ');

  const [isOrdered, setIsOrdered] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bkash' | 'rocket'>('cod');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const lastSubmitRef = useRef<number>(0);

  const [formData, setFormData] = useState({
    firstName: nameParts[0] || '',
    lastName: nameParts.slice(1).join(' ') || '',
    email: user?.email || '',
    phone: defaultAddr?.phone || user?.phone || '',
    address: defaultAddr?.street || '',
    district: defaultAddr?.city && BD_DISTRICTS.includes(defaultAddr.city) ? defaultAddr.city : 'Dhaka',
    postalCode: defaultAddr?.postalCode || '',
  });

  const subtotal = getCartSubtotal();
  const shipping = subtotal >= 2000 || subtotal === 0 ? 0 : 120;
  const total = subtotal + shipping;

  useEffect(() => {
    if (cart.length > 0) {
      trackInitiateCheckout(cart, total);
    }
  }, []);

  // Validates form, checks spam/phone rules, and opens order verification modal
  const handleProceedToVerify = (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);

    if (honeypot.trim().length > 0) {
      setOrderError('Unable to process this request.');
      return;
    }

    const now = Date.now();
    if (now - lastSubmitRef.current < 3000) {
      setOrderError('Please wait a moment before trying again.');
      return;
    }
    lastSubmitRef.current = now;

    if (cart.length === 0) {
      setOrderError('Your cart is empty.');
      return;
    }

    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      setOrderError('Please enter your first and last name.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setOrderError('Please enter a valid email address.');
      return;
    }

    if (!isValidBdPhone(formData.phone)) {
      setOrderError('Please enter a valid 11-digit Bangladeshi phone number (e.g., 017XXXXXXXX).');
      return;
    }

    if (formData.address.trim().length < 5) {
      setOrderError('Please enter your full street address.');
      return;
    }

    if (!formData.district) {
      setOrderError('Please select your district.');
      return;
    }

    setVerifyModalOpen(true);
  };

  // Submits the verified order to the backend and preserves the final total
  const handleVerifiedOrderSubmit = async (verifiedEmail: string) => {
    setVerifyModalOpen(false);
    setOrderError(null);
    const finalTotal = total;
    const cleanPhone = normalizeBdPhone(formData.phone);

    try {
      const res = await submitOrder({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: verifiedEmail || formData.email.trim(),
        phone: cleanPhone,
        address: formData.address.trim(),
        city: formData.district,
        postalCode: formData.postalCode.trim(),
        paymentMethod,
      });
      if (res.orderId) {
        setOrderNumber(res.orderId);
      }
      setConfirmedTotal(finalTotal);
      setIsOrdered(true);
    } catch (err: unknown) {
      setOrderError(
        err instanceof Error
          ? err.message
          : 'Failed to place order. Please check inputs and try again.'
      );
    }
  };

  if (isOrdered) {
    return (
      <div className="w-full bg-plexivia-surface pb-16">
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
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-plexivia-green/20 border border-plexivia-green flex items-center justify-center text-plexivia-green">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-xs uppercase font-bold tracking-widest text-plexivia-cyan">
            Order Confirmed
          </span>
          <h2 className="text-3xl font-black text-plexivia-white mt-2 mb-4 font-['Space_Grotesk']">
            Thank You for Your Order!
          </h2>
          <p className="text-sm text-plexivia-muted leading-relaxed mb-6">
            Thank you for shopping with Plexivia, <strong className="text-plexivia-white">{formData.firstName} {formData.lastName}</strong>. Your order is now being prepared and you can follow live delivery updates from your profile.
          </p>

          <div className="p-5 rounded-2xl bg-plexivia-surface border border-plexivia-border text-left text-xs text-plexivia-muted space-y-2 mb-8">
            <div className="flex justify-between">
              <span>Order Number:</span>
              <span className="text-plexivia-white font-mono">{orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span>Delivery Address:</span>
              <span className="text-plexivia-white">{formData.address}, {formData.district}</span>
            </div>
            <div className="flex justify-between">
              <span>Payment:</span>
              <span className="text-plexivia-cyan uppercase font-semibold">{paymentMethod}</span>
            </div>
            <div className="flex justify-between border-t border-plexivia-border pt-2 text-sm font-bold text-plexivia-white">
              <span>Total Due:</span>
              <span className="text-plexivia-green">{CONFIG.currencySymbol}{confirmedTotal.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              onClick={() => navigateTo('profile')}
              className="px-6 py-3 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors cursor-pointer"
            >
              Track Order in Profile
            </button>
            <button
              onClick={() => navigateTo('shop')}
              className="px-6 py-3 rounded-xl bg-plexivia-card border border-plexivia-border text-plexivia-white hover:border-plexivia-cyan text-sm font-semibold transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-plexivia-surface pb-16">
      <PageHeader
        kicker="Secure Checkout"
        title="Checkout & Shipping Details"
        subtitle="Complete your delivery address and review your order"
        breadcrumbs={[
          { label: 'Home', page: 'home' },
          { label: 'Shop', page: 'shop' },
          { label: 'Checkout' },
        ]}
      />

      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <button
          onClick={() => navigateTo('shop')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-plexivia-cyan hover:text-plexivia-green mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shopping</span>
        </button>

        <form onSubmit={handleProceedToVerify} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <input
            type="text"
            name="companyWebsite"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="hidden"
            aria-hidden="true"
          />

          <div className="lg:col-span-7 space-y-6">
            <div className="bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 space-y-4">
              <h2 className="text-sm uppercase font-bold tracking-wider text-plexivia-cyan">
                1. Customer & Shipping Address
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    First Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    Last Name <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    Email Address <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@example.com"
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                  {!isLoggedIn && (
                    <p className="mt-1.5 text-[11px] text-plexivia-muted">
                      New here?{' '}
                      <button
                        type="button"
                        onClick={() => navigateTo('profile')}
                        className="text-plexivia-cyan hover:text-plexivia-green underline font-semibold cursor-pointer"
                      >
                        Register an account
                      </button>{' '}
                      to track orders & faster checkout.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    Phone Number <span className="text-red-400">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                  Street Address <span className="text-red-400">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="House, Road, Area"
                  className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    District <span className="text-red-400">*</span>
                  </label>
                  <select
                    required
                    value={formData.district}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  >
                    <option value="" disabled>
                      Select District
                    </option>
                    {BD_DISTRICTS.map((dist) => (
                      <option key={dist} value={dist}>
                        {dist}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    placeholder="e.g. 1207"
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              </div>
            </div>

            <div className="hidden bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 space-y-4">
              <h2 className="text-sm uppercase font-bold tracking-wider text-plexivia-cyan">
                2. Payment Method
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                    paymentMethod === 'cod'
                      ? 'bg-plexivia-card border-plexivia-green text-plexivia-white'
                      : 'bg-plexivia-card border-plexivia-border text-plexivia-muted'
                  }`}
                >
                  <Truck className="w-5 h-5 mb-2 text-plexivia-green" />
                  <div className="text-xs font-bold">Cash on Delivery</div>
                  <div className="text-[10px] text-plexivia-muted">Pay at doorstep</div>
                </button>

                <button
                  type="button"
                  disabled
                  className="p-3.5 rounded-xl border text-left bg-plexivia-card/50 border-plexivia-border text-plexivia-muted/50 cursor-not-allowed opacity-60"
                >
                  <Smartphone className="w-5 h-5 mb-2 text-plexivia-cyan" />
                  <div className="text-xs font-bold">bKash</div>
                  <div className="text-[10px]">Coming soon (QR)</div>
                </button>

                <button
                  type="button"
                  disabled
                  className="p-3.5 rounded-xl border text-left bg-plexivia-card/50 border-plexivia-border text-plexivia-muted/50 cursor-not-allowed opacity-60"
                >
                  <Smartphone className="w-5 h-5 mb-2 text-plexivia-cyan" />
                  <div className="text-xs font-bold">Rocket</div>
                  <div className="text-[10px]">Coming soon</div>
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-plexivia-surface border border-plexivia-border rounded-2xl p-6 sticky top-28 space-y-4">
            <h2 className="text-sm uppercase font-bold tracking-wider text-plexivia-cyan">
              Order Summary ({cart.length})
            </h2>

            <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
              {cart.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center gap-3 pb-3 border-b border-plexivia-border/60">
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-12 h-12 rounded-lg object-cover bg-plexivia-dark"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-plexivia-white truncate">{product.name}</div>
                    <div className="text-[11px] text-plexivia-muted">Qty: {quantity}</div>
                  </div>
                  <div className="text-xs font-bold text-plexivia-green">
                    {CONFIG.currencySymbol}{(product.price * quantity).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 text-xs text-plexivia-muted">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-plexivia-white">{CONFIG.currencySymbol}{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span className="text-plexivia-green">{shipping === 0 ? 'Free' : `${CONFIG.currencySymbol}${shipping}`}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment</span>
                <span className="text-plexivia-white">Cash on Delivery</span>
              </div>
              <div className="flex justify-between text-base font-black text-plexivia-white pt-3 border-t border-plexivia-border">
                <span>Total Due</span>
                <span className="text-plexivia-green">{CONFIG.currencySymbol}{total.toLocaleString()}</span>
              </div>
            </div>

            {orderError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/40 text-xs text-red-400">
                {orderError}
              </div>
            )}

            <button
              type="submit"
              disabled={isPlacingOrder}
              className="w-full py-3.5 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan disabled:opacity-60 text-plexivia-dark font-bold text-sm transition-colors shadow-lg shadow-plexivia-green/10 cursor-pointer flex items-center justify-center gap-2"
            >
              {isPlacingOrder ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Placing Order...</span>
                </>
              ) : (
                <span>Place Order ({CONFIG.currencySymbol}{total.toLocaleString()})</span>
              )}
            </button>

            <div className="flex items-center gap-2 text-[11px] text-plexivia-muted pt-1">
              <ShieldCheck className="w-4 h-4 text-plexivia-cyan shrink-0" />
              <span>100% Authentic Products · Verified Order Protection</span>
            </div>
          </div>
        </form>
      </div>

      <OrderVerifyModal
        open={verifyModalOpen}
        customer={{
          fullName: `${formData.firstName} ${formData.lastName}`.trim(),
          phone: normalizeBdPhone(formData.phone),
          email: formData.email.trim(),
          address: formData.address.trim(),
          district: formData.district,
          postalCode: formData.postalCode.trim(),
        }}
        cart={cart}
        total={total}
        onClose={() => setVerifyModalOpen(false)}
        onEmailVerified={handleVerifiedOrderSubmit}
      />
    </div>
  );
};
