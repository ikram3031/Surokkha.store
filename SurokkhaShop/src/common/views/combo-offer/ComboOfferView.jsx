import React, { useEffect, useMemo, useRef, useState } from 'react';
import './specialOffer.css';
import './comboOffer.css';
import boxImg from './box.webp';
import flatlayImg from './box-flatlay.jpg';
import logoImg from '../../asset/surokkha_logo_dark.png';
import {
  STORE_WHATSAPP_NUMBER, bn, tk, cleanPhone, phoneWrongSoFar, FIELD_OK,
  SITE_CONFIG, trackSitePage, trackProductEvents,
  trackAddToCart, trackInitiateCheckout, trackViewContent, minDelay, useCheckoutLead,
} from './comboCompat.js';
import { getCheckoutSessionId, resetCheckoutSession, getFbp, getFbc, getExternalId, getFbLoginId, syncMetaUserProperties } from '../../utils/analytics';
import { getOrderPrefix, PAYMENT_METHOD } from '../../checkout-core/config';
import { collectClientSignals } from '../../checkout-core/botGuard';

const API_ORIGIN = (SITE_CONFIG.apiBaseUrl || 'https://api.surokkha.store').replace(/\/$/, '');

const OFFER_SLUG = 'all-in-one-special';
const LIMITED_SLUGS = ['muwmt-20', 'mmtmt-20', 'mmtuw-20'];
const ADDON_SLUGS = ['white-10', 'pink-10', 'blue-10', 'care-bundle'];
const ADDON_COLORS = { 'white-10': '#f1f5f9', 'pink-10': '#f4a7c4', 'blue-10': '#38bdf8', 'care-bundle': '#0ea5e9' };

// Resolves a product image path from the API into an absolute URL
const resolveImg = (raw, base) => {
  if (!raw) return '';
  return /^https?:/.test(raw) ? raw : `${base}/${String(raw).replace(/^\//, '')}`;
};

// Maps a raw API product document into a normalized combo/add-on item
const mapLiveProduct = (p, base, opts = {}) => {
  const regularPrice = Number(p?.price) || 0;
  const rawOffer = Number(p?.offerPrice);
  const offerPrice = rawOffer > 0 && rawOffer < regularPrice ? rawOffer : regularPrice;
  const pcsMatch = String(p?.name || '').match(/(\d+)\s*pcs/i);
  const pcs = pcsMatch ? Number(pcsMatch[1]) : 1;
  const inStock = !['outofstock', 'out_of_stock'].includes(String(p?.stockStatus || '').toLowerCase());
  return {
    key: p.slug || p.did,
    did: p.did,
    slug: p.slug || p.did,
    name: p.name || p.slug,
    shortName: p.name || p.slug,
    subtitle: opts.subtitle || `${bn(pcs)} পিস`,
    badge: opts.badge || '',
    regularPrice,
    offerPrice,
    price: offerPrice,
    pcs,
    maxQty: opts.maxQty || 5,
    image: resolveImg(p?.thumbnailUrl || p?.featuredImage || p?.mainImage || p?.imageUrl, base),
    color: opts.color || '#f4a7c4',
    inStock,
  };
};

// What the gift box holds: one small box of 6 per type
const BOX_CONTENTS = [
  { name: 'MO White', pcs: 6 },
  { name: 'MO Pink', pcs: 6 },
  { name: 'MO Blue', pcs: 6 },
  { name: 'Classic Edition', pcs: 6 },
  { name: 'Premium Edition', pcs: 6 },
  { name: 'Select Edition', pcs: 6 },
];
const BOX_TOTAL = BOX_CONTENTS.reduce((s, c) => s + c.pcs, 0);

const MAX_ADDON = 5;
const WHATSAPP = STORE_WHATSAPP_NUMBER;
const SPAM_PHONE_MSG = 'আপনার এই নম্বরটি আমাদের স্প্যাম লিস্টে আছে। দয়া করে আমাদের সাথে যোগাযোগ করুন।';
const FAKE_PHONE_MSG = 'অনুগ্রহ করে অন্য একটি বৈধ ফোন নম্বর ব্যবহার করুন।';

// Records one main pack view per visitor per 30 minutes in the dashboard product funnel
const trackComboView = (offer) => {
  if (!offer?.slug) return;
  const key = `_sk_pv_${offer.slug}`;
  try {
    const last = Number(window.sessionStorage.getItem(key) || 0);
    if (last && Date.now() - last < 30 * 60 * 1000) return;
    window.sessionStorage.setItem(key, String(Date.now()));
  } catch (_) { return; }
  trackProductEvents([{ eventType: 'view', productKey: offer.slug, productName: offer.name }]);
};

// Builds a WhatsApp web link with a prefilled message
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;

// Opens the native WhatsApp app directly on mobile (bypassing Facebook IAB wa.me interstitial) with web fallback
const openWhatsAppDirect = (text) => {
  const encoded = encodeURIComponent(text);
  const webUrl = `https://wa.me/${WHATSAPP}?text=${encoded}`;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (!isMobile) {
    const win = window.open(webUrl, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = webUrl;
    return webUrl;
  }
  const appUrl = `whatsapp://send?phone=${WHATSAPP}&text=${encoded}`;
  window.location.href = appUrl;
  window.setTimeout(() => {
    if (!document.hidden) window.location.href = webUrl;
  }, 1400);
  return webUrl;
};

// Adds the template fonts to the document head once
const useCampaignFonts = () => {
  useEffect(() => {
    document.title = 'Surokkha All In One Pack — ৩০ পিস | Surokkha';
    if (document.getElementById('so-fonts')) return;
    const link = document.createElement('link');
    link.id = 'so-fonts';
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
const IconBox = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/></svg>);
const IconGrid = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/></svg>);
const IconTag = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg>);
const IconWa = () => (<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.1-1.8-.9-2-1-.3-.1-.5-.1-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.1-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6l.4-.5c.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.2c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.8-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.2-.6-.4zM12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2c-1.6 0-3.1-.4-4.4-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2z"/></svg>);

// Renders five stacked pack images for the hero visual
const Stack = ({ cls, img }) => (
  <div className={`stack ${cls}`}>
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`skh-img ${img}`} />)}
  </div>
);

const EMPTY_FORM = { name: '', phone: '', address: '' };
const REQUIRED_FIELDS = ['name', 'phone', 'address'];

// Standalone All In One Pack campaign page with a 3-field WhatsApp checkout and live product catalog
const ComboOfferView = () => {
  useCampaignFonts();
  const [qty, setQty] = useState(1);
  const [addonQty, setAddonQty] = useState({});
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [waSentUrl, setWaSentUrl] = useState('');
  const [blockedPhone, setBlockedPhone] = useState(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const trackedViewRef = useRef(false);
  const [showSticky, setShowSticky] = useState(false);
  const heroRef = useRef(null);
  const orderRef = useRef(null);
  const fieldRefs = useRef({});
  const touchedRef = useRef({});

  const [offer, setOffer] = useState(null);
  const [limitedCombos, setLimitedCombos] = useState([]);
  const [addons, setAddons] = useState([]);
  const [selectedPackKey, setSelectedPackKey] = useState(OFFER_SLUG);

  useEffect(() => {
    const base = (SITE_CONFIG.apiBaseUrl || API_ORIGIN).replace(/\/$/, '');
    fetch(`${base}/api/v1/products?limit=100`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const list = json?.data || [];
        const bySlug = new Map(list.map((p) => [p.slug, p]));
        const rawOffer = bySlug.get(OFFER_SLUG);
        const liveOffer = rawOffer ? mapLiveProduct(rawOffer, base, { subtitle: '৩০ পিস · MO ও ইম্পোর্টেড এডিশন', maxQty: 3 }) : null;
        const liveLimited = LIMITED_SLUGS
          .map((slug) => bySlug.get(slug))
          .filter(Boolean)
          .map((p) => mapLiveProduct(p, base, { subtitle: '২০ পিস · লিমিটেড এডিশন কম্বো', badge: 'লিমিটেড এডিশন', maxQty: 5 }))
          .filter((p) => p.inStock);
        const liveAddons = ADDON_SLUGS
          .map((slug) => bySlug.get(slug))
          .filter(Boolean)
          .map((p) => mapLiveProduct(p, base, { color: ADDON_COLORS[p.slug] || '#f4a7c4' }))
          .filter((p) => p.inStock);
        setOffer(liveOffer);
        setLimitedCombos(liveLimited);
        setAddons(liveAddons);
        if (!liveOffer && liveLimited.length > 0) setSelectedPackKey(liveLimited[0].key);
      })
      .catch(() => {});
  }, []);

  const allPacks = useMemo(() => (offer ? [offer, ...limitedCombos] : limitedCombos), [offer, limitedCombos]);
  const mainPack = offer || limitedCombos[0] || null;
  const activePack = allPacks.find((p) => p.key === selectedPackKey) || mainPack;

  const price = mainPack ? { regular: mainPack.regularPrice, offer: mainPack.offerPrice, image: mainPack.image } : { regular: 0, offer: 0, image: '' };
  const activePrice = activePack ? { regular: activePack.regularPrice, offer: activePack.offerPrice, image: activePack.image } : price;

  const discount = Math.max(0, price.regular - price.offer);
  const discountPct = price.regular > 0 ? Math.round((discount / price.regular) * 100) : 0;
  const activeDiscount = Math.max(0, activePrice.regular - activePrice.offer);
  const activeDiscountPct = activePrice.regular > 0 ? Math.round((activeDiscount / activePrice.regular) * 100) : 0;
  const phoneBlocked = blockedPhone && blockedPhone.phone === cleanPhone(form.phone) ? blockedPhone : null;

  const addonTotal = addons.reduce((s, a) => s + (addonQty[a.key] || 0) * a.price, 0);
  const sub = qty * activePrice.offer + addonTotal;
  const save = qty * activeDiscount;
  const total = sub;

  const submittingRef = useCheckoutLead(() => ({
    fullName: form.name.trim(),
    phone: cleanPhone(form.phone),
    address: form.address.trim(),
    cartTotal: total,
    items: [
      ...(activePack ? [{ slug: activePack.slug, name: activePack.name, quantity: qty, unitPrice: activePrice.offer }] : []),
      ...addons.filter((a) => (addonQty[a.key] || 0) > 0).map((a) => ({ slug: a.slug, name: a.name, quantity: addonQty[a.key], unitPrice: a.price })),
    ],
  }), [form.name, form.phone, form.address, selectedPackKey, qty, addonQty, activePack, addons]);

  // Lists the current order lines for the pixel and product funnel events
  const trackLines = () => [
    ...(activePack ? [{ id: activePack.did, slug: activePack.slug, name: activePack.name, price: activePrice.offer, qty }] : []),
    ...addons.filter((a) => (addonQty[a.key] || 0) > 0).map((a) => ({ id: a.did, slug: a.slug, name: a.name, price: a.price, qty: addonQty[a.key] })),
  ];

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

  const waOrderText = useMemo(() => `আমি Surokkha All In One Pack (৩০ পিস, ৳${price.offer}) অর্ডার করতে চাই।`, [price.offer]);
  const waOrderLink = useMemo(() => waLink(waOrderText), [waOrderText]);

  // Opens WhatsApp directly when any general WhatsApp CTA is clicked
  const onWaLinkClick = (e) => {
    e.preventDefault();
    openWhatsAppDirect(waOrderText);
  };

  useEffect(() => {
    trackSitePage('combo-offer');
  }, []);

  useEffect(() => {
    if (!mainPack || trackedViewRef.current) return;
    trackedViewRef.current = true;
    trackComboView(mainPack);
    trackViewContent({ id: mainPack.did, slug: mainPack.slug, name: mainPack.name, price: mainPack.offerPrice });
  }, [mainPack]);

  useEffect(() => {
    const o1 = new IntersectionObserver(([e]) => setShowSticky(!e.isIntersecting));
    if (heroRef.current) o1.observe(heroRef.current);
    return () => o1.disconnect();
  }, []);

  // Changes one add-on count within its limits and tracks additions
  const changeAddon = (a, delta) => guarded(() => {
    setAddonQty((prev) => ({ ...prev, [a.key]: Math.max(0, Math.min(MAX_ADDON, (prev[a.key] || 0) + delta)) }));
    if (delta > 0) trackAddToCart({ id: a.did, slug: a.slug, name: a.name, price: a.price, qty: 1 });
  });

  // Changes the main pack count within its limits
  const changeQty = (delta) => guarded(() => {
    if (!activePack) return;
    setQty((q) => Math.max(1, Math.min(activePack.maxQty, q + delta)));
    if (delta > 0) trackAddToCart({ id: activePack.did, slug: activePack.slug, name: activePack.name, price: activePrice.offer, qty: 1 });
  });

  // Selects a limited-edition 20-piece combo or All In One pack and scrolls to the order form
  const selectComboAndOrder = (pack) => {
    setSelectedPackKey(pack.key);
    setQty(1);
    trackAddToCart({ id: pack.did, slug: pack.slug, name: pack.name, price: pack.offerPrice, qty: 1 });
    orderRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Asks the backend whether a complete phone number is on the spam / fake list
  const checkPhoneListed = async (raw) => {
    const phone = cleanPhone(raw);
    if (!FIELD_OK.phone(phone)) return;
    try {
      const base = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
      const res = await fetch(`${base}/api/v1/orders/check-phone?phone=${encodeURIComponent(phone.slice(-10))}`);
      if (!res.ok) return;
      const json = await res.json();
      if (json.isFake) setBlockedPhone({ phone, isSpam: Boolean(json.isSpam), message: json.isSpam ? SPAM_PHONE_MSG : FAKE_PHONE_MSG });
      else setBlockedPhone((prev) => (prev?.phone === phone ? null : prev));
    } catch (_) { return; }
  };

  // Updates one form field and re-checks it live once touched, or at once for a wrong phone prefix
  const setField = (k, v) => {
    setForm((prev) => ({ ...prev, [k]: v }));
    if (k === 'phone') checkPhoneListed(v);
    if (!FIELD_OK[k]) return;
    const bad = touchedRef.current[k] ? !FIELD_OK[k](v) : k === 'phone' && phoneWrongSoFar(v);
    if (bad !== !!errors[k]) setErrors((prev) => ({ ...prev, [k]: bad }));
  };

  // Checks a field when the customer leaves it
  const onFieldBlur = (k) => {
    touchedRef.current[k] = true;
    const bad = !FIELD_OK[k](form[k]);
    if (bad !== !!errors[k]) setErrors((prev) => ({ ...prev, [k]: bad }));
  };

  // Fires AddToCart for the main pack when an order button is pressed
  const onOrderClick = () => {
    if (mainPack) trackAddToCart({ id: mainPack.did, slug: mainPack.slug, name: mainPack.name, price: mainPack.offerPrice, qty: 1 });
  };

  // Checks the 3 mandatory fields and focuses the first invalid one
  const validate = () => {
    const v = {
      name: form.name.trim(),
      phone: cleanPhone(form.phone),
      address: form.address.trim(),
    };
    const bad = Object.fromEntries(REQUIRED_FIELDS.map((k) => [k, !FIELD_OK[k](form[k])]));
    if (phoneBlocked) bad.phone = true;
    REQUIRED_FIELDS.forEach((k) => { touchedRef.current[k] = true; });
    setErrors(bad);
    const first = Object.keys(bad).find((k) => bad[k]);
    if (first) {
      fieldRefs.current[first]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return null;
    }
    return v;
  };

  // Builds the WhatsApp order confirmation message from the submitted form
  const buildOrderMessage = (v) => {
    const addonLines = addons.filter((a) => (addonQty[a.key] || 0) > 0)
      .map((a) => `+ ${a.name} × ${addonQty[a.key]} (৳${addonQty[a.key] * a.price})`);
    return [
      'অর্ডার কনফার্মেশন:',
      ...(activePack ? [`পণ্য: ${activePack.name} × ${qty} (৳${qty * activePrice.offer})`] : []),
      ...addonLines,
      `মোট: ৳${sub} (+ ডেলিভারি চার্জ)`,
      `নাম: ${v.name}`,
      `ফোন: ${v.phone}`,
      `ঠিকানা: ${v.address}`,
    ].join('\n');
  };

  // Builds the order line items for the backend lead order
  const buildLeadItems = () => [
    ...(activePack ? [{ productDid: activePack.did, itemType: 'product', name: activePack.name, quantity: qty, unitPrice: activePrice.offer, size: activePack.slug === OFFER_SLUG ? 'Combo Offer' : 'Limited Edition 20 Pcs Combo' }] : []),
    ...addons.filter((a) => (addonQty[a.key] || 0) > 0).map((a) => ({
      productDid: a.did, itemType: 'product', name: a.name, quantity: addonQty[a.key], unitPrice: a.price, size: 'Combo Offer Add-on',
    })),
  ];

  // Submits the 3-field form as an order lead (isLead: true) with keepalive so WhatsApp opens synchronously
  const sendLeadOrder = (v) => {
    const nowIso = new Date().toISOString();
    const orderPrefix = getOrderPrefix();
    const base = (SITE_CONFIG.apiBaseUrl || 'https://api.surokkha.shop').replace(/\/$/, '');
    const billingInfo = { fullName: v.name, phone: v.phone, email: '', address: v.address, city: '', thana: '', district: '', state: '', division: '', zip: '' };
    const body = {
      checkoutSessionId: getCheckoutSessionId(),
      fbp: getFbp() || undefined,
      fbc: getFbc() || undefined,
      fb_login_id: getFbLoginId() || undefined,
      externalId: getExternalId() || undefined,
      eventSourceUrl: window.location.href,
      siteKey: SITE_CONFIG.siteKey,
      clientDomain: SITE_CONFIG.domain,
      ...(orderPrefix ? { orderPrefix } : {}),
      paymentMethod: PAYMENT_METHOD,
      giftWrap: false,
      tax: 0,
      paymentDetails: null,
      isLead: true,
      setNewOrderAsLead: true,
      timestamp: nowIso,
      createdAt: nowIso,
      billingInfo,
      shippingInfo: null,
      shipToDifferentAddress: false,
      orderNotes: 'Combo offer WhatsApp lead',
      subtotal: sub,
      shippingFee: 0,
      shippingTotalAmount: 0,
      discountTotalAmount: 0,
      couponCode: null,
      total: sub,
      items: buildLeadItems(),
      clientSignals: collectClientSignals(''),
    };
    const isLocalHost = typeof window !== 'undefined' && (/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/i.test(window.location.hostname) || window.location.hostname.endsWith('.local'));
    const isLocalApi = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(base);
    if (!isLocalHost || isLocalApi) {
      fetch(`${base}/api/v1/orders/new-order`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        keepalive: true,
        body: JSON.stringify(body),
      }).catch(() => {});
    }
    resetCheckoutSession();
  };

  // Validates the 3 fields, fires InitiateCheckout, creates the lead order, and opens WhatsApp directly
  const onSubmit = (e) => {
    e.preventDefault();
    const v = validate();
    if (!v) return;
    const lines = trackLines();
    syncMetaUserProperties({ phone: v.phone, name: v.name });
    trackInitiateCheckout(lines, sub);
    submittingRef.current = true;
    sendLeadOrder(v);
    const msg = buildOrderMessage(v);
    const webUrl = openWhatsAppDirect(msg);
    setWaSentUrl(webUrl);
  };

  // Registers a form control so validation can focus it
  const reg = (k) => (el) => { fieldRefs.current[k] = el; };

  return (
    <>
      <div className="topbar">আজকের অফার: Surokkha All In One Pack <b>{tk(price.offer)}</b>{discount > 0 && <> · <b>{tk(discount)} ছাড় ({bn(discountPct)}%)</b></>}</div>

      <section className="co-banner">
        <img className="co-banner-img" src={flatlayImg} alt="Surokkha গিফট বক্স ও ভেতরের প্যাকগুলো" />
        <div className="co-banner-text">
          <span className="co-banner-kicker">Surokkha গিফট বক্স</span>
          <h2 className="co-banner-title">একটি বক্সে <em>{bn(BOX_CONTENTS.length)} ধরনের</em> পছন্দ</h2>
          <p className="co-banner-sub">প্রতিটি ধরন আলাদা ছোট বক্সে, {bn(BOX_CONTENTS[0].pcs)} পিস করে। মোট {bn(BOX_TOTAL)} পিস, নিরাপদ সিল্ড প্যাকিংয়ে ডেলিভারি।</p>
          <ul className="co-banner-list">
            {BOX_CONTENTS.map((c) => <li key={c.name}><b>{c.name}</b><span>{bn(c.pcs)} পিস</span></li>)}
          </ul>
          <a href="#order" onClick={onOrderClick} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
        </div>
      </section>

      <section className="co-limited" id="limited-combos">
        <div className="container">
          <div className="co-limited-head">
            <span className="co-limited-kicker">লিমিটেড এডিশন · ২০ পিস কম্বো</span>
            <h2 className="co-limited-title">নতুন <em>৩টি লিমিটেড এডিশন</em> ২০ পিস কম্বো</h2>
            <p className="co-limited-sub">পছন্দের কম্বো বেছে নিন — ক্লিক করলেই সরাসরি অর্ডার ফর্মে চলে যাবে।</p>
          </div>
          <div className="co-limited-grid">
            {limitedCombos.map((item) => {
              const itemSave = Math.max(0, item.regularPrice - item.offerPrice);
              const itemPct = item.regularPrice > 0 ? Math.round((itemSave / item.regularPrice) * 100) : 0;
              const isSelected = selectedPackKey === item.key;
              return (
                <article key={item.key} className={`co-lim-card${isSelected ? ' on' : ''}`}>
                  <div className="co-lim-media">
                    {item.image && <img src={item.image} alt={item.name} loading="eager" />}
                    {item.badge && <span className="co-lim-badge">{item.badge}</span>}
                    {itemPct > 0 && <span className="co-lim-off">-{bn(itemPct)}%</span>}
                  </div>
                  <div className="co-lim-body">
                    <h3>{item.shortName}</h3>
                    <p className="co-lim-meta">{item.subtitle}</p>
                    <div className="co-lim-price">
                      <b>{tk(item.offerPrice)}</b>
                      {item.regularPrice > item.offerPrice && <s>{tk(item.regularPrice)}</s>}
                      {itemSave > 0 && <span className="co-lim-save">{tk(itemSave)} ছাড়</span>}
                    </div>
                    <button type="button" className="btn btn-primary co-lim-btn" onClick={() => selectComboAndOrder(item)}>
                      <IconCart />
                      <span>{isSelected ? 'সিলেক্টেড · অর্ডার করুন' : 'অর্ডার করুন'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <header className="hero" ref={heroRef}>
        <div className="container">
          <div className="hero-logo"><img src={logoImg} alt="Surokkha" /></div>
          <div className="hero-grid">
            <div>
              <span className="eyebrow"><b>COMBO</b> ৪ প্রিমিয়াম এডিশন, এক বক্সে</span>
              <div className="brandline">Surokkha Store</div>
              <h1 className="hero-title">All In <em>One</em></h1>
              <p className="hero-sub"><strong>MO ও সিলেক্টেড ইম্পোর্টেড এডিশন</strong>, চারটি বিশ্বস্ত কালেকশন এক বক্সে। ৬ ধরন, মোট ৩০ পিস, বারবার অর্ডারের ঝামেলা নেই।</p>

              <div className="mix">
                <span className="chip"><i style={{ background: 'linear-gradient(135deg,#f1f5f9 33%,#f4a7c4 33% 66%,#38bdf8 66%)' }} />MO</span>
                <span className="op">+</span>
                <span className="chip"><i style={{ background: '#dc2626' }} />Classic</span>
                <span className="op">+</span>
                <span className="chip"><i style={{ background: '#1d4ed8' }} />Premium</span>
                <span className="op">+</span>
                <span className="chip"><i style={{ background: '#18181b' }} />Select</span>
                <span className="op">=</span>
                <span className="total">৩০ <small>পিস</small></span>
              </div>

              <div className="price-row">
                <div className="price-now"><sup>৳</sup>{bn(price.offer.toLocaleString('en-IN'))}</div>
                <div className="price-tags"><span className="price-old">{tk(price.regular)}</span></div>
                {discount > 0 && (
                  <div className="price-tags">
                    <span className="ptag ptag-free"><IconCheck />{tk(discount)} ছাড় · {bn(discountPct)}%</span>
                  </div>
                )}
              </div>

              <div className="ctas">
                <a href="#order" onClick={onOrderClick} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
                <a href="#inside" className="btn btn-ghost">বক্সে কী আছে দেখুন</a>
              </div>

              <div className="trust">
                <span><IconBox />বেস্ট প্যাকেজিং</span>
                <span><IconTruck />ক্যাশ অন ডেলিভারি</span>
                <span><IconShield />১০০% অরিজিনাল</span>
              </div>
            </div>

            <div className="visual co-visual" aria-hidden="true">
              <div className="glow" /><div className="ring" />
              <div className="co-box" style={{ backgroundImage: `url('${boxImg}')` }} />
              <div className="co-orbit">
                <div className="co-orb" style={{ '--a': '0deg' }}><div className="co-pk"><div className="skh-img skh-i-blue" style={{ '--t': '-12deg', '--d': '0s' }} /></div></div>
                <div className="co-orb" style={{ '--a': '120deg' }}><div className="co-pk"><div className="skh-img skh-i-pink" style={{ '--t': '10deg', '--d': '-1s' }} /></div></div>
                <div className="co-orb" style={{ '--a': '240deg' }}><div className="co-pk"><div className="skh-img skh-i-white" style={{ '--t': '-6deg', '--d': '-2s' }} /></div></div>
              </div>
              <div className="seal"><div><b>৩০ পিস</b>কম্বো</div></div>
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
              <h2 className="sec-title">৬ ধরন, ৪টি বিশ্বস্ত ব্র্যান্ড, এক বক্সে</h2>
              <p className="sec-sub">প্রতিটি ধরন আলাদা ছোট বক্সে, ৫ পিস করে। মোট ৩০ পিস।</p>
            </div>
            <div className="inside-grid">
              <div className="photo" style={price.image ? { backgroundImage: `url('${price.image}')` } : undefined} role="img" aria-label={mainPack?.name || 'Surokkha All In One Pack'}>
                <div className="photo-badge">Surokkha All In One Pack<small>MO · Classic · Premium · Select · ৩০ পিস</small></div>
              </div>
              <div className="variants">
                <div className="variant">
                  <div className="v-img skh-img skh-i-blue" style={{ '--bg': '#e0f2fe' }} />
                  <div><div className="v-name"><i style={{ background: '#38bdf8' }} />MO</div><p className="v-desc">White, Pink আর Blue, তিন ধরন, ৫ পিস করে মোট ১৫ পিস।</p></div>
                </div>
                <div className="variant">
                  <div className="v-img co-tile co-x">C</div>
                  <div><div className="v-name"><i style={{ background: '#dc2626' }} />Classic Edition</div><p className="v-desc">ইম্পোর্টেড ক্লাসিক এডিশন, ৫ পিস।</p></div>
                </div>
                <div className="variant">
                  <div className="v-img co-tile co-premium">P</div>
                  <div><div className="v-name"><i style={{ background: '#1d4ed8' }} />Premium Edition</div><p className="v-desc">ইম্পোর্টেড প্রিমিয়াম এডিশন, ৫ পিস।</p></div>
                </div>
                <div className="variant">
                  <div className="v-img co-tile co-select">Select</div>
                  <div><div className="v-name"><i style={{ background: '#18181b' }} />Select Edition</div><p className="v-desc">ইম্পোর্টেড সিলেক্ট এডিশন, ৫ পিস।</p></div>
                </div>
                <div className="inside-total"><span>মোট এক বক্সে</span><b>৩০ পিস</b></div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec co-steps">
          <div className="container">
            <div className="steps">
              <div className="step"><div className="step-n">১</div><h3>অর্ডার করুন</h3><p>নিচের ফর্মে নাম, নম্বর আর ঠিকানা দিন। এক মিনিটও লাগবে না।</p></div>
              <div className="step"><div className="step-n">২</div><h3>কলে কনফার্ম</h3><p>আমাদের টিম আপনার নম্বরে কল করে অর্ডারটা কনফার্ম করবে।</p></div>
              <div className="step"><div className="step-n">৩</div><h3>প্রিমিয়াম প্যাকেজিংয়ে ডেলিভারি</h3><p>খুব ভালোভাবে প্রিমিয়াম প্যাকেজিংয়ে আপনার ঠিকানায় পৌঁছাবে, ডেলিভারিতে কোনো ড্যামেজ হবে না। হাতে পেয়ে টাকা দিন।</p></div>
            </div>
            <div className="privacy">
              <div className="ic"><IconBox /></div>
              <p><b>বেস্ট প্যাকেজিং গ্যারান্টি:</b> আমরা প্রতিটি প্রোডাক্ট খুব যত্নসহকারে প্রিমিয়াম প্যাকেজিং করি, যাতে হোম ডেলিভারি বা কুরিয়ার সার্ভিসে আমাদের প্রোডাক্টের কোনো ধরনের ড্যামেজ বা কোনো সমস্যা না হয়।</p>
            </div>
          </div>
        </section>

        <section className="sec order" id="order" ref={orderRef}>
          <div className="container">
            <div className="sec-head">
              <span className="kicker">অর্ডার করুন</span>
              <h2 className="sec-title">অফার থাকতেই আপনার All In One Pack নিন</h2>
              <p className="sec-sub">কোনো অগ্রিম পেমেন্ট নেই। অর্ডারের পর আমরা কল করে কনফার্ম করব।</p>
            </div>

            <div className="order-card">
              <aside className="summary">
                <div className="co-pack-switch">
                  <div className="co-pack-switch-head">কম্বো প্যাক বেছে নিন</div>
                  <div className="co-pack-switch-list">
                    {allPacks.map((p) => {
                      const isOn = selectedPackKey === p.key;
                      return (
                        <button
                          key={p.key}
                          type="button"
                          className={`co-pack-pill${isOn ? ' on' : ''}`}
                          onClick={() => { setSelectedPackKey(p.key); setQty(1); }}
                        >
                          <span>{p.shortName} ({bn(p.pcs)} পিস)</span>
                          <b>{tk(p.offerPrice)}</b>
                        </button>
                      );
                    })}
                  </div>
                </div>
                {activePack && (
                  <div className="sum-prod">
                    <div className="sum-thumb" style={activePrice.image ? { backgroundImage: `url('${activePrice.image}')` } : undefined} />
                    <div><h3>{activePack.shortName}</h3><p>{activePack.subtitle}</p></div>
                  </div>
                )}
                <div className="qty">
                  <label htmlFor="qtyOut">পরিমাণ (বক্স)</label>
                  <div className="qty-ctl">
                    <button type="button" aria-label="কমান" disabled={busy} onClick={() => changeQty(-1)}>−</button>
                    <output id="qtyOut">{bn(qty)}</output>
                    <button type="button" aria-label="বাড়ান" disabled={busy} onClick={() => changeQty(1)}>+</button>
                  </div>
                </div>
                {addons.length > 0 && (
                  <div className="addons">
                    <div className="addons-head">সাথে আরও নিন <small>অফার মূল্যে</small></div>
                    <div className="addon-list">
                      {addons.map((a) => {
                        const n = addonQty[a.key] || 0;
                        return (
                          <div key={a.key} className={`addon${n > 0 ? ' on' : ''}`}>
                            <div className="addon-img" style={a.image ? { backgroundImage: `url('${a.image}')`, backgroundSize: 'cover', backgroundPosition: 'center' } : { background: a.color }} />
                            <div><div className="addon-name"><i style={{ background: a.color }} />{a.name}</div><div className="addon-meta">{bn(a.pcs)} পিস · {tk(a.price)}</div></div>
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
                )}
                <div className="lines">
                  <div className="line"><span>দাম ({bn(qty)} × {tk(activePrice.offer)})</span><span><s>{tk(qty * activePrice.regular)}</s><b>{tk(qty * activePrice.offer)}</b></span></div>
                  {addons.filter((a) => (addonQty[a.key] || 0) > 0).map((a) => (
                    <div key={a.key} className="line line-add"><span>{a.name} × {bn(addonQty[a.key])}</span><b>{tk(addonQty[a.key] * a.price)}</b></div>
                  ))}
                  <div className="line"><span>ডেলিভারি চার্জ</span><span>এলাকা অনুযায়ী প্রযোজ্য</span></div>
                  {save > 0 && <div className="line line-save"><span>আপনার সেভ ({bn(activeDiscountPct)}%)</span><b>{tk(save)}</b></div>}
                </div>
                <div className="grand"><span>মোট মূল্য</span><b>{tk(total)}</b></div>
              </aside>

              <form className="form" noValidate onSubmit={onSubmit}>
                <h3>ডেলিভারির তথ্য দিন</h3>
                <p className="form-sub">নাম, মোবাইল নম্বর ও সম্পূর্ণ ঠিকানা দিয়ে অর্ডার কনফার্ম করুন—সরাসরি WhatsApp-এ চলে যাবে।</p>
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
                  <div className={`field${errors.address ? ' err' : ''}`}>
                    <label htmlFor="fAddress">সম্পূর্ণ ঠিকানা <em>*</em></label>
                    <textarea id="fAddress" ref={reg('address')} onBlur={() => onFieldBlur('address')} autoComplete="street-address" placeholder="বাসা/রোড, এলাকা, থানা, জেলা" value={form.address} onChange={(e) => setField('address', e.target.value)} />
                    <div className="msg">ঠিকানা কমপক্ষে ৫ অক্ষরের লিখুন</div>
                  </div>
                </div>

                <button type="submit" className="btn btn-wa submit">
                  <IconWa />
                  <span>অর্ডার কনফার্ম করুন</span>
                </button>
                {waSentUrl && (
                  <div className="form-err show" style={{ background: 'rgba(34,197,94,0.12)', borderColor: 'rgba(34,197,94,0.35)', color: '#15803d' }}>
                    WhatsApp অটো ওপেন না হলে এখানে ক্লিক করুন:{' '}
                    <a href={waSentUrl} target="_blank" rel="noopener noreferrer"><b>WhatsApp-এ অর্ডার পাঠান</b></a>
                  </div>
                )}
                <p className="form-foot">সরাসরি কথা বলতে চান? <a href={waOrderLink} onClick={onWaLinkClick}><b>WhatsApp-এ মেসেজ দিন</b></a></p>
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
              <details open><summary>প্যাকেজিং কি নিরাপদ ও সুরক্ষিত হবে?</summary><p>হ্যাঁ। আমরা প্রতিটি অর্ডার মজবুত ও প্রিমিয়াম প্যাকেজিংয়ে পাঠাই, যাতে কুরিয়ার বা হোম ডেলিভারিতে পণ্যের কোনো ড্যামেজ না হয়।</p></details>
              <details><summary>পেমেন্ট কীভাবে করব?</summary><p>ক্যাশ অন ডেলিভারি। প্রোডাক্ট হাতে পেয়ে ডেলিভারিম্যানকে টাকা দেবেন, আগে কিছু দিতে হবে না।</p></details>
              <details><summary>ডেলিভারি চার্জ কত?</summary><p>ঢাকা সিটিতে ৳৭০, ঢাকার আশেপাশে (সাভার, গাজীপুর, নারায়ণগঞ্জ) ৳৯০, আর ঢাকার বাইরে ৳১২০।</p></details>
              <details><summary>অর্ডারের পর কী হবে?</summary><p>আমাদের টিম আপনার দেওয়া নম্বরে কল করে অর্ডার কনফার্ম করবে এবং ডেলিভারির সময় জানিয়ে দেবে।</p></details>
              <details><summary>এই প্যাকে কোন কোন ভ্যারিয়েন্ট আছে?</summary><p>MO (White, Pink, Blue) এবং ৩টি সিলেক্টেড ইম্পোর্টেড এডিশন — প্রতিটি ৫ পিস করে মোট ৩০ পিস। সব প্রোডাক্ট ১০০% অরিজিনাল।</p></details>
            </div>
          </div>
        </section>

        <section className="sec final">
          <div className="container">
            <h2>৬ ব্র্যান্ড, ৩০ পিস, মাত্র <span>{tk(price.offer)}</span></h2>
            <p>{discount > 0 ? `${tk(discount)} ছাড় · ` : ''}ক্যাশ অন ডেলিভারি · প্রিমিয়াম প্যাকেজিং</p>
            <div className="ctas co-final-ctas">
              <a href="#order" onClick={onOrderClick} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
              <a href={waOrderLink} onClick={onWaLinkClick} className="btn btn-wa"><IconWa />WhatsApp-এ অর্ডার</a>
            </div>
          </div>
        </section>
      </main>

      <footer className="co-footer">
        <div className="container">
          <b>Surokkha<span>.</span></b>
          <a href={waOrderLink} onClick={onWaLinkClick}>WhatsApp-এ যোগাযোগ</a>
          <span>© {bn(new Date().getFullYear())} Surokkha. সর্বস্বত্ব সংরক্ষিত।</span>
        </div>
      </footer>

      <a className="wa-float" href={waOrderLink} onClick={onWaLinkClick} aria-label="WhatsApp-এ মেসেজ দিন"><IconWa /></a>

      <div className={`sticky${showSticky ? ' show' : ''}`}>
        <div className="sp"><b>{tk(activePrice.offer)}</b><small><s>{tk(activePrice.regular)}</s>{activeDiscount > 0 ? ` ${tk(activeDiscount)} ছাড়` : ''}</small></div>
        <div className="co-sticky-actions">
          <a className="co-sticky-wa" href={waOrderLink} onClick={onWaLinkClick} aria-label="WhatsApp-এ মেসেজ দিন"><IconWa /></a>
          <a href="#order" onClick={onOrderClick} className="btn btn-primary">অর্ডার করুন</a>
        </div>
      </div>
    </>
  );
};

export default ComboOfferView;
