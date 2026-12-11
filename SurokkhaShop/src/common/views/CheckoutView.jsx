import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStore, isGroupPieceKey } from '../store/useStore';
import { DISTRICTS } from '../data/districts';
import LocationSelect, { useThanas } from '../components/LocationSelect';
import { trackInitiateCheckout, trackCheckoutClickedPurchase } from '../utils/analytics';
import { useCheckoutLead, noteCheckoutAction } from '../checkout-core';
import { useTranslation } from '../i18n/useTranslation';
import { SITE_CONFIG } from '../config/siteConfig';
import { fetchCheckoutDetails, getCustomerToken } from '../utils/customerAuth';
import OrderVerifyModal, { WHATSAPP_NUMBER, buildWhatsAppOrderMessage } from '../components/OrderVerifyModal';

// Checkout view handling customer details, shipping address, coupon codes, and order placement
const CheckoutView = () => {
  const { t, isBn } = useTranslation();
  const cart = useStore((state) => state.cart);
  const products = useStore((state) => state.products);
  const navigateTo = useStore((state) => state.navigateTo);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const getCartTotals = useStore((state) => state.getCartTotals);
  const submitOrder = useStore((state) => state.submitOrder);
  const [contactModal, setContactModal] = useState(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const showToast = useStore((state) => state.showToast);

  const shippingInfo = useStore((state) => state.shippingInfo);
  const setShippingInfo = useStore((state) => state.setShippingInfo);
  const shippingAddress = useStore((state) => state.shippingAddress);
  const setShippingAddress = useStore((state) => state.setShippingAddress);
  const sameAsBilling = useStore((state) => state.sameAsBilling);
  const setSameAsBilling = useStore((state) => state.setSameAsBilling);
  useEffect(() => { if (!sameAsBilling) setSameAsBilling(true); }, []);
  const orderNotes = useStore((state) => state.orderNotes);
  const setOrderNotes = useStore((state) => state.setOrderNotes);

  const storeAppliedCoupon = useStore((state) => state.appliedCoupon);
  const couponCodeInput = useStore((state) => state.couponCodeInput);
  const setCouponCodeInput = useStore((state) => state.setCouponCodeInput);
  const couponError = useStore((state) => state.couponError);
  const isApplyingCoupon = useStore((state) => state.isApplyingCoupon);
  const applyCoupon = useStore((state) => state.applyCoupon);
  const removeCoupon = useStore((state) => state.removeCoupon);

  const [isProcessing, setIsProcessing] = useState(false);
  const isSubmittingRef = useRef(false);
  const phoneTimerRef = useRef(null);
  const emailTimerRef = useRef(null);
  const [agreedToTerms, setAgreedToTerms] = useState(true);
  const [isDistrictOpen, setIsDistrictOpen] = useState(false);
  const [isShipDistrictOpen, setIsShipDistrictOpen] = useState(false);
  const [isThanaOpen, setIsThanaOpen] = useState(false);
  const [isShipThanaOpen, setIsShipThanaOpen] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [shipPhoneError, setShipPhoneError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSpamPhone, setIsSpamPhone] = useState(false);
  const [isSpamEmail, setIsSpamEmail] = useState(false);
  const isSpamUser = isSpamPhone || isSpamEmail;

  // Phones get the short checkout (name, phone, address, district); desktop keeps the full form
  const MOBILE_QUERY = '(max-width: 767px)';
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(MOBILE_QUERY).matches);
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const billingThanas = useThanas(shippingInfo.district);
  const shippingThanas = useThanas(sameAsBilling ? '' : shippingAddress.district);

  const clearFieldError = (...keys) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  };

  const totals = getCartTotals();
  // Membership bonus shown under the email field: 5% of the cart, same rounding as the backend
  const memberBonusPreview = Math.round((Number(totals.subtotal) || 0) * 0.05);
  const appliedCoupon = totals.appliedCoupon || storeAppliedCoupon;
  const cartKeys = Object.keys(cart).filter((k) => cart[k] > 0);


  const formatPrice = (val) => {
    const num = Number(val) || 0;
    if (isBn) {
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return '৳' + String(num).replace(/[0-9]/g, (d) => bnDigits[d]);
    }
    return `৳${num}`;
  };

  useEffect(() => {
    if (totals.itemCount > 0) {
      noteCheckoutAction();
      trackInitiateCheckout(cart, products, totals);
    }
  }, []);

  // Logged-in customer: auto-fill saved name, phone, email, and address without overwriting typed values
  useEffect(() => {
    let cancelled = false;
    fetchCheckoutDetails().then((data) => {
      if (cancelled || !data) return;
      const b = data.billing || data;
      const cur = useStore.getState().shippingInfo || {};
      const patch = {};
      if (!cur.fullName && b.fullName) patch.fullName = b.fullName;
      if (!cur.phone && b.phone) patch.phone = b.phone;
      if (!cur.email && b.email) patch.email = b.email;
      if (!cur.address && b.address) patch.address = b.address;
      if (!cur.district && b.district) patch.district = b.district;
      if (!cur.thana && b.thana) patch.thana = b.thana;
      if (Object.keys(patch).length > 0) setShippingInfo(patch);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep what the customer has typed so far (abandoned checkout capture); debounced, and flushed when they leave
  const leadRef = useRef(null);
  const buildLead = () => ({
    fullName: shippingInfo.fullName,
    phone: shippingInfo.phone,
    email: shippingInfo.email,
    address: shippingInfo.address,
    district: shippingInfo.district,
    thana: shippingInfo.thana,
    cartTotal: totals.grandTotal || totals.subtotal || 0,
    items: cartKeys.map((cartKey) => {
      const prod = products[cartKey.split(':::')[0]];
      return { slug: cartKey, name: prod?.name || cartKey, quantity: cart[cartKey], unitPrice: Number(prod?.price) || 0 };
    })
  });
  useCheckoutLead(() => leadRef.current(), [shippingInfo.fullName, shippingInfo.phone, shippingInfo.email, shippingInfo.address, shippingInfo.district, shippingInfo.thana, totals.grandTotal, cartKeys.join(',')], isSubmittingRef);
  leadRef.current = buildLead;

  // Make absolutely sure all cart items are loaded from the backend
  // so we don't fall back to default pricing
  const fetchProducts = useStore((state) => state.fetchProducts);
  useEffect(() => {
    cartKeys.forEach((cartKey) => {
      const baseSlug = cartKey.split(':::')[0];
      if (!products[baseSlug] && !isGroupPieceKey(baseSlug)) {
        fetchProducts(baseSlug);
      }
    });
  }, [cartKeys, products, fetchProducts]);

  // Sync shippingAddress initial fields if sameAsBilling is toggled
  useEffect(() => {
    if (!sameAsBilling) {
      if (!shippingAddress.fullName && shippingInfo.fullName) {
        setShippingAddress({
          fullName: shippingInfo.fullName,
          phone: shippingInfo.phone,
          address: shippingInfo.address,
          city: shippingInfo.city,
          thana: shippingInfo.thana,
          district: shippingInfo.district,
          zip: shippingInfo.zip
        });
      }
    }
  }, [sameAsBilling]);

  useEffect(() => {
    if (totals.itemCount === 0) {
      navigateTo('home');
      openCartDrawer();
    }
  }, [totals.itemCount, navigateTo, openCartDrawer]);

  if (totals.itemCount === 0) {
    return null;
  }

  const DISTRICT_NAMES = DISTRICTS.map((d) => d.name).sort((a, b) => a.localeCompare(b));
  const noMatchText = isBn ? 'কোনো মিল পাওয়া যায়নি' : 'No matching results';
  const loadingText = isBn ? 'লোড হচ্ছে...' : 'Loading...';
  const selectDistrictFirstText = isBn ? 'আগে জেলা নির্বাচন করুন' : 'Select district first';

  // Checks whether the selected district is Dhaka (which requires picking a Pathao thana/area from the dropdown)
  const isDhakaDistrict = (d) => String(d || '').trim().toLowerCase() === 'dhaka';
  const isBillingDhaka = isDhakaDistrict(shippingInfo.district);

  // District/thana must be picked from the dropdown lists
  const getLocationErrors = () => {
    const errs = {};
    const districtMsg = isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার জেলা নির্বাচন করুন' : 'Please select your district from the list';
    const dhakaThanaMsg = isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার থানা / এলাকা নির্বাচন করুন' : 'Please select your thana / area from the list';
    const thanaMsg = isBn ? 'থানা / উপজেলার নাম লিখুন' : 'Enter your thana / upazila';
    const check = (district, thana, dKey, tKey, thanaOptions) => {
      if (!district || !DISTRICT_NAMES.includes(district)) {
        errs[dKey] = districtMsg;
      } else if (isDhakaDistrict(district)) {
        const cleanThana = String(thana || '').trim();
        if (!cleanThana || (thanaOptions.length > 0 && !thanaOptions.includes(cleanThana))) {
          errs[tKey] = dhakaThanaMsg;
        }
      } else if (!isMobile && String(thana || '').trim().length < 2) {
        errs[tKey] = thanaMsg;
      }
    };
    check(shippingInfo.district, shippingInfo.thana, 'district', 'thana', billingThanas.options);
    if (!sameAsBilling) {
      check(shippingAddress.district, shippingAddress.thana, 'shipDistrict', 'shipThana', shippingThanas.options);
    }
    return errs;
  };

  const FIELD_IDS = { district: 'billingDistrict', thana: 'billingThana', shipDistrict: 'shipDistrict', shipThana: 'shipThana' };
  const scrollToField = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const convertBnToEnDigits = (str) => {
    if (!str) return '';
    const bnToEn = { '০':'0', '১':'1', '২':'2', '৩':'3', '৪':'4', '৫':'5', '৬':'6', '৭':'7', '৮':'8', '৯':'9' };
    return String(str).replace(/[০-৯]/g, (char) => bnToEn[char] || char);
  };

  // Email is required: it is the order's own contact detail and what Meta matches the customer on
  const validateEmail = (value) => {
    const trimmed = (value || '').trim();
    if (!trimmed) return t('checkout.error_email_required');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(trimmed) ? '' : t('checkout.error_email_invalid');
  };

  // Email typed: check it against the fake-order / spam lists (block by phone or email only, never IP)
  const checkBlockedEmail = async (value) => {
    const trimmed = (value || '').trim().toLowerCase();
    if (!trimmed || validateEmail(trimmed)) {
      setIsSpamEmail(false);
      return;
    }
    try {
      const cleanBase = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/orders/check-phone?email=${encodeURIComponent(trimmed)}`);
      if (res.ok) {
        const json = await res.json();
        setIsSpamEmail(Boolean(json.isSpam));
        if (json.isFake) setEmailError(json.message || (isBn ? 'অনুগ্রহ করে অন্য একটি ইমেইল ব্যবহার করুন।' : 'Please use a different email.'));
      }
    } catch (_) {}
  };

  const normalizePhoneValue = (value) => {
    let raw = convertBnToEnDigits(value || '').trim();
    if (!raw) return '';
    // Strip spaces, dashes, brackets
    raw = raw.replace(/[\s\-\(\)]/g, '');
    const hasPlus = raw.startsWith('+');
    const digits = raw.replace(/[^\d]/g, '');

    if (digits.startsWith('8801') && digits.length === 13) {
      return '+880' + digits.slice(3);
    }
    if (digits.startsWith('01') && digits.length === 11) {
      return '+88' + digits;
    }
    if (digits.startsWith('1') && digits.length === 10) {
      return '+880' + digits;
    }
    if (hasPlus) {
      return '+' + digits;
    }
    return digits;
  };

  const validatePhoneValue = (value) => {
    if (!value || !value.trim()) return t('checkout.error_phone_required');
    const normalized = normalizePhoneValue(value);
    const phoneRegex = /^\+8801[3-9]\d{8}$/;
    if (!phoneRegex.test(normalized)) {
      return t('checkout.error_phone_invalid');
    }
    return '';
  };

  // Checks whether the entered phone number is on the spam or fake-order list
  const checkFakePhone = async (phoneToCheck) => {
    const raw = convertBnToEnDigits(phoneToCheck || '').trim();
    const digits = raw.replace(/\D/g, '');
    const corePhone = digits.length >= 10 ? digits.slice(-10) : digits;
    if (corePhone.length < 10) {
      setIsSpamPhone(false);
      return;
    }

    try {
      const cleanBase = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
      const res = await fetch(`${cleanBase}/api/v1/orders/check-phone?phone=${encodeURIComponent(corePhone)}`);
      if (res.ok) {
        const json = await res.json();
        setIsSpamPhone(Boolean(json.isSpam));
        if (json.isFake) {
          const fakeMsg = json.isSpam && json.message ? json.message : isBn
            ? 'অনুগ্রহ করে অন্য একটি বৈধ ফোন নম্বর ব্যবহার করুন।'
            : 'Please use a different valid phone number.';
          setPhoneError(fakeMsg);
        }
      }
    } catch (_) {}
  };

  const validateNameValue = (value) => ((value || '').trim() ? '' : (isBn ? 'অনুগ্রহ করে আপনার নাম লিখুন' : 'Please enter your name'));

  // 5 characters is the minimum the order API accepts
  const validateAddressValue = (value) => {
    const trimmed = (value || '').trim();
    if (!trimmed) return isBn ? 'অনুগ্রহ করে আপনার সম্পূর্ণ ঠিকানা লিখুন' : 'Please enter your full address';
    if (trimmed.length < 5) return isBn ? 'ঠিকানা আরেকটু বিস্তারিত লিখুন (বাসা, রোড, এলাকা)' : 'Please write a more detailed address (house, road, area)';
    return '';
  };

  // Mobile only: show or clear a field's error right away instead of waiting for the submit tap
  const liveFieldError = (key, message) => {
    if (!isMobile) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message; else delete next[key];
      return next;
    });
  };

  const sanitizeBdPhoneSuffix = (raw) => {
    let digits = convertBnToEnDigits(raw || '').replace(/\D/g, '');
    if (digits.startsWith('8801') && digits.length > 9) digits = digits.slice(4);
    else if (digits.startsWith('01') && digits.length > 9) digits = digits.slice(2);
    while (digits.length > 0 && !/[3-9]/.test(digits[0])) digits = digits.slice(1);
    return digits.slice(0, 9);
  };

  const bdPhoneSuffix = (val) => {
    const digits = convertBnToEnDigits(val || '').replace(/\D/g, '');
    if (digits.startsWith('8801')) return digits.slice(4, 13);
    if (digits.startsWith('01')) return digits.slice(2, 11);
    return sanitizeBdPhoneSuffix(digits);
  };

  const handleBillingPhoneChange = (value) => {
    const suffix = sanitizeBdPhoneSuffix(value);
    const fullPhone = suffix ? `01${suffix}` : '';
    setShippingInfo({ phone: fullPhone });
    setIsSpamPhone(false);
    clearTimeout(phoneTimerRef.current);
    if (!suffix) {
      setPhoneError('');
      return;
    }
    if (suffix.length < 9) {
      setPhoneError(isBn ? 'আপনার ১১ ডিজিটের ভ্যালিড নাম্বারটি ইনপুট করুন' : 'Please enter a valid 11-digit mobile number');
      return;
    }
    setPhoneError('');
    phoneTimerRef.current = setTimeout(() => {
      checkFakePhone(fullPhone);
    }, 600);
  };

  const handleShippingPhoneChange = (value) => {
    const cleaned = convertBnToEnDigits(value);
    setShippingAddress({ phone: cleaned });
    if (cleaned.trim()) {
      const err = validatePhoneValue(cleaned);
      setShipPhoneError(err);
      if (!err) {
        checkFakePhone(cleaned);
      }
    } else {
      setShipPhoneError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || isProcessing || isSpamUser) return;

    let billingPh = shippingInfo.phone || '';
    let shipPh = shippingAddress.phone || '';

    // If shipping to different address and one phone is filled, seamlessly sync if the other is empty
    if (!sameAsBilling) {
      if (!billingPh.trim() && shipPh.trim()) {
        billingPh = shipPh;
        setShippingInfo({ phone: shipPh });
      }
      if (!shippingInfo.fullName?.trim() && shippingAddress.fullName?.trim()) {
        setShippingInfo({ fullName: shippingAddress.fullName });
      }
      if (!shippingInfo.address?.trim() && shippingAddress.address?.trim()) {
        setShippingInfo({ address: shippingAddress.address });
      }
    }

    // Keep a block found while typing (fake / spam number or email)
    const emailErr = validateEmail(shippingInfo.email) || emailError;
    const phErr = validatePhoneValue(billingPh) || phoneError;
    const shipPhErr = !sameAsBilling ? validatePhoneValue(shipPh) : '';
    
    const shippingDistrict = (shippingAddress.district || '').trim();
    const locationErrs = getLocationErrors();
    // Mobile runs its own checks (native browser bubbles are easy to miss on a phone); desktop keeps native validation
    const addressErr = validateAddressValue(shippingInfo.address || shippingAddress.address);
    if (addressErr) locationErrs.address = addressErr;
    if (isMobile) {
      const nameErr = validateNameValue(shippingInfo.fullName || shippingAddress.fullName);
      if (nameErr) locationErrs.fullName = nameErr;
    }

    setEmailError(emailErr);
    setPhoneError(phErr);
    setShipPhoneError(shipPhErr);
    setFieldErrors(locationErrs);

    // Show every inline error, then jump to the first invalid field
    const firstInvalid = (locationErrs.fullName && 'billingFullName')
      || (phErr && 'billingPhone')
      || (locationErrs.address && 'billingAddress')
      || (locationErrs.district && FIELD_IDS.district)
      || (locationErrs.thana && FIELD_IDS.thana)
      || (shipPhErr && 'shipPhone')
      || (locationErrs.shipDistrict && FIELD_IDS.shipDistrict)
      || (locationErrs.shipThana && FIELD_IDS.shipThana);
    if (firstInvalid) {
      scrollToField(firstInvalid);
      const firstLocErr = Object.values(locationErrs)[0];
      showToast(locationErrs.fullName || phErr || firstLocErr || t('checkout.error_ship_phone_invalid'));
      return;
    }

    if (!agreedToTerms) {
      if (isMobile) {
        setFieldErrors({ terms: t('checkout.error_agree_terms') });
        scrollToField('agreeTerms');
      }
      showToast(t('checkout.error_agree_terms'));
      return;
    }

    if (!shippingInfo.fullName?.trim() && !shippingAddress.fullName?.trim()) {
      showToast(t('checkout.error_missing_billing'));
      return;
    }

    if (emailErr) {
      scrollToField('billingEmail');
      showToast(emailErr);
      return;
    }

    if (phErr) {
      showToast(t('checkout.error_phone_invalid'));
      return;
    }

    // Conditional Shipping Validation when shipToDifferentAddress is true
    if (!sameAsBilling) {
      if (!shippingAddress.fullName?.trim() || !shippingAddress.address?.trim() || !shippingDistrict) {
        showToast(t('checkout.error_missing_shipping'));
        return;
      }

      if (shipPhErr) {
        showToast(t('checkout.error_ship_phone_invalid'));
        return;
      }
    }

    // A Group Offer below its minimum order amount gets no discount: ask the customer to add more first
    if (totals.groupBlocked) {
      const need = Math.max(0, Number(totals.groupBlocked.rule.minOrderAmount || 0) - totals.groupBlocked.subtotal);
      showToast(isBn ? `${totals.groupBlocked.rule.name}: আরও ৳${need} এর পণ্য যোগ করুন` : `${totals.groupBlocked.rule.name}: add ৳${need} more`);
      return;
    }

    setVerifyModalOpen(true);
  };

  // Submits the verified order after Email OTP verification succeeds
  const executeVerifiedOrder = async (verifiedEmail) => {
    setVerifyModalOpen(false);
    if (verifiedEmail && verifiedEmail !== shippingInfo.email) {
      setShippingInfo({ email: verifiedEmail });
    }
    trackCheckoutClickedPurchase(cart, products, totals, {
      name: shippingInfo.fullName,
      phone: shippingInfo.phone,
      email: verifiedEmail || shippingInfo.email,
      address: shippingInfo.address,
      district: shippingInfo.district,
      thana: shippingInfo.thana,
    });

    isSubmittingRef.current = true;
    setIsProcessing(true);

    try {
      await submitOrder();
    } catch (err) {
      isSubmittingRef.current = false;
      setIsProcessing(false);
      if (err?.code === 'CONTACT_REQUIRED') {
        if (err.reason === 'spam') setIsSpamPhone(true);
        setContactModal({ reason: err.reason, message: err.message });
        return;
      }
      const rawMsg = err?.message || '';
      let userMsg = t('checkout.error_order_failed');
      if (rawMsg.toLowerCase().includes('failed to fetch') || rawMsg.toLowerCase().includes('networkerror')) {
        userMsg = t('checkout.error_network');
      } else if (rawMsg) {
        userMsg = rawMsg;
      }
      showToast(userMsg);
    }
  };

  // Submits a pending order as a lead when the customer chooses WhatsApp confirmation
  const executeWhatsAppOrder = async () => {
    trackCheckoutClickedPurchase(cart, products, totals, {
      name: shippingInfo.fullName,
      phone: shippingInfo.phone,
      email: shippingInfo.email,
      address: shippingInfo.address,
      district: shippingInfo.district,
      thana: shippingInfo.thana,
    });

    isSubmittingRef.current = true;
    setIsProcessing(true);

    try {
      const result = await submitOrder();
      setVerifyModalOpen(false);
      return result;
    } catch (err) {
      isSubmittingRef.current = false;
      setIsProcessing(false);
      setVerifyModalOpen(false);
      if (err?.code === 'CONTACT_REQUIRED') {
        if (err.reason === 'spam') setIsSpamPhone(true);
        setContactModal({ reason: err.reason, message: err.message });
        return null;
      }
      const rawMsg = err?.message || '';
      let userMsg = t('checkout.error_order_failed');
      if (rawMsg.toLowerCase().includes('failed to fetch') || rawMsg.toLowerCase().includes('networkerror')) {
        userMsg = t('checkout.error_network');
      } else if (rawMsg) {
        userMsg = rawMsg;
      }
      showToast(userMsg);
      return null;
    }
  };

  const activeDistrict = (sameAsBilling ? (shippingInfo.district || '') : (shippingAddress.district || '')).trim().toLowerCase();

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-10 space-y-3 md:space-y-8 animate-fade-in text-left">

      <OrderVerifyModal
        open={verifyModalOpen}
        isBn={isBn}
        shippingInfo={shippingInfo}
        shippingAddress={shippingAddress}
        sameAsBilling={sameAsBilling}
        cart={cart}
        products={products}
        totals={totals}
        onClose={() => setVerifyModalOpen(false)}
        onEmailVerified={executeVerifiedOrder}
        onWhatsAppConfirm={executeWhatsAppOrder}
      />

      {/* Portalled to <body> so no transformed parent traps it under the header/footer; solid black covers the whole screen */}
      {contactModal && createPortal(
        <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black px-4">
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <button
              type="button"
              onClick={() => setContactModal(null)}
              aria-label="Close"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-black hover:bg-zinc-100"
            >
              ✕
            </button>
            <h3 className="mb-2 text-lg font-bold text-zinc-900">
              {contactModal.reason === 'spam' ? 'Sorry!' : 'Contact Us'}
            </h3>
            <p className="mb-5 text-sm text-black">{contactModal.message}</p>
            <a
              href={`https://wa.me/8801600905774?text=${encodeURIComponent('Hello Surokkha, I want to place an order.')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-white hover:opacity-90"
            >
              Contact on WhatsApp
            </a>
          </div>
        </div>,
        document.body
      )}
      
      {/* Page Header */}
      {isMobile && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={openCartDrawer}
            className="inline-flex items-center gap-1 text-xs font-bold text-white bg-rose-600 active:bg-rose-700 px-3 py-2 rounded-xl shadow-xs cursor-pointer"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7" />
            </svg>
            <span>{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>
          <h1 className="text-lg font-heading font-extrabold text-zinc-900">Checkout</h1>
        </div>
      )}

      <div className={`border-b border-zinc-200 pb-5 ${isMobile ? 'hidden' : ''}`}>
        <div className="flex items-center gap-2 mb-3">
          <button 
            type="button" 
            onClick={openCartDrawer}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-800 bg-white hover:bg-rose-50 border border-zinc-300 hover:border-brand-500 hover:text-brand-800 px-3.5 py-1.5 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            {t('checkout.back_to_cart')}
          </button>
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-zinc-900 mt-1">{t('checkout.title')}</h1>
        <p className="text-xs sm:text-sm text-black max-w-2xl mt-1">
          {t('checkout.subtitle')}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate={isMobile}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 md:gap-8 items-start">
          
          {/* Left Column: Billing Address & Conditional Shipping Address */}
          <div className="lg:col-span-7 space-y-3 md:space-y-6">
            
            {/* Billing Address Card */}
            <div className={`bg-white border border-zinc-200 rounded-2xl md:rounded-3xl p-3.5 md:p-8 shadow-xs space-y-3 md:space-y-5 relative transition-all ${isDistrictOpen || isThanaOpen ? 'z-30' : 'z-10'}`}>
              {!isMobile && (
              <div className="border-b border-zinc-100 pb-3 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-heading font-bold text-zinc-900 uppercase tracking-wider">
                    {t('checkout.billing_title')}
                  </h3>
                  <p className="text-[11px] text-black font-medium mt-0.5">
                    {t('checkout.fields_required_note')}
                  </p>
                </div>
                <span className="text-xs font-semibold text-brand-800 bg-brand-50 px-2.5 py-1 rounded-md">{t('checkout.step1')}</span>
              </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 md:gap-4">
                {/* Full Name */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingFullName">
                    {t('checkout.full_name')} <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="text" 
                    id="billingFullName"
                    name="name"
                    autoComplete="name"
                    required 
                    value={shippingInfo.fullName || ''}
                    onChange={(e) => { setShippingInfo({ fullName: e.target.value }); clearFieldError('fullName'); }}
                    onBlur={(e) => liveFieldError('fullName', validateNameValue(e.target.value))}
                    placeholder={t('checkout.full_name_placeholder')} 
                    className={`w-full text-base bg-zinc-50 border ${fieldErrors.fullName ? 'border-rose-500' : 'border-zinc-300'} rounded-xl px-4 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition`} 
                  />
                  {fieldErrors.fullName && <p className="mt-1 text-sm text-rose-600 font-semibold">{fieldErrors.fullName}</p>}
                </div>

                {/* Mobile Phone Number */}
                <div>
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingPhone">
                    {t('checkout.mobile_phone')} <span className="text-rose-500">*</span>
                  </label>
                  <div className={`flex items-center overflow-hidden bg-zinc-50 border ${phoneError ? 'border-rose-500' : 'border-zinc-300'} rounded-xl focus-within:bg-white focus-within:ring-2 focus-within:ring-brand-700/30 focus-within:border-brand-700 transition`}>
                    <span className="select-none border-r border-zinc-300 px-3.5 py-3 text-base font-bold text-zinc-700 font-mono">01</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={9}
                      id="billingPhone"
                      name="tel"
                      autoComplete="tel-national"
                      required
                      value={bdPhoneSuffix(shippingInfo.phone)}
                      onChange={(e) => handleBillingPhoneChange(e.target.value)}
                      onBlur={() => setPhoneError(validatePhoneValue(shippingInfo.phone))}
                      placeholder="7XXXXXXXX"
                      className="w-full min-w-0 bg-transparent px-3.5 py-3 text-base focus:outline-none font-mono"
                    />
                  </div>
                  {phoneError && <p className="mt-1 text-sm text-rose-600 font-semibold">{phoneError}</p>}
                </div>

                {/* Email Address (required) */}
                <div>
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingEmail">
                    {t('checkout.email_address')} <span className="text-rose-500">*</span>
                  </label>
                  <input 
                    type="email" 
                    id="billingEmail"
                    value={shippingInfo.email || ''}
                    onChange={(e) => {
                      const value = e.target.value;
                      setShippingInfo({ email: value });
                      setEmailError('');
                      setIsSpamEmail(false);
                      clearTimeout(emailTimerRef.current);
                      emailTimerRef.current = setTimeout(() => { setEmailError(validateEmail(value)); checkBlockedEmail(value); }, 1000);
                    }}
                    onBlur={(e) => { clearTimeout(emailTimerRef.current); setEmailError(validateEmail(e.target.value)); checkBlockedEmail(e.target.value); }}
                    placeholder={t('checkout.email_placeholder')} 
                    className={`w-full text-base bg-zinc-50 border ${emailError ? 'border-rose-500' : 'border-zinc-300'} rounded-xl px-4 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition`} 
                  />
                  {emailError && <p className="mt-1 text-sm text-rose-600 font-semibold">{emailError}</p>}
                  {!getCustomerToken() && memberBonusPreview > 0 && (
                    <p className="mt-1.5 text-sm font-semibold text-emerald-700 leading-snug">
                      {isBn
                        ? `আপনার ইমেইল অ্যাড্রেস দিয়ে মেম্বারশিপ রেজিস্ট্রেশন সম্পন্ন করুন এবং অতিরিক্ত ${formatPrice(memberBonusPreview)} ছাড় পান`
                        : `Complete your membership with your email address and get an extra ${formatPrice(memberBonusPreview)} off`}
                    </p>
                  )}
                </div>

                {/* Street Address */}
                <div className="sm:col-span-2">
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingAddress">
                    {t('checkout.street_address')} <span className="text-rose-500">*</span>
                  </label>
                  <textarea 
                    id="billingAddress"
                    name="street-address"
                    autoComplete="street-address"
                    required 
                    rows={2} 
                    value={shippingInfo.address || ''}
                    onChange={(e) => {
                      setShippingInfo({ address: e.target.value });
                      if (isMobile) liveFieldError('address', e.target.value.trim() ? validateAddressValue(e.target.value) : '');
                      else clearFieldError('address');
                    }}
                    onBlur={(e) => liveFieldError('address', validateAddressValue(e.target.value))}
                    placeholder={t('checkout.street_placeholder')} 
                    className={`w-full text-base bg-zinc-50 border ${fieldErrors.address ? 'border-rose-500' : 'border-zinc-300'} rounded-xl px-4 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition resize-y`}
                  />
                  {fieldErrors.address && <p className="mt-1 text-sm text-rose-600 font-semibold">{fieldErrors.address}</p>}
                </div>

                {/* District Dropdown (must pick from list) */}
                <div>
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingDistrict">
                    {t('checkout.district')} <span className="text-rose-500">*</span>
                  </label>
                  <LocationSelect
                    id="billingDistrict"
                    value={shippingInfo.district || ''}
                    options={DISTRICT_NAMES}
                    onSelect={(name) => {
                      const patch = { district: name };
                      if (name !== shippingInfo.district) patch.thana = '';
                      setShippingInfo(patch);
                      clearFieldError('district', 'thana');
                      if (!name) liveFieldError('district', isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার জেলা নির্বাচন করুন' : 'Please select your district from the list');
                    }}
                    onOpenChange={setIsDistrictOpen}
                    placeholder={t('checkout.district_placeholder')}
                    error={fieldErrors.district}
                    clearLabel={t('checkout.clear_district')}
                    emptyText={noMatchText}
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-zinc-900 mb-1.5" htmlFor="billingThana">
                    {t('checkout.thana')} {isBillingDhaka || !isMobile ? <span className="text-rose-500">*</span> : <span className="font-medium text-black">{isBn ? '(ঐচ্ছিক)' : '(optional)'}</span>}
                  </label>
                  {isBillingDhaka ? (
                    <LocationSelect
                      id="billingThana"
                      value={shippingInfo.thana || ''}
                      options={billingThanas.options}
                      onSelect={(name) => {
                        setShippingInfo({ thana: name });
                        clearFieldError('thana');
                      }}
                      onOpenChange={setIsThanaOpen}
                      placeholder={billingThanas.loading ? loadingText : (isBn ? 'থানা / এলাকা নির্বাচন করুন' : 'Select thana / area')}
                      error={fieldErrors.thana}
                      emptyText={noMatchText}
                    />
                  ) : (
                    <>
                      <input
                        type="text"
                        id="billingThana"
                        list="billingThanaList"
                        autoComplete="address-level3"
                        value={shippingInfo.thana || ''}
                        onChange={(e) => { setShippingInfo({ thana: e.target.value }); clearFieldError('thana'); }}
                        placeholder={isBn ? 'যেমন: মিরপুর, সাভার' : 'e.g. Mirpur, Savar'}
                        className={`w-full text-base bg-zinc-50 border ${fieldErrors.thana ? 'border-rose-500' : 'border-zinc-300'} rounded-xl px-4 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition`}
                      />
                      <datalist id="billingThanaList">
                        {billingThanas.options.map((o) => <option key={o} value={o} />)}
                      </datalist>
                    </>
                  )}
                  {fieldErrors.thana && <p className="mt-1 text-sm text-rose-600 font-semibold">{fieldErrors.thana}</p>}
                </div>
              </div>

            </div>

            {/* Delivery Charge Tier Info (Auto calculated based on active location; desktop only) */}
            {!isMobile && (
            <div className="bg-zinc-50/90 border border-zinc-200 rounded-3xl p-6 space-y-3 relative z-0">
              <div className="border-b border-zinc-200 pb-2.5 flex items-center justify-between">
                <h4 className="text-xs font-heading font-bold text-zinc-900 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📦</span> {t('checkout.delivery_tier_title')}
                </h4>
                <span className="text-[11px] text-black">{t('checkout.auto_calculated')}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Tier 1: Inside Dhaka */}
                <div className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                  (totals.originalDeliveryFee ?? totals.deliveryFee) === 70
                    ? 'border-brand-700 bg-brand-50/70 text-brand-900 font-bold shadow-xs'
                    : 'border-zinc-200 bg-white text-zinc-400 opacity-60'
                }`}>
                  <div>
                    <span className="text-xs font-bold block">{t('checkout.inside_dhaka')}</span>
                    <span className="text-[10px] text-black">{t('checkout.inside_dhaka_time')}</span>
                  </div>
                  {totals.isFreeDelivery && (totals.originalDeliveryFee ?? totals.deliveryFee) === 70 ? (
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      <span className="line-through text-zinc-400 font-normal text-[10px] mr-1">৳70</span>
                      {isBn ? 'ফ্রি' : 'FREE'}
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-bold text-brand-800">৳70</span>
                  )}
                </div>

                {/* Tier 2: Dhaka Suburbs */}
                <div className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                  (totals.originalDeliveryFee ?? totals.deliveryFee) === 90
                    ? 'border-brand-700 bg-brand-50/70 text-brand-900 font-bold shadow-xs'
                    : 'border-zinc-200 bg-white text-zinc-400 opacity-60'
                }`}>
                  <div>
                    <span className="text-xs font-bold block">{t('checkout.dhaka_suburbs')}</span>
                    <span className="text-[10px] text-black">{t('checkout.dhaka_suburbs_time')}</span>
                  </div>
                  {totals.isFreeDelivery && (totals.originalDeliveryFee ?? totals.deliveryFee) === 90 ? (
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      <span className="line-through text-zinc-400 font-normal text-[10px] mr-1">৳90</span>
                      {isBn ? 'ফ্রি' : 'FREE'}
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-bold text-brand-800">৳90</span>
                  )}
                </div>

                {/* Tier 3: Outside Dhaka */}
                <div className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${
                  (totals.originalDeliveryFee ?? totals.deliveryFee) === 120
                    ? 'border-brand-700 bg-brand-50/70 text-brand-900 font-bold shadow-xs'
                    : 'border-zinc-200 bg-white text-zinc-400 opacity-60'
                }`}>
                  <div>
                    <span className="text-xs font-bold block">{t('checkout.outside_dhaka')}</span>
                    <span className="text-[10px] text-black">{t('checkout.outside_dhaka_time')}</span>
                  </div>
                  {totals.isFreeDelivery && (totals.originalDeliveryFee ?? totals.deliveryFee) === 120 ? (
                    <span className="text-xs font-mono font-bold text-emerald-700">
                      <span className="line-through text-zinc-400 font-normal text-[10px] mr-1">৳120</span>
                      {isBn ? 'ফ্রি' : 'FREE'}
                    </span>
                  ) : (
                    <span className="text-xs font-mono font-bold text-brand-800">৳120</span>
                  )}
                </div>
              </div>
            </div>
            )}

            {/* Order Notes Section */}
            <div className="bg-white border border-zinc-200 rounded-2xl md:rounded-3xl p-3.5 md:p-6 shadow-xs space-y-2">
              <label className="block text-xs font-heading font-bold text-zinc-900 uppercase tracking-wider flex items-center justify-between" htmlFor="orderNotes">
                <span className="flex items-center gap-1.5">
                  <span>📝</span> {t('checkout.order_notes')}
                </span>
                <span className="text-zinc-400 font-normal lowercase text-[10px]">{t('checkout.optional')}</span>
              </label>
              <textarea
                id="orderNotes"
                rows={2}
                value={orderNotes || ''}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder={t('checkout.notes_placeholder')}
                className="w-full text-base bg-zinc-50 border border-zinc-300 rounded-xl px-4 py-3 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition resize-y"
              />
            </div>

          </div>

          {/* Right Column: Payment Method & Order Summary Sidebar */}
          <div className="lg:col-span-5 space-y-3 md:space-y-6">
            
            {/* Payment Method Card - COD Only (desktop only) */}
            {!isMobile && (
            <div className="bg-white border border-zinc-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="border-b border-zinc-100 pb-3 flex items-center justify-between">
                <h3 className="text-sm font-heading font-bold text-zinc-900 uppercase tracking-wider">
                  {t('checkout.payment_method')}
                </h3>
                <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md">{t('checkout.verified')}</span>
              </div>

              {/* Cash on Delivery Selection */}
              <div className="border-2 border-brand-700 bg-brand-50/50 rounded-2xl p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-5 h-5 rounded-full bg-brand-800 text-white flex items-center justify-center text-xs font-bold">✓</div>
                  <div>
                    <span className="text-xs sm:text-sm font-bold text-zinc-900 block">{t('checkout.cod')}</span>
                    <span className="text-[11px] text-black">{t('checkout.cod_desc')}</span>
                  </div>
                </div>
                <span className="text-xs font-bold text-brand-900 bg-brand-100 px-2 py-0.5 rounded">{t('checkout.primary')}</span>
              </div>
            </div>
            )}

            {/* Order Summary Sidebar */}
            <div className="bg-zinc-50/90 border border-zinc-200 rounded-2xl md:rounded-3xl p-3.5 md:p-6 shadow-xs space-y-3 md:space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                <h3 className="text-sm font-heading font-bold text-zinc-900 uppercase tracking-wider">{t('checkout.order_items', { n: totals.itemCount })}</h3>
                <button 
                  type="button"
                  onClick={openCartDrawer} 
                  className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold text-zinc-800 bg-white hover:bg-rose-50 border border-zinc-300 hover:border-brand-500 hover:text-brand-800 px-3 py-1 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                >
                  <svg className="w-3 h-3 text-brand-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                  <span>{t('checkout.edit_cart')}</span>
                </button>
              </div>

              <div className="space-y-3 max-h-56 overflow-y-auto pr-1">
                {cartKeys.map((cartKey) => {
                  const parts = cartKey.split(':::');
                  const baseSlug = parts[0];
                  const variantName = parts[1];
                  const baseItem = products[baseSlug] || { name: baseSlug, price: 0 };
                  const variant = variantName && baseItem.variants ? baseItem.variants.find(v => v.size === variantName) : null;
                  
                  let itemPrice = baseItem.price;
                  if (variant) {
                    itemPrice = Number(variant.offerPrice > 0 ? variant.offerPrice : (variant.price || variant.regularPrice || 0));
                  } else if (baseItem.offerPrice > 0) {
                    itemPrice = baseItem.offerPrice;
                  }

                  let regularPrice = baseItem.regularPrice;
                  if (variant) {
                    regularPrice = Number(variant.regularPrice > 0 ? variant.regularPrice : (variant.price || 0));
                  }

                  const itemName = variant ? `${baseItem.name} (${variantName})` : baseItem.name;
                  const qty = cart[cartKey];
                  
                  return (
                    <div key={cartKey} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-zinc-900">{itemName}</span>
                        <span className="text-black font-bold">× {qty}</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 font-mono">
                        <span className="font-bold text-zinc-900">৳{itemPrice * qty}</span>
                        {regularPrice > itemPrice && (
                          <span className="text-[11px] text-black line-through">৳{regularPrice * qty}</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>


              {/* Promo / Coupon Code Section */}
              <div className="border-t border-zinc-200/90 pt-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-800">
                  <span className="flex items-center gap-1.5">
                    <span>🏷️</span>
                    <span>{t('checkout.coupon_label', 'কুপন কোড / Promo Code')}</span>
                  </span>
                  {appliedCoupon && (
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                      ✓ {appliedCoupon.discountType === 'free_shipping' 
                          ? (isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery')
                          : (appliedCoupon.discountType === 'percentage' 
                              ? `${appliedCoupon.discountValue}% OFF` 
                              : `৳${appliedCoupon.discountValue} OFF`)}
                      {appliedCoupon.isAutoApplied && (
                        <span className="text-[9px] bg-emerald-200 text-emerald-950 font-bold px-1 rounded ml-0.5">
                          {isBn ? 'স্বয়ংক্রিয়' : 'Auto'}
                        </span>
                      )}
                    </span>
                  )}
                </div>

                {appliedCoupon ? (
                  <div className="flex items-center justify-between bg-emerald-50/90 border border-emerald-300 rounded-xl px-3 py-2 text-xs shadow-2xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-emerald-950 tracking-wider">
                        {appliedCoupon.code}
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-700">
                        {appliedCoupon.discountType === 'free_shipping'
                          ? `(${isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'})`
                          : `(-৳${totals.discountAmount})`}
                      </span>
                      {appliedCoupon.isAutoApplied && (
                        <span className="text-[10px] bg-emerald-200/80 text-emerald-900 font-bold px-1.5 py-0.5 rounded">
                          {isBn ? 'স্বয়ংক্রিয় প্রয়োগ' : 'Auto-Applied'}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-xs font-bold text-rose-600 hover:text-rose-800 hover:bg-rose-100/60 px-2 py-0.5 rounded-md transition cursor-pointer"
                    >
                      {t('checkout.remove_coupon', 'মুছুন')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponCodeInput}
                        onChange={(e) => setCouponCodeInput(e.target.value.toUpperCase())}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            applyCoupon();
                          }
                        }}
                        placeholder={t('checkout.coupon_placeholder', 'কুপন কোড লিখুন')}
                        className="flex-1 text-base uppercase font-mono tracking-wider bg-white border border-zinc-300 rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-brand-700/30 focus:border-brand-700 transition"
                      />
                      <button
                        type="button"
                        disabled={isApplyingCoupon || !couponCodeInput.trim()}
                        onClick={() => applyCoupon()}
                        className="bg-zinc-900 hover:bg-brand-800 disabled:opacity-50 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition shadow-xs cursor-pointer flex items-center justify-center shrink-0"
                      >
                        {isApplyingCoupon ? (
                          <span className="inline-block w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <span>{t('checkout.apply_coupon', 'প্রয়োগ করুন')}</span>
                        )}
                      </button>
                    </div>
                    {couponError && (
                      <p className="text-[11px] text-rose-600 font-semibold pl-1">
                        {couponError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-zinc-200 pt-3 space-y-2 text-xs">
                <div className="flex justify-between text-black font-medium">
                  <span>{t('checkout.subtotal')}</span>
                  <span className="font-bold text-zinc-900 font-mono">৳{totals.subtotal}</span>
                </div>

                {totals.groupDiscount > 0 && (
                  <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200">
                    <span>{isBn ? 'গ্রুপ অফার ডিসকাউন্ট' : 'Group Offer Discount'}</span>
                    <span className="font-mono text-emerald-800 font-bold">-৳{totals.groupDiscount}</span>
                  </div>
                )}
                {totals.siteWideDiscount > 0 && (
                  <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200">
                    <span>{totals.siteWideOfferName || (isBn ? 'অফার ডিসকাউন্ট' : 'Offer Discount')}</span>
                    <span className="font-mono text-emerald-800 font-bold">-৳{totals.siteWideDiscount}</span>
                  </div>
                )}
                {totals.couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-800 font-bold bg-emerald-50 px-2.5 py-1.5 rounded-xl border border-emerald-200">
                    <span className="flex items-center gap-1.5">
                      <span>🏷️</span>
                      <span>{t('checkout.coupon_discount', 'কুপন ডিসকাউন্ট')} {appliedCoupon?.code ? `(${appliedCoupon.code})` : ''}</span>
                    </span>
                    <span className="font-mono text-emerald-800 font-bold">-৳{totals.couponDiscount}</span>
                  </div>
                )}

                <div className="flex justify-between text-black font-medium">
                  <span>{t('checkout.delivery_charge', { area: activeDistrict ? activeDistrict.toUpperCase() : 'STANDARD' })}</span>
                  {totals.isFreeDelivery ? (
                    <span className="font-bold text-emerald-700 font-mono flex items-center gap-1">
                      <span className="line-through text-zinc-400 font-normal text-[11px]">৳{totals.originalDeliveryFee}</span>
                      <span>{isBn ? 'ফ্রি' : 'FREE'}</span>
                    </span>
                  ) : (
                    <span className="font-bold text-zinc-900 font-mono">৳{totals.deliveryFee}</span>
                  )}
                </div>
                <div className="border-t border-zinc-200 pt-2 flex justify-between items-baseline">
                  <span className="text-sm font-bold text-zinc-900">{t('checkout.grand_total')}</span>
                  <span className="text-xl font-extrabold text-brand-800 font-mono">৳{totals.grandTotal}</span>
                </div>
              </div>

              {/* Delivery Timeline Notice (Replaces advance payment warning) */}
              <div className="bg-amber-50/90 border border-amber-300/80 rounded-2xl p-4 text-xs text-zinc-900 space-y-2 shadow-2xs">
                <div className="flex items-center gap-2 font-bold text-amber-950 text-xs sm:text-sm">
                  <span className="text-base">🚚</span>
                  <span>{isBn ? 'ডেলিভারি সময়সীমা:' : 'Estimated Delivery Time:'}</span>
                </div>
                <div className="space-y-1.5 pl-6 text-zinc-800 font-semibold text-xs leading-relaxed">
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"></span>
                    <strong className="font-bold text-zinc-900">{isBn ? 'ঢাকার ভেতরে —' : 'Inside Dhaka —'}</strong>
                    <span>{isBn ? '১-২ দিনের মধ্যে' : 'Within 1-2 days'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-600 shrink-0"></span>
                    <strong className="font-bold text-zinc-900">{isBn ? 'ঢাকার বাইরে —' : 'Outside Dhaka —'}</strong>
                    <span>{isBn ? '২-৩ দিনের মধ্যে ডেলিভারি পাবেন' : 'Within 2-3 days delivery'}</span>
                  </div>
                </div>
              </div>

              {/* Terms & Conditions Agreement */}
              <div className="pt-2 border-t border-zinc-200 space-y-3">
                {!isMobile && (
                <div className="bg-zinc-50 border border-zinc-200 rounded-2xl p-3.5 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-zinc-900 text-xs sm:text-sm">
                    <span className="text-base">📋</span>
                    <span>{isBn ? 'শর্তাবলী (Terms & Conditions)' : 'Terms & Conditions'}</span>
                  </div>
                  <ol className="list-decimal pl-5 space-y-1.5 text-zinc-800 font-medium text-xs leading-relaxed">
                    <li>
                      {isBn
                        ? 'ডেলিভারিম্যানের কাছ থেকে পণ্য গ্রহণের সময় টাকা দেওয়ার আগে অবশ্যই পণ্য চেক করে নিন। পণ্য গ্রহণ করার পর তা আর ফেরত দেওয়া যাবে না।'
                        : 'Please check the product before paying the delivery man. Once received, the product cannot be returned.'}
                    </li>
                    <li>
                      {isBn
                        ? 'যেসব পণ্য ফুল প্যাকেট হিসেবে নয়, ভেঙে (খুচরা) বিক্রি করা হয়, সেগুলোর কোনো রিটার্ন হবে না।'
                        : 'Products sold loose (not as a full sealed pack) are not eligible for return.'}
                    </li>
                    <li>
                      {isBn
                        ? '১০০০ টাকার বেশি অর্ডারের ক্ষেত্রে ডেলিভারি চার্জের সমপরিমাণ টাকা মোবাইল ওয়ালেটে (বিকাশ/নগদ) অগ্রিম সেন্ড মানি করতে হতে পারে। অর্ডার করার পর আমাদের টিম এ বিষয়ে আপনার সাথে যোগাযোগ করবে।'
                        : 'For orders above 1000 BDT, an advance equal to the delivery charge may need to be sent via mobile wallet (bKash/Nagad). Our team will contact you about this after you place the order.'}
                    </li>
                  </ol>
                </div>
                )}

                <label className="flex items-start gap-3 cursor-pointer text-sm sm:text-base text-zinc-900 font-medium select-none">
                  <input
                    type="checkbox"
                    id="agreeTerms"
                    required={!isMobile}
                    checked={agreedToTerms}
                    onChange={(e) => { setAgreedToTerms(e.target.checked); clearFieldError('terms'); }}
                    className="mt-0.5 h-5 w-5 rounded border-zinc-300 text-brand-700 focus:ring-brand-700 accent-brand-700 cursor-pointer shrink-0"
                  />
                  <span className="leading-snug">
                    {t('checkout.agree_terms')} <span className="text-rose-500 font-bold">*</span>
                  </span>
                </label>
                {fieldErrors.terms && <p className="text-sm text-rose-600 font-semibold">{fieldErrors.terms}</p>}

                {isSpamUser ? (
                  <a
                    href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals }))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#25D366] hover:bg-[#1fb858] text-white font-bold text-base sm:text-lg py-4 px-6 rounded-2xl shadow-lg transition flex items-center justify-center gap-2.5 cursor-pointer"
                  >
                    <svg className="w-5 h-5 fill-current shrink-0" viewBox="0 0 24 24">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                    </svg>
                    <span>{isBn ? 'WhatsApp-এ অর্ডার করুন' : 'Order via WhatsApp'}</span>
                  </a>
                ) : (
                  <button
                    type="submit" 
                    disabled={isProcessing}
                    className={`w-full bg-brand-700 hover:bg-brand-800 disabled:opacity-60 text-white font-bold text-base sm:text-lg py-4 px-6 rounded-2xl shadow-lg transition flex items-center justify-center gap-2 cursor-pointer`}
                  >
                    {isProcessing ? (
                      <>
                        <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                        </svg>
                        <span>{t('checkout.placing_order')}</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5 text-rose-300" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        <span>{t('checkout.confirm_order', 'অর্ডার কনফার্ম করুন')} · {formatPrice(totals.grandTotal)}</span>
                      </>
                    )}
                  </button>
                )}
              </div>

            </div>

          </div>

        </div>
      </form>

    </div>
  );
};

export default CheckoutView;
