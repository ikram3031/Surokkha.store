import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useStore, isGroupPieceKey } from '../store/useStore';
import { DISTRICTS } from '../data/districts';
import LocationSelect, { useThanas } from '../components/LocationSelect';
import { trackInitiateCheckout, trackCheckoutClickedPurchase, saveCheckoutLead } from '../utils/analytics';
import { useCheckoutLead, noteCheckoutAction } from '../checkout-core';
import { useTranslation } from '../i18n/useTranslation';
import { SITE_CONFIG, getSiteWhatsappUrl, getSitePhoneDisplay } from '../config/siteConfig';
import { fetchCheckoutDetails, getCustomerToken } from '../utils/customerAuth';
import OrderVerifyModal, { buildWhatsAppOrderMessage } from '../components/OrderVerifyModal';
import ProductArtwork from '../components/ProductArtwork';
import './CheckoutViewTwo.css';

// Checkout ViewTwo following the dark Surokkha Crimson single-column layout while preserving all existing validation and features
const CheckoutViewTwo = () => {
  const { t, isBn } = useTranslation();
  const cart = useStore((state) => state.cart);
  const products = useStore((state) => state.products);
  const navigateTo = useStore((state) => state.navigateTo);
  const openCartDrawer = useStore((state) => state.openCartDrawer);
  const getCartTotals = useStore((state) => state.getCartTotals);
  const submitOrder = useStore((state) => state.submitOrder);
  useStore((state) => state.customer);
  useStore((state) => state.siteWideOffers);

  const [contactModal, setContactModal] = useState(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const showToast = useStore((state) => state.showToast);

  const shippingInfo = useStore((state) => state.shippingInfo);
  const setShippingInfo = useStore((state) => state.setShippingInfo);
  const shippingAddress = useStore((state) => state.shippingAddress);
  const setShippingAddress = useStore((state) => state.setShippingAddress);
  const sameAsBilling = useStore((state) => state.sameAsBilling);
  const setSameAsBilling = useStore((state) => state.setSameAsBilling);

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
  const [isDistrictOpen, setIsDistrictOpen] = useState(false);
  const [isThanaOpen, setIsThanaOpen] = useState(false);

  const [emailError, setEmailError] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [shipPhoneError, setShipPhoneError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isCouponOpen, setIsCouponOpen] = useState(() => Boolean(storeAppliedCoupon));
  const [joinMember, setJoinMember] = useState(() => Boolean(shippingInfo?.email));
  const [isSpamPhone, setIsSpamPhone] = useState(false);
  const [isSpamEmail, setIsSpamEmail] = useState(false);
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const isSpamUser = isSpamPhone || isSpamEmail;

  const MOBILE_QUERY = '(max-width: 767px)';
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(MOBILE_QUERY).matches);
  const [isSummaryExpanded, setIsSummaryExpanded] = useState(() => !(typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(MOBILE_QUERY).matches));

  useEffect(() => {
    if (!sameAsBilling) setSameAsBilling(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const billingThanas = useThanas(shippingInfo.district);
  const shippingThanas = useThanas(sameAsBilling ? '' : shippingAddress.district);

  // Clears specified validation keys from fieldErrors state
  const clearFieldError = (...keys) => {
    setFieldErrors((prev) => {
      const next = { ...prev };
      keys.forEach((k) => delete next[k]);
      return next;
    });
  };

  const totals = getCartTotals();
  const memberBonusPreview = Math.round((Number(totals.subtotal) || 0) * 0.05);
  const appliedCoupon = totals.appliedCoupon || storeAppliedCoupon;

  useEffect(() => {
    if (appliedCoupon || couponError) setIsCouponOpen(true);
  }, [appliedCoupon, couponError]);

  useEffect(() => {
    if (shippingInfo?.email) setJoinMember(true);
  }, [shippingInfo?.email]);

  const cartKeys = Object.keys(cart).filter((k) => cart[k] > 0);

  // Formats numeric amount with localized Bengali or English digits
  const formatPrice = (val) => {
    const num = Number(val) || 0;
    if (isBn) {
      const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
      return '৳' + String(num).replace(/[0-9]/g, (d) => bnDigits[d]);
    }
    return `৳${num}`;
  };

  const hasTriggeredIcRef = useRef(false);

  // Fires InitiateCheckout once per checkout session on first customer form input
  const triggerInitiateCheckoutOnce = () => {
    if (hasTriggeredIcRef.current || totals.itemCount <= 0) return;
    hasTriggeredIcRef.current = true;
    noteCheckoutAction();
    trackInitiateCheckout(cart, products, totals);
  };

  useEffect(() => {
    if (totals.itemCount > 0) {
      noteCheckoutAction();
    }
  }, []);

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

  const leadRef = useRef(null);

  // Builds abandoned checkout lead payload from current form and cart state
  const buildLead = () => ({
    fullName: shippingInfo.fullName,
    phone: shippingInfo.phone,
    email: shippingInfo.email,
    address: shippingInfo.address,
    district: shippingInfo.district,
    thana: shippingInfo.thana,
    skipMetaInitiateCheckout: !hasTriggeredIcRef.current,
    cartTotal: totals.grandTotal || totals.subtotal || 0,
    items: cartKeys.map((cartKey) => {
      const prod = products[cartKey.split(':::')[0]];
      return { slug: cartKey, name: prod?.name || cartKey, quantity: cart[cartKey], unitPrice: Number(prod?.price) || 0 };
    })
  });

  useCheckoutLead(() => leadRef.current(), [shippingInfo.fullName, shippingInfo.phone, shippingInfo.email, shippingInfo.address, shippingInfo.district, shippingInfo.thana, totals.grandTotal, cartKeys.join(',')], isSubmittingRef);
  leadRef.current = buildLead;

  const fetchProducts = useStore((state) => state.fetchProducts);

  useEffect(() => {
    cartKeys.forEach((cartKey) => {
      const baseSlug = cartKey.split(':::')[0];
      if (!products[baseSlug] && !isGroupPieceKey(baseSlug)) {
        fetchProducts(baseSlug);
      }
    });
  }, [cartKeys, products, fetchProducts]);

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

  // Checks if the selected district is Dhaka
  const isDhakaDistrict = (d) => String(d || '').trim().toLowerCase() === 'dhaka';
  const isBillingDhaka = isDhakaDistrict(shippingInfo.district);

  // Validates selected district and Dhaka thana against available options
  const getLocationErrors = () => {
    const errs = {};
    const districtMsg = isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার জেলা নির্বাচন করুন' : 'Please select your district from the list';
    const dhakaThanaMsg = isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার থানা / এলাকা নির্বাচন করুন' : 'Please select your thana / area from the list';
    const check = (district, thana, dKey, tKey, thanaOptions) => {
      if (!district || !DISTRICT_NAMES.includes(district)) {
        errs[dKey] = districtMsg;
      } else if (isDhakaDistrict(district)) {
        const cleanThana = String(thana || '').trim();
        if (!cleanThana || (thanaOptions.length > 0 && !thanaOptions.includes(cleanThana))) {
          errs[tKey] = dhakaThanaMsg;
        }
      }
    };
    check(shippingInfo.district, shippingInfo.thana, 'district', 'thana', billingThanas.options);
    if (!sameAsBilling) {
      check(shippingAddress.district, shippingAddress.thana, 'shipDistrict', 'shipThana', shippingThanas.options);
    }
    return errs;
  };

  const FIELD_IDS = { district: 'billingDistrict', thana: 'billingThana', shipDistrict: 'shipDistrict', shipThana: 'shipThana' };

  // Smoothly scrolls the viewport to an invalid field
  const scrollToField = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Converts Bengali numerals in a string to ASCII digits
  const convertBnToEnDigits = (str) => {
    if (!str) return '';
    const bnToEn = { '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4', '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9' };
    return String(str).replace(/[০-৯]/g, (char) => bnToEn[char] || char);
  };

  // Validates optional email address format
  const validateEmail = (value) => {
    const trimmed = (value || '').trim();
    if (!trimmed) return '';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(trimmed) ? '' : t('checkout.error_email_invalid');
  };

  // Checks entered email against fake-order and spam lists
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

  // Normalizes phone input into +8801XXXXXXXXX format
  const normalizePhoneValue = (value) => {
    let raw = convertBnToEnDigits(value || '').trim();
    if (!raw) return '';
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

  // Validates Bangladesh mobile phone number
  const validatePhoneValue = (value) => {
    if (!value || !value.trim()) return t('checkout.error_phone_required');
    const normalized = normalizePhoneValue(value);
    const phoneRegex = /^\+8801[3-9]\d{8}$/;
    if (!phoneRegex.test(normalized)) {
      return t('checkout.error_phone_invalid');
    }
    return '';
  };

  // Checks entered phone number against spam or fake-order lists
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

  // Validates customer full name presence
  const validateNameValue = (value) => ((value || '').trim() ? '' : (isBn ? 'অনুগ্রহ করে আপনার নাম লিখুন' : 'Please enter your name'));

  // Validates delivery street address length
  const validateAddressValue = (value) => {
    const trimmed = (value || '').trim();
    if (!trimmed) return isBn ? 'অনুগ্রহ করে আপনার সম্পূর্ণ ঠিকানা লিখুন' : 'Please enter your full address';
    if (trimmed.length < 5) return isBn ? 'ঠিকানা আরেকটু বিস্তারিত লিখুন (বাসা, রোড, এলাকা)' : 'Please write a more detailed address (house, road, area)';
    return '';
  };

  // Updates field error state live on mobile or after initial submit
  const liveFieldError = (key, message) => {
    if (!isMobile && !hasSubmitted) return;
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (message) next[key] = message; else delete next[key];
      return next;
    });
  };

  // Sanitizes typed or pasted Bangladesh mobile input into 11-digit 01XXXXXXXXX format
  const sanitizeBdPhone = (raw) => {
    let digits = convertBnToEnDigits(raw || '').replace(/\D/g, '');
    if (digits.startsWith('8801')) digits = '0' + digits.slice(3);
    else if (digits.startsWith('1') && digits.length === 10) digits = '0' + digits;
    return digits.slice(0, 11);
  };

  // Updates billing phone state and schedules spam/fake-order check
  const handleBillingPhoneChange = (value) => {
    const cleaned = sanitizeBdPhone(value);
    setShippingInfo({ phone: cleaned });
    if (cleaned) triggerInitiateCheckoutOnce();
    setIsSpamPhone(false);
    clearTimeout(phoneTimerRef.current);
    if (!cleaned) {
      setPhoneError(hasSubmitted ? t('checkout.error_phone_required') : '');
      return;
    }
    if (cleaned.length < 11 || !/^01[3-9]\d{8}$/.test(cleaned)) {
      setPhoneError(isBn ? '১১ ডিজিটের সঠিক মোবাইল নম্বর লিখুন (যেমন: 01XXXXXXXXX)' : 'Enter a valid 11-digit number (e.g., 01XXXXXXXXX)');
      return;
    }
    setPhoneError('');
    phoneTimerRef.current = setTimeout(() => {
      checkFakePhone(cleaned);
    }, 600);
  };

  // Validates all checkout fields and opens verification modal on success
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || isProcessing || isSpamUser) return;
    setHasSubmitted(true);

    let billingPh = shippingInfo.phone || '';
    const shipPh = shippingAddress.phone || '';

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

    const emailErr = validateEmail(shippingInfo.email) || emailError;
    const phErr = validatePhoneValue(billingPh) || (isSpamPhone ? phoneError : '');
    const shipPhErr = !sameAsBilling ? validatePhoneValue(shipPh) : '';

    const locationErrs = getLocationErrors();
    const nameErr = validateNameValue(shippingInfo.fullName || (!sameAsBilling ? shippingAddress.fullName : ''));
    if (nameErr) locationErrs.fullName = nameErr;
    const addressErr = validateAddressValue(shippingInfo.address || (!sameAsBilling ? shippingAddress.address : ''));
    if (addressErr) locationErrs.address = addressErr;

    if (!sameAsBilling) {
      if (!shippingAddress.fullName?.trim()) {
        locationErrs.shipFullName = isBn ? 'প্রাপকের নাম লিখুন' : 'Please enter recipient name';
      }
      if (!shippingAddress.address?.trim()) {
        locationErrs.shipAddress = isBn ? 'ডেলিভারি ঠিকানা লিখুন' : 'Please enter delivery address';
      }
    }

    setEmailError(emailErr);
    setPhoneError(phErr);
    setShipPhoneError(shipPhErr);
    setFieldErrors(locationErrs);

    const hasAnyError = Boolean(
      emailErr ||
      phErr ||
      shipPhErr ||
      Object.keys(locationErrs).length > 0
    );

    if (hasAnyError) {
      const summaryEl = document.getElementById('checkoutValidationSummary');
      if (summaryEl) {
        summaryEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        const firstInvalid =
          (locationErrs.district && FIELD_IDS.district) ||
          (locationErrs.thana && FIELD_IDS.thana) ||
          (locationErrs.fullName && 'billingFullName') ||
          (phErr && 'billingPhone') ||
          (emailErr && 'billingEmail') ||
          (locationErrs.address && 'billingAddress') ||
          (shipPhErr && 'shipPhone') ||
          (locationErrs.shipDistrict && FIELD_IDS.shipDistrict) ||
          (locationErrs.shipThana && FIELD_IDS.shipThana);
        if (firstInvalid) scrollToField(firstInvalid);
      }
      return;
    }

    if (totals.groupBlocked) {
      const need = Math.max(0, Number(totals.groupBlocked.rule.minOrderAmount || 0) - totals.groupBlocked.subtotal);
      showToast(isBn ? `${totals.groupBlocked.rule.name}: আরও ৳${need} এর পণ্য যোগ করুন` : `${totals.groupBlocked.rule.name}: add ৳${need} more`);
      return;
    }

    setVerifyModalOpen(true);
  };

  // Submits verified order after email OTP confirmation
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

  // Validates minimum name and phone, saves checkout lead, opens WhatsApp, and shows thank-you screen
  const handleStickyWhatsApp = () => {
    const nameErr = validateNameValue(shippingInfo.fullName);
    const phErr = validatePhoneValue(shippingInfo.phone);
    setHasSubmitted(true);
    setPhoneError(phErr);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (nameErr) next.fullName = nameErr; else delete next.fullName;
      return next;
    });
    if (nameErr || phErr) {
      const targetId = nameErr ? 'billingFullName' : 'billingPhone';
      scrollToField(targetId);
      const el = document.getElementById(targetId);
      if (el && typeof el.focus === 'function') el.focus();
      return;
    }
    saveCheckoutLead(buildLead(), true);
    const waText = buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals });
    const webUrl = getSiteWhatsappUrl(waText);
    const win = window.open(webUrl, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = webUrl;
    setLeadSubmitted(true);
  };

  // Submits pending order as a lead when customer chooses WhatsApp confirmation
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
      const result = await submitOrder(null, { isLead: true });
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
  const payableTotal = activeDistrict
    ? totals.grandTotal
    : Math.max(0, (totals.grandTotal || 0) - (totals.isFreeDelivery ? 0 : (totals.deliveryFee || 0)));

  const isNearbyDistrict = activeDistrict === 'gazipur' || activeDistrict === 'narayanganj';
  const isDhakaSuburb = isBillingDhaka && Boolean(shippingInfo.thana) && !totals.isFreeDelivery && Number(totals.deliveryFee) > 70;

  const validationSummary = [
    fieldErrors.district && { id: FIELD_IDS.district, message: fieldErrors.district },
    fieldErrors.thana && { id: FIELD_IDS.thana, message: fieldErrors.thana },
    fieldErrors.fullName && { id: 'billingFullName', message: fieldErrors.fullName },
    phoneError && { id: 'billingPhone', message: phoneError },
    emailError && { id: 'billingEmail', message: emailError },
    fieldErrors.address && { id: 'billingAddress', message: fieldErrors.address },
    shipPhoneError && { id: 'shipPhone', message: shipPhoneError },
    fieldErrors.shipDistrict && { id: FIELD_IDS.shipDistrict, message: fieldErrors.shipDistrict },
    fieldErrors.shipThana && { id: FIELD_IDS.shipThana, message: fieldErrors.shipThana },
  ].filter(Boolean);

  if (leadSubmitted) {
    const waText = buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals });
    const waUrl = getSiteWhatsappUrl(waText);
    return (
      <div className="checkout-v2 text-left">
        <div className="checkout-v2-main">
          <section className="checkout-v2-card text-center py-8 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-full bg-[#0e2418] border border-[#1f5c3c] text-[#4ade80] flex items-center justify-center">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-[#fbf5ec]">
              {isBn ? 'থ্যাঙ্ক ইউ ফর সাবমিটিং ইউর ইনফো' : 'Thank you for submitting your info'}
            </h1>
            <p className="text-sm text-[#d9cfd2] max-w-sm mx-auto leading-relaxed">
              {isBn
                ? 'আপনার তথ্য সংরক্ষণ করা হয়েছে। অর্ডার কনফার্ম করতে হোয়াটসঅ্যাপে মেসেজ পাঠান।'
                : 'Your info has been saved. Send the pre-filled message on WhatsApp to confirm.'}
            </p>
            <div className="space-y-2.5 pt-2 max-w-xs mx-auto">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="checkout-v2-wa-btn"
              >
                <span>{isBn ? 'হোয়াটসঅ্যাপে যান' : 'Open WhatsApp'}</span>
              </a>
              <button
                type="button"
                onClick={() => navigateTo('home')}
                className="w-full py-3 px-4 rounded-md border border-[#e6c27a] text-[#f3d9a4] text-sm font-semibold hover:bg-[#2b2010] transition cursor-pointer"
              >
                {isBn ? 'হোম পেজে ফিরুন' : 'Return Home'}
              </button>
            </div>
          </section>
        </div>
      </div>
    );
  }

  return (
    <div className="checkout-v2 text-left">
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

      {contactModal && createPortal(
        <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/85 px-4">
          <div className="relative w-full max-w-sm rounded-2xl bg-[#1c1416] border border-[#3a2a2e] p-6 text-center shadow-2xl text-[#fbf5ec]">
            <button
              type="button"
              onClick={() => setContactModal(null)}
              aria-label="Close"
              className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full text-[#ff8a5c] hover:bg-[#2e140c] cursor-pointer"
            >
              ✕
            </button>
            <h3 className="mb-2 text-lg font-bold text-[#fbf5ec]">
              {contactModal.reason === 'spam' ? 'Sorry!' : 'Contact Us'}
            </h3>
            <p className="mb-5 text-sm text-[#d9cfd2]">{contactModal.message}</p>
            <a
              href={getSiteWhatsappUrl('Hello Surokkha, I want to place an order.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#110d0f] hover:opacity-90"
            >
              {`Contact on WhatsApp (${getSitePhoneDisplay()})`}
            </a>
          </div>
        </div>,
        document.body
      )}

      <div className="checkout-v2-main">
        <div className="checkout-v2-back-row">
          <button
            type="button"
            onClick={() => (window.history.length > 1 ? window.history.back() : navigateTo('shop'))}
            className="checkout-v2-back-btn"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.6" d="M15 19l-7-7 7-7" />
            </svg>
            <span>{isBn ? 'ফিরে যান' : 'Back'}</span>
          </button>
        </div>

        <h1 className="checkout-v2-title">{isBn ? 'চেকআউট' : 'Checkout'}</h1>

        <div className="checkout-v2-trust">
          <svg viewBox="0 0 24 24">
            <rect x="4" y="10" width="16" height="12" rx="3" />
            <path d="M7 10V7a5 5 0 0 1 10 0v3m-5 5v2" />
          </svg>
          <span className="sm:hidden">
            {isBn
              ? '১০০% গোপনীয় প্যাকেজিং ও ক্যাশ অন ডেলিভারি'
              : '100% discreet packaging & Cash on Delivery'}
          </span>
          <span className="hidden sm:inline">
            {isBn
              ? 'সম্পূর্ণ গোপনীয় প্যাকেজিং এবং ক্যাশ অন ডেলিভারিতে অর্ডার করুন। প্যাকেজিং সম্পূর্ণ গোপনীয়ভাবে করা হবে।'
              : 'Order with 100% discreet packaging and Cash on Delivery. Your package is packed completely confidentially.'}
          </span>
        </div>

        <section className={`checkout-v2-card ${!isSummaryExpanded ? 'checkout-v2-card-summary-collapsed' : ''}`}>
          <div className={`checkout-v2-summary-head ${!isSummaryExpanded ? 'checkout-v2-summary-head-collapsed' : ''}`}>
            <button
              type="button"
              onClick={() => setIsSummaryExpanded((prev) => !prev)}
              aria-expanded={isSummaryExpanded}
              className="checkout-v2-summary-toggle"
            >
              {!isSummaryExpanded && (
                <span className="checkout-v2-mini-thumbs" aria-hidden="true">
                  {cartKeys.slice(0, 3).map((cartKey) => {
                    const parts = cartKey.split(':::');
                    const baseSlug = parts[0];
                    const variantName = parts[1];
                    const baseItem = products[baseSlug] || { name: baseSlug };
                    const variant = variantName && baseItem.variants ? baseItem.variants.find((v) => v.size === variantName) : null;
                    const thumb = variant?.imageUrl || baseItem.imageUrl || baseItem.image || (Array.isArray(baseItem.images) ? baseItem.images[0] : '');
                    return (
                      <span key={cartKey} className="checkout-v2-mini-thumb">
                        <ProductArtwork productKey={baseItem} customImageUrl={thumb} sizeClass="w-full h-full" imgClassName="w-full h-full object-cover object-center rounded-none" roundedClass="rounded-none" />
                      </span>
                    );
                  })}
                </span>
              )}
              <span className="checkout-v2-summary-meta">
                <span className="checkout-v2-summary-title">{t('checkout.order_items', { n: totals.itemCount })}</span>
                {!isSummaryExpanded && (
                  <span className="checkout-v2-summary-inline-total">
                    <b>{formatPrice(payableTotal)}</b>
                    {totals.isFreeDelivery && (
                      <span className="checkout-v2-summary-free-tag">
                        {isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'}
                      </span>
                    )}
                  </span>
                )}
              </span>
              <svg className={`w-4 h-4 shrink-0 text-[#d9cfd2] transition-transform duration-200 ${isSummaryExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            <button type="button" onClick={openCartDrawer} className="checkout-v2-edit-btn">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              <span>{t('checkout.edit_cart')}</span>
            </button>
          </div>

          {isSummaryExpanded && (
            <>
              <div className="checkout-v2-items">
                {cartKeys.map((cartKey) => {
                  const parts = cartKey.split(':::');
                  const baseSlug = parts[0];
                  const variantName = parts[1];
                  const baseItem = products[baseSlug] || { name: baseSlug, price: 0 };
                  const variant = variantName && baseItem.variants ? baseItem.variants.find((v) => v.size === variantName) : null;

                  let itemPrice = baseItem.price;
                  if (variant) {
                    itemPrice = Number(variant.offerPrice > 0 ? variant.offerPrice : (variant.price || variant.regularPrice || 0));
                  } else if (baseItem.offerPrice > 0) {
                    itemPrice = baseItem.offerPrice;
                  }

                  const itemName = variant ? `${baseItem.name} (${variantName})` : baseItem.name;
                  const qty = cart[cartKey];
                  const thumb = variant?.imageUrl || baseItem.imageUrl || baseItem.image || (Array.isArray(baseItem.images) ? baseItem.images[0] : '');

                  return (
                    <div key={cartKey} className="checkout-v2-item">
                      <div className="checkout-v2-item-thumb overflow-hidden flex items-center justify-center">
                        <ProductArtwork productKey={baseItem} customImageUrl={thumb} sizeClass="w-full h-full" imgClassName="w-full h-full object-cover object-center rounded-none" roundedClass="rounded-none" />
                      </div>
                      <div className="checkout-v2-item-info">
                        <div className="checkout-v2-item-name">{itemName}</div>
                        <small className="checkout-v2-item-qty">
                          {isBn ? `পরিমাণ ${formatPrice(qty).replace(/^৳/, '')}টি` : `Qty: ${qty}`}
                        </small>
                        <div className="checkout-v2-item-price">
                          <span className="checkout-v2-price">{formatPrice(itemPrice * qty)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="checkout-v2-charges">{isBn ? 'ডেলিভারি চার্জ' : 'Delivery Charge'}</div>
              {totals.isFreeDelivery ? (
                <div className="mt-2 text-sm font-bold text-[#4ade80]">
                  {isBn ? '✓ এই অর্ডারে ফ্রি ডেলিভারি প্রযোজ্য' : '✓ Free delivery unlocked on this order'}
                </div>
              ) : (
                <div className="checkout-v2-zones">
                  <div>
                    {isBn ? 'ঢাকা সিটি ' : 'Dhaka City '}
                    <b>{formatPrice(70)}</b>
                    <small>{isBn ? '২৪–৪৮ ঘণ্টায় ডেলিভারি' : '24–48 hours'}</small>
                  </div>
                  <div>
                    {isBn ? 'ঢাকা সিটির বাইরে ' : 'Dhaka Suburbs '}
                    <b>{formatPrice(90)}</b>
                    <small>{isBn ? '২৪–৪৮ ঘণ্টায় ডেলিভারি' : '24–48 hours'}</small>
                  </div>
                  <div>
                    {isBn ? 'ঢাকার বাইরে ' : 'Outside Dhaka '}
                    <b>{formatPrice(120)}</b>
                    <small>{isBn ? '৪৮–৭২ ঘণ্টায় ডেলিভারি' : '48–72 hours'}</small>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        <form id="checkoutForm" onSubmit={handleSubmit} noValidate>
          <section className={`checkout-v2-card relative ${isDistrictOpen || isThanaOpen ? 'z-30' : 'z-10'}`}>
            <h2>
              <svg viewBox="0 0 24 24">
                <path d="M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="3" />
              </svg>
              <span>{isBn ? 'ডেলিভারির তথ্য' : t('checkout.billing_title')}</span>
            </h2>

            {hasSubmitted && validationSummary.length > 0 && (
              <div id="checkoutValidationSummary" role="alert" className="checkout-v2-alert">
                <p className="text-sm font-bold flex items-center gap-2 mb-2">
                  <span>⚠</span>
                  <span>
                    {isBn
                      ? `অর্ডার সম্পন্ন করতে নিচের ${validationSummary.length}টি তথ্য দিন:`
                      : `Please fix ${validationSummary.length} required ${validationSummary.length === 1 ? 'field' : 'fields'} below:`}
                  </span>
                </p>
                <ul className="list-disc list-inside space-y-1">
                  {validationSummary.map((err) => (
                    <li key={err.id}>
                      <button
                        type="button"
                        onClick={() => {
                          scrollToField(err.id);
                          const el = document.getElementById(err.id);
                          if (el && typeof el.focus === 'function') el.focus();
                        }}
                        className="checkout-v2-alert-link"
                      >
                        {err.message}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="checkout-v2-field">
              <label className="checkout-v2-label" htmlFor="billingFullName">
                {t('checkout.full_name')} <span className="checkout-v2-req">*</span>
              </label>
              <input
                type="text"
                id="billingFullName"
                name="name"
                autoComplete="name"
                required
                value={shippingInfo.fullName || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setShippingInfo({ fullName: val });
                  clearFieldError('fullName');
                  if (val.trim()) triggerInitiateCheckoutOnce();
                }}
                onBlur={(e) => liveFieldError('fullName', validateNameValue(e.target.value))}
                placeholder={t('checkout.full_name_placeholder')}
                className={`checkout-v2-input ${fieldErrors.fullName ? 'is-error' : ''}`}
              />
              {fieldErrors.fullName && <p className="checkout-v2-field-error">{fieldErrors.fullName}</p>}
            </div>

            <div className="checkout-v2-field">
              <label className="checkout-v2-label" htmlFor="billingPhone">
                {t('checkout.mobile_phone')} <span className="checkout-v2-req">*</span>
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={14}
                id="billingPhone"
                name="tel"
                autoComplete="tel-national"
                required
                value={shippingInfo.phone || ''}
                onChange={(e) => handleBillingPhoneChange(e.target.value)}
                onBlur={(e) => {
                  if (hasSubmitted || e.target.value.trim()) {
                    setPhoneError(validatePhoneValue(shippingInfo.phone));
                  }
                }}
                placeholder="01XXXXXXXXX"
                className={`checkout-v2-input font-mono ${phoneError ? 'is-error' : ''}`}
              />
              {phoneError && <p className="checkout-v2-field-error">{phoneError}</p>}
            </div>

            <div className="checkout-v2-field">
              <label className="checkout-v2-label" htmlFor="billingAddress">
                {t('checkout.street_address')} <span className="checkout-v2-req">*</span>
              </label>
              <textarea
                id="billingAddress"
                name="street-address"
                autoComplete="street-address"
                required
                rows={2}
                value={shippingInfo.address || ''}
                onChange={(e) => {
                  const val = e.target.value;
                  setShippingInfo({ address: val });
                  if (val.trim()) triggerInitiateCheckoutOnce();
                  if (isMobile || hasSubmitted) liveFieldError('address', val.trim() ? validateAddressValue(val) : (hasSubmitted ? validateAddressValue('') : ''));
                  else clearFieldError('address');
                }}
                onBlur={(e) => liveFieldError('address', validateAddressValue(e.target.value))}
                placeholder={t('checkout.street_placeholder')}
                className={`checkout-v2-textarea ${fieldErrors.address ? 'is-error' : ''}`}
              />
              {fieldErrors.address && <p className="checkout-v2-field-error">{fieldErrors.address}</p>}
            </div>

            <div className="checkout-v2-field">
              <label className="checkout-v2-label" htmlFor="billingDistrict">
                {t('checkout.district')} <span className="checkout-v2-req">*</span>
              </label>
              <LocationSelect
                id="billingDistrict"
                value={shippingInfo.district || ''}
                options={DISTRICT_NAMES}
                onSelect={(name) => {
                  const patch = { district: name };
                  if (name !== shippingInfo.district) patch.thana = '';
                  setShippingInfo(patch);
                  if (name) triggerInitiateCheckoutOnce();
                  clearFieldError('district', 'thana');
                  if (!name) liveFieldError('district', isBn ? 'অনুগ্রহ করে তালিকা থেকে আপনার জেলা নির্বাচন করুন' : 'Please select your district from the list');
                }}
                onOpenChange={setIsDistrictOpen}
                placeholder={t('checkout.district_placeholder')}
                error={fieldErrors.district}
                emptyText={noMatchText}
                dark
              />
            </div>

            {isBillingDhaka && (
              <div className="checkout-v2-field">
                <label className="checkout-v2-label" htmlFor="billingThana">
                  {t('checkout.thana')} <span className="checkout-v2-req">*</span>
                </label>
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
                  dark
                />
              </div>
            )}

            {(isDhakaSuburb || isNearbyDistrict) && !totals.isFreeDelivery && (
              <div className="checkout-v2-next">
                {isDhakaSuburb
                  ? (isBn ? `ঢাকার উপশহরে ডেলিভারি · ${formatPrice(totals.deliveryFee)}` : `Dhaka suburb delivery · ${formatPrice(totals.deliveryFee)}`)
                  : (isBn
                    ? `${activeDistrict === 'gazipur' ? 'গাজীপুর' : 'নারায়ণগঞ্জ'} জেলায় ডেলিভারি · ${formatPrice(totals.deliveryFee)}`
                    : `${activeDistrict === 'gazipur' ? 'Gazipur' : 'Narayanganj'} delivery · ${formatPrice(totals.deliveryFee)}`)}
              </div>
            )}

            {!getCustomerToken() && memberBonusPreview > 0 && (
              <div className="checkout-v2-offer">
                <label className="checkout-v2-offer-toggle">
                  <input
                    type="checkbox"
                    checked={joinMember}
                    onChange={(e) => setJoinMember(e.target.checked)}
                    className="checkout-v2-offer-checkbox"
                  />
                  <span className="checkout-v2-offer-text">
                    {isBn ? (
                      <>সদস্য হয়ে <strong>৫% ছাড়</strong> নিন</>
                    ) : (
                      <>Join & get <strong>5% off</strong></>
                    )}
                  </span>
                  <span className="checkout-v2-chip">
                    {isBn ? `${formatPrice(memberBonusPreview)} সাশ্রয়` : `Save ${formatPrice(memberBonusPreview)}`}
                  </span>
                </label>

                {joinMember && (
                  <div className="mt-3">
                    <label className="checkout-v2-label" htmlFor="billingEmail">
                      {t('checkout.email_address')}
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
                        emailTimerRef.current = setTimeout(() => {
                          setEmailError(validateEmail(value));
                          checkBlockedEmail(value);
                        }, 1000);
                      }}
                      onBlur={(e) => {
                        clearTimeout(emailTimerRef.current);
                        setEmailError(validateEmail(e.target.value));
                        checkBlockedEmail(e.target.value);
                      }}
                      placeholder={t('checkout.email_placeholder')}
                      className={`checkout-v2-input ${emailError ? 'is-error' : ''}`}
                    />
                    {emailError && <p className="checkout-v2-field-error">{emailError}</p>}
                    <p className="mt-1.5 text-xs text-[#d9cfd2] leading-relaxed">
                      {isBn
                        ? 'অর্ডার করার পর ইমেইলে পাঠানো OTP দিয়ে সদস্যপদ নিশ্চিত করলে এই অর্ডারে ছাড় পাবেন। অর্ডার পেন্ডিং থাকতেই যাচাই সম্পন্ন করুন।'
                        : 'Verify your membership via the email OTP sent after ordering while the order is still pending to receive this 5% discount.'}
                    </p>
                  </div>
                )}
              </div>
            )}

            <div className="checkout-v2-coupon-box">
              {!appliedCoupon && !isCouponOpen ? (
                <button type="button" onClick={() => setIsCouponOpen(true)} className="checkout-v2-coupon-trigger">
                  <span>🏷️</span>
                  <span>{isBn ? 'কুপন কোড আছে?' : 'Have a coupon?'}</span>
                </button>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-[#d9cfd2]">
                    <span className="flex items-center gap-1.5">
                      <span>🏷️</span>
                      <span>{t('checkout.coupon_label', 'কুপন কোড / Promo Code')}</span>
                    </span>
                    {appliedCoupon && (
                      <span className="text-[11px] font-bold text-[#4ade80] bg-[#0e2418] border border-[#1f5c3c] px-2 py-0.5 rounded-full">
                        ✓ {appliedCoupon.discountType === 'free_shipping'
                          ? (isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery')
                          : (appliedCoupon.discountType === 'percentage'
                            ? `${appliedCoupon.discountValue}% OFF`
                            : `৳${appliedCoupon.discountValue} OFF`)}
                      </span>
                    )}
                  </div>

                  {appliedCoupon ? (
                    <div className="checkout-v2-coupon-applied">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#4ade80] tracking-wider">{appliedCoupon.code}</span>
                        <span className="text-xs text-[#d9cfd2]">
                          {appliedCoupon.discountType === 'free_shipping'
                            ? `(${isBn ? 'ফ্রি ডেলিভারি' : 'Free Delivery'})`
                            : `(-${formatPrice(totals.discountAmount)})`}
                        </span>
                      </div>
                      <button type="button" onClick={removeCoupon} className="checkout-v2-coupon-remove">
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
                          className="checkout-v2-input font-mono uppercase tracking-wider flex-1"
                        />
                        <button
                          type="button"
                          disabled={isApplyingCoupon || !couponCodeInput.trim()}
                          onClick={() => applyCoupon()}
                          className="checkout-v2-coupon-apply"
                        >
                          {isApplyingCoupon ? (
                            <span className="inline-block w-4 h-4 border-2 border-[#e6c27a]/30 border-t-[#e6c27a] rounded-full animate-spin" />
                          ) : (
                            <span>{t('checkout.apply_coupon', 'প্রয়োগ করুন')}</span>
                          )}
                        </button>
                      </div>
                      {couponError && <p className="checkout-v2-field-error">{couponError}</p>}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 pt-2 border-t border-[#3a2a2e]">
              <div className="checkout-v2-row">
                <span>{t('checkout.subtotal')}</span>
                <b>{formatPrice(totals.subtotal)}</b>
              </div>

              {totals.groupDiscount > 0 && (
                <div className="checkout-v2-row checkout-v2-row-saving">
                  <span>{isBn ? 'গ্রুপ অফার ডিসকাউন্ট' : 'Group Offer Discount'}</span>
                  <b>−{formatPrice(totals.groupDiscount)}</b>
                </div>
              )}

              {totals.siteWideDiscount > 0 && (
                <div className="checkout-v2-row checkout-v2-row-saving">
                  <span>{totals.siteWideOfferName || (isBn ? 'অফার ডিসকাউন্ট' : 'Offer Discount')}</span>
                  <b>−{formatPrice(totals.siteWideDiscount)}</b>
                </div>
              )}

              {totals.couponDiscount > 0 && (
                <div className="checkout-v2-row checkout-v2-row-saving">
                  <span>{t('checkout.coupon_discount', 'কুপন ডিসকাউন্ট')} {appliedCoupon?.code ? `(${appliedCoupon.code})` : ''}</span>
                  <b>−{formatPrice(totals.couponDiscount)}</b>
                </div>
              )}

              <div className="checkout-v2-row">
                <span>{activeDistrict ? t('checkout.delivery_charge', { area: activeDistrict.toUpperCase() }) : (isBn ? 'ডেলিভারি চার্জ' : 'Delivery Charge')}</span>
                {totals.isFreeDelivery ? (
                  <b style={{ color: 'var(--success)' }}>{isBn ? 'ফ্রি' : 'FREE'}</b>
                ) : !activeDistrict ? (
                  <span className="text-xs text-[#bdb2b5]">{isBn ? 'জেলা নির্বাচনের পর যোগ হবে' : 'Added after selecting district'}</span>
                ) : (
                  <b>{formatPrice(totals.deliveryFee)}</b>
                )}
              </div>

              <div className="checkout-v2-row checkout-v2-total" aria-live="polite">
                <span>{t('checkout.grand_total')}</span>
                <b>{formatPrice(payableTotal)}</b>
              </div>
            </div>

            <div className="hidden md:block">
              {isSpamUser ? (
                <a
                  href={getSiteWhatsappUrl(buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals }))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="checkout-v2-wa-btn"
                >
                  <span>{isBn ? 'WhatsApp-এ অর্ডার করুন' : 'Order via WhatsApp'}</span>
                </a>
              ) : (
                <button type="submit" disabled={isProcessing} className="checkout-v2-submit">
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
                      <span>{isBn ? `অর্ডার করুন · ${formatPrice(payableTotal)}` : `Confirm COD · ${formatPrice(payableTotal)}`}</span>
                      <svg viewBox="0 0 24 24">
                        <path d="M4 12h16m-7-7 7 7-7 7" />
                      </svg>
                    </>
                  )}
                </button>
              )}
            </div>

            <p className="checkout-v2-note">
              {isBn ? 'পণ্য হাতে পেয়ে দাম পরিশোধ করুন।' : 'Pay cash when you receive your package.'}
            </p>
          </section>
        </form>
      </div>

      {createPortal(
        <div className="checkout-v2-sticky-bar">
          <button
            type="button"
            onClick={handleStickyWhatsApp}
            aria-label="WhatsApp"
            className="w-[35%] bg-[#25D366] hover:bg-[#1fb858] text-[#110d0f] font-bold py-2.5 px-2 rounded-xl transition cursor-pointer flex items-center justify-center shrink-0"
          >
            <svg className="w-6 h-6 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
          </button>
          <button
            type="submit"
            form="checkoutForm"
            disabled={isProcessing}
            className="flex-1 bg-[#e11d48] hover:bg-[#be123c] disabled:opacity-60 text-white font-bold text-sm py-3 px-4 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>{isProcessing ? t('checkout.placing_order') : (isBn ? 'অর্ডার করুন →' : 'Order Now →')}</span>
          </button>
        </div>,
        document.body
      )}
    </div>
  );
};

export default CheckoutViewTwo;
