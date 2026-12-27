import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Truck, Loader2 } from 'lucide-react';
import { useStore, isCartFreeDelivery } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { CONFIG } from '../../config';
import { DISTRICTS } from '../../data/districts';
import { getDeliveryCharge } from '../../utils/deliveryCharge';
import { LocationSelect, useThanas } from '../checkout/LocationSelect';
import { PageHeader } from '../common/PageHeader';
import {
  saveCheckoutLead,
  trackCheckoutClickedPurchase,
  trackInitiateCheckout,
} from '../../utils/analytics';

const DISTRICT_NAMES = DISTRICTS.map((d) => d.name).sort((a, b) => a.localeCompare(b));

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

// Checkout page matching SurokkhaShop lead-first flow with District/Thana delivery pricing
export const CheckoutPage: React.FC = () => {
  const {
    cart,
    getCartSubtotal,
    navigateTo,
    submitOrder,
    isPlacingOrder,
    user,
    addresses,
    siteWideOffers,
    isLoggedIn,
  } = useStore();
  const { siteConfig } = useSiteConfig();

  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
  const initialDistrict =
    defaultAddr?.city && DISTRICT_NAMES.includes(defaultAddr.city) ? defaultAddr.city : 'Dhaka';

  const [isOrdered, setIsOrdered] = useState(false);
  const [orderNumber, setOrderNumber] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(0);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState('');
  const lastSubmitRef = useRef<number>(0);

  const [formData, setFormData] = useState({
    fullName: user?.name || defaultAddr?.fullName || '',
    email: user?.email || '',
    phone: defaultAddr?.phone || user?.phone || '',
    address: defaultAddr?.street || '',
    district: initialDistrict,
    thana: '',
    postalCode: defaultAddr?.postalCode || '',
  });

  const thanas = useThanas(formData.district);
  const subtotal = getCartSubtotal();
  const rawDeliveryFee = getDeliveryCharge(formData.district, formData.thana);
  const shipping = isCartFreeDelivery(cart, subtotal, siteWideOffers, isLoggedIn) ? 0 : rawDeliveryFee;
  const total = subtotal + shipping;

  useEffect(() => {
    if (cart.length > 0) {
      trackInitiateCheckout(cart, subtotal);
    }
  }, []);

  useEffect(() => {
    if (cart.length === 0) return;
    const digits = normalizeBdPhone(formData.phone);
    const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim());
    if (digits.length < 10 && !hasEmail) return;
    const timer = window.setTimeout(() => {
      saveCheckoutLead({
        fullName: formData.fullName.trim(),
        phone: digits,
        email: formData.email.trim(),
        address: formData.address.trim(),
        district: formData.district,
        thana: formData.thana,
        cartTotal: total,
        items: cart.map((item) => ({
          slug: item.product.slug || item.product.id,
          name: item.product.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
        })),
      });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [
    formData.fullName,
    formData.phone,
    formData.email,
    formData.address,
    formData.district,
    formData.thana,
    total,
    cart,
  ]);

  // Validates inputs, fires AddPaymentInfo + ClickedPurchase, and submits order as Lead
  const handlePlaceOrder = async (e: React.FormEvent) => {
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

    if (!formData.fullName.trim()) {
      setOrderError('Please enter your full name.');
      return;
    }

    if (!isValidBdPhone(formData.phone)) {
      setOrderError('Please enter a valid 11-digit Bangladeshi phone number (e.g., 01516347411).');
      return;
    }

    const trimmedEmail = formData.email.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setOrderError('Please enter a valid email address or leave it empty.');
      return;
    }

    if (formData.address.trim().length < 3) {
      setOrderError('Please enter your street address.');
      return;
    }

    if (!formData.district) {
      setOrderError('Please select your district.');
      return;
    }

    const cleanPhone = normalizeBdPhone(formData.phone);
    const finalTotal = total;

    trackCheckoutClickedPurchase(cart, subtotal, {
      name: formData.fullName.trim(),
      phone: cleanPhone,
      email: trimmedEmail,
      address: formData.address.trim(),
      district: formData.district,
      thana: formData.thana,
    });

    try {
      const res = await submitOrder({
        fullName: formData.fullName.trim(),
        email: trimmedEmail,
        phone: cleanPhone,
        address: formData.address.trim(),
        district: formData.district,
        thana: formData.thana,
        postalCode: formData.postalCode.trim(),
        paymentMethod: 'cod',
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
      <div className="w-full pb-16">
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
            Order Received
          </span>
          <h2 className="text-3xl font-black text-plexivia-white mt-2 mb-4 font-['Space_Grotesk']">
            Thank You for Your Order!
          </h2>
          <p className="text-sm text-plexivia-muted leading-relaxed mb-6">
            Thank you for ordering from {siteConfig.name},{' '}
            <strong className="text-plexivia-white">{formData.fullName}</strong>. Our team will confirm your order shortly.
          </p>

          <div className="p-5 rounded-2xl bg-plexivia-surface border border-plexivia-border text-left text-xs text-plexivia-muted space-y-2 mb-8">
            <div className="flex justify-between gap-2">
              <span>Order Number:</span>
              <span className="text-plexivia-white font-mono">{orderNumber}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Phone:</span>
              <span className="text-plexivia-white font-mono">{normalizeBdPhone(formData.phone)}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Delivery Address:</span>
              <span className="text-plexivia-white text-right">
                {formData.address}
                {formData.thana ? `, ${formData.thana}` : ''}, {formData.district}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span>Payment:</span>
              <span className="text-plexivia-cyan uppercase font-semibold">Cash on Delivery</span>
            </div>
            <div className="flex justify-between border-t border-plexivia-border pt-2 text-sm font-bold text-plexivia-white">
              <span>Total Due:</span>
              <span className="text-plexivia-green">
                {CONFIG.currencySymbol}
                {confirmedTotal.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-4 flex-wrap">
            <button
              type="button"
              onClick={() => navigateTo('shop')}
              className="px-6 py-3 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors cursor-pointer"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full pb-16">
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
          type="button"
          onClick={() => navigateTo('shop')}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-plexivia-cyan hover:text-plexivia-green mb-8 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Shopping</span>
        </button>

        <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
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
                1. Customer &amp; Shipping Address
              </h2>

              <div>
                <label htmlFor="checkout-full-name" className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <input
                  id="checkout-full-name"
                  type="text"
                  required
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="checkout-phone" className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                    Phone Number <span className="text-red-400">*</span>
                  </label>
                  <div className="flex items-stretch rounded-xl overflow-hidden border border-plexivia-border-light focus-within:border-plexivia-cyan bg-plexivia-card">
                    <span className="px-3 flex items-center text-xs font-mono text-plexivia-muted border-r border-plexivia-border select-none">
                      +880
                    </span>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="015XXXXXXXX"
                      className="w-full bg-transparent px-3 py-2.5 text-sm text-plexivia-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="email@example.com"
                    className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                  Street Address <span className="text-red-400">*</span>
                </label>
                <input
                  id="checkout-address"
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
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                    District / City <span className="text-red-400">*</span>
                  </label>
                  <LocationSelect
                    id="checkout-district"
                    value={formData.district}
                    options={DISTRICT_NAMES}
                    placeholder="Select District"
                    iconType="district"
                    onSelect={(district) => setFormData({ ...formData, district, thana: '' })}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                    Thana
                  </label>
                  <LocationSelect
                    id="checkout-thana"
                    value={formData.thana}
                    options={thanas.options}
                    disabled={!formData.district}
                    placeholder={
                      thanas.loading
                        ? 'Loading...'
                        : !formData.district
                        ? 'Select district first'
                        : 'Select Thana'
                    }
                    iconType="thana"
                    onSelect={(thana) => setFormData({ ...formData, thana })}
                  />
                </div>
              </div>

              <div className="sm:w-1/2 sm:pr-2">
                <label htmlFor="checkout-postal" className="block text-xs font-semibold text-plexivia-muted mb-1.5">
                  Postal Code / Zip
                </label>
                <input
                  id="checkout-postal"
                  type="text"
                  value={formData.postalCode}
                  onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                  placeholder="Zip Code"
                  className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
                />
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
                    {CONFIG.currencySymbol}
                    {(product.price * quantity).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-2 pt-2 text-xs text-plexivia-muted">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="text-plexivia-white">
                  {CONFIG.currencySymbol}
                  {subtotal.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Shipping ({formData.district || 'Select District'})</span>
                <span className="text-plexivia-green">
                  {shipping === 0 ? 'Free' : `${CONFIG.currencySymbol}${shipping}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Payment</span>
                <span className="text-plexivia-white inline-flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5 text-plexivia-cyan" />
                  Cash on Delivery
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-plexivia-white pt-3 border-t border-plexivia-border">
                <span>Total Due</span>
                <span className="text-plexivia-green">
                  {CONFIG.currencySymbol}
                  {total.toLocaleString()}
                </span>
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
                <span>
                  Place Order ({CONFIG.currencySymbol}
                  {total.toLocaleString()})
                </span>
              )}
            </button>

            <div className="flex items-center gap-2 text-[11px] text-plexivia-muted pt-1">
              <ShieldCheck className="w-4 h-4 text-plexivia-cyan shrink-0" />
              <span>100% Authentic Products · Verified Order Protection</span>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
