import React, { useEffect, useMemo, useRef, useState } from 'react';
import './threeInOne.css';
import { STORE_WHATSAPP_NUMBER } from '@/lib/siteConfig';
import { bn, tk, cleanPhone, phoneOk, phoneWrongSoFar } from '@/lib/offerCheckout';
import { SITE_CONFIG, trackSitePage, trackProductEvents, pixelTrack } from '../special-offer/storeCompat.js';
import { OrderConfirmModal, placeOrder, trackAddToCart, trackClickedPurchase, trackInitiateCheckout, minDelay, useCheckoutLead, validateCustomerField, validateCustomerForm } from '@/lib/checkout-core';

const OFFER = {
  did: '8c5e84fa18642aa8',
  slug: 'surokkha-7-in-1-pack',
  name: 'Surokkha 7 in 1 Protection Pack (14 Pcs)',
  regularPrice: 700,
  offerPrice: 550,
  pcs: 14,
  maxQty: 5,
};

const ADDONS = [
  { key: 'white', did: '68c019a9c15c38dc', slug: 'mo-white-5-pcs', name: 'MO White', fullName: 'MO White (5 Pcs)', pcs: 5, price: 200, badge: 'MO', bg: '#eef1f6', fg: '#334155', color: '#cbd5e1' },
  { key: 'pink', did: 'b9de8b186df2b554', slug: 'mo-pink-5-pcs', name: 'MO Pink', fullName: 'MO Pink (5 Pcs)', pcs: 5, price: 200, badge: 'MO', bg: '#fde7ef', fg: '#be185d', color: '#f4a7c4' },
  { key: 'blue', did: '788b855254ac89fa', slug: 'mo-blue-5-pcs', name: 'MO Blue', fullName: 'MO Blue (5 Pcs)', pcs: 5, price: 200, badge: 'MO', bg: '#e0f2fe', fg: '#0369a1', color: '#38bdf8' },
];

const DELIVERY = {
  inside_dhaka: 70,
  outside_dhaka: 120,
};

const MAX_ADDON = 5;
const WHATSAPP = STORE_WHATSAPP_NUMBER;
const SPAM_PHONE_MSG = 'আপনার এই নম্বরটি আমাদের স্প্যাম লিস্টে আছে। দয়া করে আমাদের সাথে যোগাযোগ করুন।';
const FAKE_PHONE_MSG = 'অনুগ্রহ করে অন্য একটি বৈধ ফোন নম্বর ব্যবহার করুন।';

// Builds a WhatsApp chat link with a prefilled message
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

// Sends a Meta pixel event
const track = (ev, data) => pixelTrack(ev, data);

// Adds the template fonts to the document head once
const useCampaignFonts = () => {
  useEffect(() => {
    document.title = 'Surokkha 7 in 1 Pack — ৭ ধরনের ১৪ পিস, মাত্র ৳৫৫০ | Surokkha';
    if (document.getElementById('so-fonts-3in1')) return;
    const link = document.createElement('link');
    link.id = 'so-fonts-3in1';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,800;1,700&display=swap';
    document.head.appendChild(link);
  }, []);
};

const IconCart = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>);
const IconCheck = ({ w = 2.4 }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>);
const IconLock = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>);
const IconTruck = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>);
const IconShield = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>);
const IconCash = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/></svg>);
const IconBox = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/></svg>);
const IconGrid = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/></svg>);
const IconTag = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>);
const IconWa = () => (<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>);

const EMPTY_FORM = { name: '', phone: '', email: '', address: '', thana: '', area: 'inside_dhaka', note: '' };

// Standalone campaign page for Surokkha 7 in 1 Pack
const ThreeInOneView = () => {
  useCampaignFonts();
  const [qty, setQty] = useState(1);
  const [addonQty, setAddonQty] = useState({ white: 0, pink: 0, blue: 0 });
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const [blockedPhone, setBlockedPhone] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [honeypot, setHoneypot] = useState('');
  const [success, setSuccess] = useState(null);
  const [showSticky, setShowSticky] = useState(false);
  const heroRef = useRef(null);
  const orderRef = useRef(null);
  const fieldRefs = useRef({});
  const touchedRef = useRef({});

  const phoneBlocked = blockedPhone && blockedPhone.phone === cleanPhone(form.phone) ? blockedPhone : null;

  const addonTotal = ADDONS.reduce((s, a) => s + addonQty[a.key] * a.price, 0);
  const addonPcs = ADDONS.reduce((s, a) => s + addonQty[a.key] * a.pcs, 0);
  const sub = qty * OFFER.offerPrice + addonTotal;
  const del = DELIVERY[form.area] || 70;
  const save = qty * (OFFER.regularPrice - OFFER.offerPrice);
  const total = sub + del;

  const submittingRef = useCheckoutLead(() => ({
    fullName: form.name.trim(),
    phone: cleanPhone(form.phone),
    email: form.email.trim(),
    address: form.address.trim(),
    district: form.area === 'inside_dhaka' ? 'Dhaka' : 'Outside Dhaka',
    thana: form.thana.trim(),
    cartTotal: total,
    items: [
      { slug: OFFER.slug, name: OFFER.name, quantity: qty, unitPrice: OFFER.offerPrice },
      ...ADDONS.filter((a) => addonQty[a.key] > 0).map((a) => ({ slug: a.slug, name: a.fullName, quantity: addonQty[a.key], unitPrice: a.price })),
    ],
  }), [form.name, form.phone, form.email, form.address, form.thana, form.area, qty, addonQty]);

  // Lists the current order lines for the pixel and product funnel events
  const trackLines = () => buildItems().map((i) => ({ id: i.productDid, name: i.name, price: i.unitPrice, qty: i.quantity }));

  // Runs a cart change behind a short forced loading so repeated rapid clicks are ignored
  const guarded = async (change) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    await minDelay(null);
    change();
    busyRef.current = false;
    setBusy(false);
  };

  const waOrderLink = useMemo(() => waLink(`আমি Surokkha 7 in 1 Pack (১৪ পিস, ৳${OFFER.offerPrice}) অর্ডার করতে চাই।`), []);

  useEffect(() => {
    trackSitePage('3-in-1');
    track('ViewContent', { content_ids: [OFFER.did], content_type: 'product', content_name: OFFER.name, value: OFFER.offerPrice, currency: 'BDT' });
  }, []);

  useEffect(() => {
    let pastHero = false;
    let atOrder = false;
    const upd = () => setShowSticky(pastHero && !atOrder);
    const o1 = new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; upd(); });
    const o2 = new IntersectionObserver(([e]) => { atOrder = e.isIntersecting; upd(); }, { threshold: 0.15 });
    if (heroRef.current) o1.observe(heroRef.current);
    if (orderRef.current) o2.observe(orderRef.current);
    return () => { o1.disconnect(); o2.disconnect(); };
  }, []);

  // Changes one add-on count within limits and tracks additions
  const changeAddon = (a, delta) => guarded(() => {
    setAddonQty((prev) => ({ ...prev, [a.key]: Math.max(0, Math.min(MAX_ADDON, prev[a.key] + delta)) }));
    if (delta > 0) trackAddToCart({ id: a.did, slug: a.slug, name: a.fullName, price: a.price, qty: 1 });
  });

  // Changes the main pack count within its limits
  const changeQty = (delta) => guarded(() => {
    setQty((q) => Math.max(1, Math.min(OFFER.maxQty, q + delta)));
    if (delta > 0) trackAddToCart({ id: OFFER.did, slug: OFFER.slug, name: OFFER.name, price: OFFER.offerPrice, qty: 1 });
  });

  // Checks whether a phone number is on the spam or fake list
  const checkPhoneListed = async (raw) => {
    const phone = cleanPhone(raw);
    if (!phoneOk(phone)) return;
    try {
      const base = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
      const res = await fetch(`${base}/orders/check-phone?phone=${encodeURIComponent(phone.slice(-10))}`);
      if (!res.ok) return;
      const json = await res.json();
      if (json.isFake) setBlockedPhone({ phone, message: json.isSpam ? SPAM_PHONE_MSG : FAKE_PHONE_MSG });
    } catch (_) { return; }
  };

  // Updates one form field value and live validation
  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (k === 'phone') checkPhoneListed(v);
    const bad = k === 'name'
      ? v.trim().length < 2
      : k === 'phone'
        ? (touchedRef.current.phone ? !phoneOk(cleanPhone(v)) : phoneWrongSoFar(v))
        : k === 'email'
          ? (touchedRef.current.email ? !!validateCustomerField('email', v, { lang: 'bn' }) : false)
          : k === 'address'
            ? v.trim().length < 5
            : k === 'thana'
              ? v.trim().length < 2
              : false;
    if (bad !== !!errors[k]) setErrors((prev) => ({ ...prev, [k]: bad }));
  };

  // Marks field as touched on blur and verifies value
  const onFieldBlur = (k) => {
    touchedRef.current[k] = true;
    const bad = k === 'name'
      ? form.name.trim().length < 2
      : k === 'phone'
        ? !phoneOk(cleanPhone(form.phone))
        : k === 'email'
          ? !!validateCustomerField('email', form.email, { lang: 'bn' })
          : k === 'address'
            ? form.address.trim().length < 5
            : k === 'thana'
              ? form.thana.trim().length < 2
              : false;
    if (bad !== !!errors[k]) setErrors((prev) => ({ ...prev, [k]: bad }));
  };

  // Tracks initial button click for main item
  const onOrderClick = () => trackAddToCart({ id: OFFER.did, slug: OFFER.slug, name: OFFER.name, price: OFFER.offerPrice, qty: 1 });

  // Fires checkout analytics on first interaction with form
  const onFormFocus = () => trackInitiateCheckout(trackLines(), total);

  // Validates required form fields before submit
  const validate = () => {
    const areaName = form.area === 'inside_dhaka' ? 'Dhaka' : 'Outside Dhaka';
    const v = {
      name: form.name.trim(),
      phone: cleanPhone(form.phone),
      email: form.email.trim(),
      address: form.address.trim(),
    };
    const coreErrors = validateCustomerForm(
      {
        name: form.name,
        phone: form.phone,
        email: form.email,
        address: form.address,
        district: areaName,
        thana: form.thana,
      },
      { lang: 'bn' },
    );
    const bad = {
      name: !!coreErrors.name,
      phone: !!coreErrors.phone || !!phoneBlocked,
      email: !!coreErrors.email,
      thana: !!coreErrors.thana,
      address: !!coreErrors.address,
    };
    ['name', 'phone', 'email', 'thana', 'address'].forEach((k) => { touchedRef.current[k] = true; });
    setErrors(bad);
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) {
      fieldRefs.current[first]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      fieldRefs.current[first]?.focus();
      return null;
    }
    return v;
  };

  // Builds order items array for backend API
  const buildItems = () => [
    { productDid: OFFER.did, itemType: 'product', name: OFFER.name, quantity: qty, unitPrice: OFFER.offerPrice, size: '7 in 1 Pack (14 Pcs)' },
    ...ADDONS.filter((a) => addonQty[a.key] > 0).map((a) => ({
      productDid: a.did, itemType: 'product', name: a.fullName, quantity: addonQty[a.key], unitPrice: a.price, size: '5 Pcs Pack',
    })),
  ];

  // Creates fallback WhatsApp message
  const fallbackLink = (v) => waLink(
    `অর্ডার: Surokkha 7 in 1 Pack × ${qty}${ADDONS.filter((a) => addonQty[a.key] > 0).map((a) => `\n+ ${a.fullName} × ${addonQty[a.key]}`).join('')}\nনাম: ${v.name}\nফোন: ${v.phone}\nঠিকানা: ${v.address}\nএলাকা: ${form.area === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে'}\nমোট: ৳${total}`,
  );

  // Validates form, fires ClickedPurchase, and opens confirmation modal
  const onSubmit = (e) => {
    e.preventDefault();
    if (sending) return;
    setFailed('');
    const v = validate();
    if (!v) return;
    const areaName = form.area === 'inside_dhaka' ? 'Dhaka' : 'Outside Dhaka';
    trackClickedPurchase(trackLines(), total, {
      name: v.name,
      phone: v.phone,
      email: v.email,
      address: v.address,
      district: areaName,
      thana: form.thana.trim(),
    });
    setConfirmOpen(true);
  };

  // Submits order to backend API after modal confirmation
  const confirmPlaceOrder = async () => {
    if (sending) return;
    const areaName = form.area === 'inside_dhaka' ? 'Dhaka' : 'Outside Dhaka';
    const v = {
      name: form.name.trim(),
      phone: cleanPhone(form.phone),
      email: form.email.trim(),
      address: form.address.trim(),
    };
    setSending(true);
    submittingRef.current = true;
    try {
      const res = await placeOrder({
        customer: { name: v.name, phone: v.phone, email: v.email, address: v.address, district: areaName, thana: form.thana.trim() },
        items: buildItems(),
        trackLines: trackLines(),
        subtotal: sub,
        shippingFee: del,
        total,
        notes: [form.note.trim(), `Landing 3-in-1 / 7-in-1 (${form.area === 'inside_dhaka' ? 'Inside Dhaka' : 'Outside Dhaka'})`].filter(Boolean).join(' | '),
        asLead: true,
        honeypot,
      });
      if (!res.ok && res.reason === 'contact_required') {
        setConfirmOpen(false);
        setBlockedPhone({ phone: v.phone, message: SPAM_PHONE_MSG });
        fieldRefs.current.phone?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      if (!res.ok) throw new Error(res.message);
      const orderNumber = res.orderNumber;
      setConfirmOpen(false);
      setSuccess({ phone: v.phone, orderNumber });
      setForm(EMPTY_FORM);
      touchedRef.current = {};
      setQty(1);
      setAddonQty({ white: 0, pink: 0, blue: 0 });
    } catch (err) {
      setConfirmOpen(false);
      setFailed(fallbackLink(v));
    } finally {
      setSending(false);
      submittingRef.current = false;
    }
  };

  const reg = (k) => (el) => { fieldRefs.current[k] = el; };

  return (
    <>
      <div className="topbar">স্পেশাল কম্বো অফার: Surokkha 7 in 1 Pack (১৪ পিস) মাত্র <b>৳৫৫০</b> · ৳১৫০ সেভ!</div>

      <header className="hero" ref={heroRef}>
        <div className="container">
          <div className="hero-logo">Surokkha<span>.</span></div>
          <div className="hero-grid">
            <div>
              <span className="eyebrow"><b>7-IN-1 TRIAL</b> ৪টি আন্তর্জাতিক ব্র্যান্ড এক বক্সে</span>
              <div className="brandline">Multi-Brand Protection Pack</div>
              <h1 className="hero-title">Surokkha <em>7 in 1</em></h1>
              <p className="hero-sub">এক বক্সে <strong>৭ ধরনের ১৪ পিস প্রিমিয়াম প্রোটেকশন প্যাক</strong>, প্রতিটা ভ্যারিয়েন্ট ২ পিস করে। আলাদা বক্স না কিনে সবগুলো ট্রাই করে বেছে নিন আপনার সেরা পছন্দ।</p>

              <div className="mix">
                <span className="chip"><i style={{ background: '#f4a7c4' }} />MO Pink <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#eab308' }} />Gold Edition <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#dc2626' }} />Red Edition <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#38bdf8' }} />MO Blue <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#1e293b' }} />Black Edition <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#f1f5f9' }} />MO White <small>× ২</small></span>
                <span className="chip"><i style={{ background: '#1d4ed8' }} />Classic Blue <small>× ২</small></span>
                <span className="total">১৪ <small>পিস</small></span>
              </div>

              <div className="price-row">
                <div className="price-now"><sup>৳</sup>৫৫০</div>
                <div className="price-tags"><span className="price-old">৳৭০০</span></div>
                <div className="price-tags">
                  <span className="ptag ptag-save">৳১৫০ সেভ</span>
                  <span className="ptag ptag-cod"><IconCheck />ক্যাশ অন ডেলিভারি</span>
                </div>
              </div>

              <div className="ctas">
                <a href="#order" onClick={onOrderClick} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
                <a href="#inside" className="btn btn-ghost">৭টি ভ্যারিয়েন্ট দেখুন</a>
              </div>

              <div className="trust">
                <span><IconLock />নিরাপদ প্যাকেজিং</span>
                <span><IconTruck />সারা দেশে হোম ডেলিভারি</span>
                <span><IconShield />১০০% অরিজিনাল</span>
              </div>
            </div>

            <div className="visual" aria-hidden="true">
              <div className="glow" />
              <div className="hero-frame skh-i-photo" />
              <div className="seal"><div><b>৭ in ১</b>১৪ পিস</div></div>
              <div className="ftag">
                <div className="ic"><IconBox /></div>
                <div><b>প্রিমিয়াম প্যাকেজিং</b><small>ডেলিভারিতে কোনো ড্যামেজ হবে না</small></div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        <section className="sec" id="inside">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">বক্সে যা আছে</span>
              <h2 className="sec-title">৭ ধরনের ভ্যারিয়েন্ট, প্রতিটা ২ পিস</h2>
              <p className="sec-sub">আলাদা আলাদা বড় প্যাক কেনার ঝুঁকি নেই। MO ও সিলেক্টেড ইম্পোর্টেড এডিশনের সেরা ৭টি ভ্যারিয়েন্ট এক বক্সে ট্রাই করে দেখুন।</p>
            </div>
            <div className="inside-grid">
              <div className="photo-wrap">
                <div className="photo skh-i-photo" role="img" aria-label="Surokkha 7 in 1 Pack-এর ১৪টি প্যাক">
                  <div className="photo-badge">Surokkha 7-in-1 Combo<small>১৪ পিস · ৭ ভ্যারিয়েন্ট · ৪ কালেকশন</small></div>
                </div>
              </div>
              <div className="variants">
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#fde7ef', color: '#be185d' }}>MO</div>
                  <div><div className="v-name"><i style={{ background: '#f4a7c4' }} />MO Multi-Texture Pink</div><p className="v-desc">বিশেষ মাল্টি-টেক্সচার ফিনিশিং, আরামদায়ক দৈনন্দিন ব্যবহারের জন্য।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#fef3c7', color: '#b45309' }}>GOLD</div>
                  <div><div className="v-name"><i style={{ background: '#eab308' }} />Imported Gold Series</div><p className="v-desc">প্রিমিয়াম গোল্ড এডিশন, স্মুথ ও আরামদায়ক ডিজাইন।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#fee2e2', color: '#b91c1c' }}>RED</div>
                  <div><div className="v-name"><i style={{ background: '#dc2626' }} />Imported Red Edition</div><p className="v-desc">প্রিমিয়াম ইম্পোর্টেড এডিশন ও নির্ভরযোগ্য মান।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#e0f2fe', color: '#0369a1' }}>MO</div>
                  <div><div className="v-name"><i style={{ background: '#38bdf8' }} />MO Blue</div><p className="v-desc">হালকা ডিজাইন, ন্যাচারাল কমফোর্টের জন্য।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#1e293b', color: '#f8fafc' }}>BLK</div>
                  <div><div className="v-name"><i style={{ background: '#1e293b' }} />Imported Black Edition</div><p className="v-desc">ক্লাসিক এডিশন ও প্রিমিয়াম ম্যাট ফিনিশিং।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#eef1f6', color: '#334155' }}>MO</div>
                  <div><div className="v-name"><i style={{ background: '#cbd5e1' }} />MO White</div><p className="v-desc">ক্লাসিক হোয়াইট এডিশন, ব্যালেন্সড ও নির্ভরযোগ্য কমফোর্টের জন্য।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="variant">
                  <div className="v-swatch" style={{ background: '#dbeafe', color: '#1d4ed8' }}>CLS</div>
                  <div><div className="v-name"><i style={{ background: '#1d4ed8' }} />Imported Classic Blue</div><p className="v-desc">আন্তর্জাতিক মানের পরীক্ষিত ও বিশ্বস্ত পার্সোনাল কেয়ার প্যাক।</p></div>
                  <span className="v-qty">× ২ পিস</span>
                </div>
                <div className="inside-total"><span>মোট এক বক্সে (৭ × ২ পিস)</span><b>১৪ পিস</b></div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec why">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">কেন 7 in 1 Pack</span>
              <h2 className="sec-title">সেরা এডিশনগুলো চেনার সবচেয়ে সহজ উপায়</h2>
            </div>
            <div className="why-grid">
              <div className="why-card">
                <div className="why-ic"><IconGrid /></div>
                <h3>এক বক্সে ৭ ভ্যারিয়েন্ট</h3>
                <p>আলাদা আলাদা প্যাক কিনতে হবে না। MO ও সিলেক্টেড ইম্পোর্টেড ৭টি ভ্যারিয়েন্ট একসাথে।</p>
              </div>
              <div className="why-card">
                <div className="why-ic"><IconTag /></div>
                <h3>৳১৫০ সরাসরি সেভ</h3>
                <p>নিয়মিত দাম ৳৭০০, স্পেশাল অফারে পাচ্ছেন মাত্র ৳৫৫০ টাকায়।</p>
              </div>
              <div className="why-card">
                <div className="why-ic"><IconShield /></div>
                <h3>১০০% অরিজিনাল স্টক</h3>
                <p>আন্তর্জাতিক মানসম্পন্ন ও সরাসরি অনুমোদিত সোর্স থেকে সংগৃহীত আসল প্রোডাক্ট।</p>
              </div>
              <div className="why-card">
                <div className="why-ic"><IconCash /></div>
                <h3>হাতে পেয়ে টাকা দিন</h3>
                <p>অগ্রিম কিছু দিতে হবে না। পার্সেল হাতে পেয়ে ক্যাশ অন ডেলিভারিতে পেমেন্ট।</p>
              </div>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">কীভাবে পাবেন</span>
              <h2 className="sec-title">অর্ডার থেকে ডেলিভারি, পুরোটাই নিরাপদ</h2>
            </div>
            <div className="steps">
              <div className="step"><div className="step-n">১</div><h3>অর্ডার করুন</h3><p>নিচের ফর্মে নাম, নম্বর আর ঠিকানা দিন। এক মিনিটও লাগবে না।</p></div>
              <div className="step"><div className="step-n">২</div><h3>কলে কনফার্ম</h3><p>আমাদের টিম আপনার নম্বরে কল করে অর্ডারটা কনফার্ম করবে।</p></div>
              <div className="step"><div className="step-n">৩</div><h3>প্রিমিয়াম প্যাকেজিংয়ে ডেলিভারি</h3><p>মজবুত সিল্ড প্যাকেটে আপনার ঠিকানায় পৌঁছাবে। হাতে পেয়ে টাকা দিন।</p></div>
            </div>
            <div className="privacy">
              <div className="ic"><IconLock /></div>
              <p><b>বেস্ট প্যাকেজিং গ্যারান্টি:</b> প্রতিটি অর্ডার মজবুত ও নিরাপদ প্যাকেজিংয়ে পাঠানো হয় যাতে ডেলিভারিতে কোনো ক্ষতি না হয়।</p>
            </div>
          </div>
        </section>

        <section className="sec order" id="order" ref={orderRef}>
          <div className="container">
            <div className="sec-head">
              <span className="kicker">অর্ডার করুন</span>
              <h2 className="sec-title">অফার থাকতেই আপনার Surokkha 7 in 1 নিন</h2>
              <p className="sec-sub">কোনো অগ্রিম পেমেন্ট নেই। অর্ডারের পর আমরা কল করে কনফার্ম করব।</p>
            </div>

            <div className="order-card">
              <aside className="summary">
                <div className="sum-prod">
                  <div className="sum-thumb skh-i-thumb" />
                  <div><h3>Surokkha 7 in 1 Pack</h3><p>১৪ পিস · ৭ ভ্যারিয়েন্ট (MO ও ইম্পোর্টেড এডিশন)</p></div>
                </div>
                <div className="qty">
                  <label htmlFor="qtyOut">পরিমাণ (বক্স)</label>
                  <div className="qty-ctl">
                    <button type="button" aria-label="কমান" disabled={busy} onClick={() => changeQty(-1)}>−</button>
                    <output id="qtyOut">{bn(qty)}</output>
                    <button type="button" aria-label="বাড়ান" disabled={busy} onClick={() => changeQty(1)}>+</button>
                  </div>
                </div>
                <div className="addons">
                  <div className="addons-head">সাথে আরও নিন <small>প্রতি ৫ পিস ৳২০০</small></div>
                  <div className="addon-list">
                    {ADDONS.map((a) => {
                      const n = addonQty[a.key];
                      return (
                        <div key={a.key} className={`addon${n > 0 ? ' on' : ''}`}>
                          <div className="addon-badge" style={{ background: a.bg, color: a.fg }}>{a.badge}</div>
                          <div><div className="addon-name"><i style={{ background: a.color }} />{a.name}</div><div className="addon-meta">+{bn(a.pcs)} পিস · {tk(a.price)}</div></div>
                          <div>
                            {n === 0
                              ? <button type="button" className="addon-add" disabled={busy} onClick={() => changeAddon(a, 1)}>+ যোগ করুন</button>
                              : (
                                <div className="qty-ctl">
                                  <button type="button" aria-label="কমান" disabled={busy} onClick={() => changeAddon(a, -1)}>−</button>
                                  <output>{bn(n)}</output>
                                  <button type="button" aria-label="বাড়ান" disabled={busy} onClick={() => changeAddon(a, 1)}>+</button>
                                </div>
                              )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="lines">
                  <div className="line"><span>দাম ({bn(qty)} × ৳৫৫০)</span><span><s>{tk(qty * OFFER.regularPrice)}</s><b>{tk(qty * OFFER.offerPrice)}</b></span></div>
                  {ADDONS.filter((a) => addonQty[a.key] > 0).map((a) => (
                    <div key={a.key} className="line line-add"><span>{a.name} {bn(addonQty[a.key] * a.pcs)} পিস</span><b>{tk(addonQty[a.key] * a.price)}</b></div>
                  ))}
                  <div className="line"><span>মোট পিস</span><b>{bn(qty * OFFER.pcs + addonPcs)} পিস</b></div>
                  <div className="line"><span>ডেলিভারি চার্জ ({form.area === 'inside_dhaka' ? 'ঢাকার ভেতরে' : 'ঢাকার বাইরে'})</span><b>{tk(del)}</b></div>
                  <div className="line line-save"><span>আপনার ডিসকাউন্ট সেভ</span><b>{tk(save)}</b></div>
                </div>
                <div className="grand"><span>সর্বমোট</span><b>{tk(total)}</b></div>
                <div className="sum-note">
                  <span><IconCash />পণ্য হাতে পেয়ে টাকা পরিশোধ করুন</span>
                  <span><IconLock />নিরাপদ সিল্ড প্যাকেজিংয়ে ডেলিভারি</span>
                </div>
              </aside>

              <form className="form" noValidate onSubmit={onSubmit} onFocus={onFormFocus}>
                <h3>ডেলিভারির তথ্য দিন</h3>
                <p className="form-sub">সঠিক নম্বর দিন, এই নম্বরেই কল করে অর্ডার কনফার্ম করা হবে।</p>
                <div className="fields">
                  <div className={`field${errors.name ? ' err' : ''}`}>
                    <label htmlFor="fName">আপনার নাম <em>*</em></label>
                    <input id="fName" ref={reg('name')} onBlur={() => onFieldBlur('name')} autoComplete="name" placeholder="যেমন: রাকিব হাসান" value={form.name} onChange={(e) => setField('name', e.target.value)} />
                    <div className="msg">আপনার নাম লিখুন</div>
                  </div>
                  <div className={`field${errors.phone || phoneBlocked ? ' err' : ''}`}>
                    <label htmlFor="fPhone">মোবাইল নম্বর <em>*</em></label>
                    <input id="fPhone" ref={reg('phone')} onBlur={() => onFieldBlur('phone')} type="tel" inputMode="numeric" autoComplete="tel" placeholder="01XXXXXXXXX" maxLength={14} value={form.phone} onChange={(e) => setField('phone', e.target.value)} />
                    <div className="msg">{phoneBlocked ? phoneBlocked.message : 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01 দিয়ে শুরু)'}</div>
                  </div>
                  <div className={`field${errors.email ? ' err' : ''}`}>
                    <label htmlFor="fEmail">ইমেইল <em>*</em></label>
                    <input id="fEmail" ref={reg('email')} onBlur={() => onFieldBlur('email')} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setField('email', e.target.value)} />
                    <div className="msg">সঠিক ইমেইল ঠিকানা দিন</div>
                  </div>
                  <div className={`field${errors.thana ? ' err' : ''}`}>
                    <label htmlFor="fThana">থানা / উপজেলা <em>*</em></label>
                    <input id="fThana" ref={reg('thana')} onBlur={() => onFieldBlur('thana')} placeholder="যেমন: মিরপুর" value={form.thana} onChange={(e) => setField('thana', e.target.value)} />
                    <div className="msg">থানা / উপজেলার নাম লিখুন</div>
                  </div>
                  <div className={`field${errors.address ? ' err' : ''}`}>
                    <label htmlFor="fAddress">সম্পূর্ণ ঠিকানা <em>*</em></label>
                    <textarea id="fAddress" ref={reg('address')} onBlur={() => onFieldBlur('address')} autoComplete="street-address" placeholder="বাসা/রোড, এলাকা, থানা, জেলা" value={form.address} onChange={(e) => setField('address', e.target.value)} />
                    <div className="msg">ডেলিভারির ঠিকানা লিখুন</div>
                  </div>
                  <div className="field">
                    <label>ডেলিভারি এলাকা <em>*</em></label>
                    <div className="area">
                      <input type="radio" name="area" id="aIn" value="inside_dhaka" checked={form.area === 'inside_dhaka'} onChange={() => setField('area', 'inside_dhaka')} />
                      <label htmlFor="aIn">ঢাকার ভেতরে <small>ডেলিভারি চার্জ ৳৭০</small></label>
                      <input type="radio" name="area" id="aOut" value="outside_dhaka" checked={form.area === 'outside_dhaka'} onChange={() => setField('area', 'outside_dhaka')} />
                      <label htmlFor="aOut">ঢাকার বাইরে <small>ডেলিভারি চার্জ ৳১২০</small></label>
                    </div>
                  </div>
                  <div className="field">
                    <label htmlFor="fNote">বিশেষ নির্দেশনা (ঐচ্ছিক)</label>
                    <input id="fNote" placeholder="যেমন: বিকেল ৫টার পর কল দেবেন" value={form.note} onChange={(e) => setField('note', e.target.value)} />
                  </div>
                  <input className="hp-field" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
                </div>

                <button type="submit" className={`btn btn-primary submit${sending ? ' loading' : ''}`} disabled={sending}>
                  <span className="spinner" />
                  <span className="btn-ico"><IconCheck w={2.2} /></span>
                  <span>অর্ডার কনফার্ম করুন · {tk(total)}</span>
                </button>
                <div className={`form-err${failed ? ' show' : ''}`}>
                  দুঃখিত, অর্ডার পাঠানো যায়নি। আবার চেষ্টা করুন, অথবা <a href={failed || waOrderLink} target="_blank" rel="noopener noreferrer">WhatsApp-এ অর্ডার দিন</a>।
                </div>
                <p className="form-foot">অর্ডার করতে সমস্যা? <a href={waOrderLink} target="_blank" rel="noopener noreferrer"><b>WhatsApp-এ মেসেজ দিন</b></a></p>
              </form>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="container">
            <div className="sec-head">
              <span className="kicker">প্রশ্ন ও উত্তর</span>
              <h2 className="sec-title">যা জানতে চান</h2>
            </div>
            <div className="faq">
              <details open>
                <summary>প্যাকেজিং কি নিরাপদ ও সুরক্ষিত হবে?</summary>
                <p>হ্যাঁ। প্রতিটি অর্ডার মজবুত ও প্রিমিয়াম সিল্ড প্যাকেটে পাঠানো হয় যাতে ডেলিভারিতে কোনো ড্যামেজ না হয়।</p>
              </details>
              <details>
                <summary>পেমেন্ট কীভাবে করব?</summary>
                <p>ক্যাশ অন ডেলিভারি। প্রোডাক্ট হাতে পেয়ে ডেলিভারিম্যানকে টাকা দেবেন, আগে কিছু দিতে হবে না।</p>
              </details>
              <details>
                <summary>ডেলিভারি চার্জ কত?</summary>
                <p>ঢাকার ভেতরে ডেলিভারি চার্জ ৳৭০ এবং ঢাকার বাইরে সারা বাংলাদেশে ডেলিভারি চার্জ ৳১২০।</p>
              </details>
              <details>
                <summary>অর্ডারের পর কী হবে?</summary>
                <p>আমাদের টিম আপনার দেওয়া নম্বরে কল করে অর্ডার কনফার্ম করবে এবং ডেলিভারির সময় জানিয়ে দেবে।</p>
              </details>
              <details>
                <summary>এই কম্বো প্যাকে কোন কোন ভ্যারিয়েন্ট থাকছে?</summary>
                <p>MO Pink (২ পিস), MO Blue (২ পিস), MO White (২ পিস) এবং ৪টি সিলেক্টেড ইম্পোর্টেড এডিশন (প্রতিটি ২ পিস) — মোট ৭ ধরনের ১৪ পিস থাকছে এক বক্সে।</p>
              </details>
            </div>
          </div>
        </section>

        <section className="sec final">
          <div className="container">
            <h2>৭ ধরনের প্রিমিয়াম প্যাক, ১৪ পিস, মাত্র <span>৳৫৫০</span></h2>
            <p>ক্যাশ অন ডেলিভারি · ১০০% অরিজিনাল · প্রিমিয়াম প্যাকেজিং</p>
            <div className="ctas">
              <a href="#order" onClick={onOrderClick} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
              <a href={waOrderLink} target="_blank" rel="noopener noreferrer" className="btn btn-wa"><IconWa />WhatsApp-এ অর্ডার</a>
            </div>
          </div>
        </section>
      </main>

      <footer>
        <div className="container">
          <b>Surokkha<span>.</span></b>
          <a href={waOrderLink} target="_blank" rel="noopener noreferrer">WhatsApp-এ যোগাযোগ</a>
          <span>© {bn(new Date().getFullYear())} Surokkha. সর্বস্বত্ব সংরক্ষিত।</span>
        </div>
      </footer>

      <a className="wa-float" href={waOrderLink} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp-এ মেসেজ দিন">
        <IconWa />
      </a>

      <div className={`sticky${showSticky ? ' show' : ''}`}>
        <div className="sp">
          <b>৳৫৫০</b>
          <small><s>৳৭০০</s> + ডেলিভারি চার্জ</small>
        </div>
        <a href="#order" onClick={onOrderClick} className="btn btn-primary">অর্ডার করুন</a>
      </div>

      <div className={`modal${success ? ' show' : ''}`} role="dialog" aria-modal="true" aria-labelledby="okTitle" onClick={(e) => { if (e.target === e.currentTarget) setSuccess(null); }}>
        <div className="modal-box">
          <div className="tick"><IconCheck w={2.6} /></div>
          <h3 id="okTitle">ধন্যবাদ, অর্ডার পেয়েছি!</h3>
          <p>আমাদের টিম শীঘ্রই <b>{success ? bn(success.phone) : ''}</b> নম্বরে কল করে আপনার অর্ডার কনফার্ম করবে। ফোনটা কাছে রাখুন।</p>
          {success?.orderNumber ? (
            <div className="order-id" style={{ display: 'block' }}>অর্ডার আইডি: <b>{success.orderNumber}</b></div>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={() => setSuccess(null)}>ঠিক আছে</button>
        </div>
      </div>
      <OrderConfirmModal
        open={confirmOpen}
        onClose={() => { if (!sending) setConfirmOpen(false); }}
        onConfirm={confirmPlaceOrder}
        submitting={sending}
        customer={{ name: form.name.trim(), phone: cleanPhone(form.phone) || form.phone, email: form.email.trim() }}
        total={total}
        lang="bn"
      />
    </>
  );
};

export default ThreeInOneView;