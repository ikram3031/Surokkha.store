import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Loader2,
  MessageCircle,
  Package,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import './specialOffer.css';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { mapApiItemToProduct } from '../../store/useStore';
import { Product } from '../../types';
import {
  apiCheckLeadSpam,
  apiGetItems,
  apiSubmitSpecialOfferLead,
  apiTrackSpecialOfferInitiateCheckout,
  getDynamicLogoUrl,
} from '../../services/api';
import {
  getTrackingMeta,
  trackLead,
  trackSpecialOfferInitiateCheckout,
} from '../../utils/analytics';

const SPAM_PHONE_MSG =
  'আপনার এই নম্বরটি আমাদের স্প্যাম লিস্টে আছে। দয়া করে আমাদের সাথে যোগাযোগ করুন।';
const OFFER_PRODUCT_SLUGS = ['muwmt-20', 'mmtmt-20', 'mmtuw-20'];

// Converts western digits in a value to Bangla digits
const bn = (n: number | string): string => {
  return String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
};

// Formats a numeric amount into a Bangla Taka string
const tk = (n: number): string => {
  return `৳${bn(Number(n || 0).toLocaleString('en-IN'))}`;
};

// Normalizes Bangla digits and +880 prefix into an 11-digit BD mobile number
const normalizeBdPhone = (raw: string): string => {
  const en = String(raw || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
  const digits = en.replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('88') && digits.length === 13) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('1')) return `0${digits}`;
  return digits;
};

// Validates Bangladeshi mobile format and rejects repeated-digit fake numbers
const isValidBdPhone = (raw: string): boolean => {
  const phone = normalizeBdPhone(raw);
  if (!/^01[3-9]\d{8}$/.test(phone)) return false;
  if (/^01[3-9](\d)\1{7}$/.test(phone)) return false;
  return true;
};

// Flags a phone number prefix that is already invalid while being typed
const phoneWrongSoFar = (raw: string): boolean => {
  const p = normalizeBdPhone(raw);
  if (!p || '880'.startsWith(p)) return false;
  return !/^0(1([3-9]\d{0,8})?)?$/.test(p);
};

// Creates a unique session identifier for lead tracking and Meta deduplication
const createLeadSessionId = (): string => {
  return `so_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
};

type FieldKey = 'name' | 'phone' | 'district' | 'address';

const FIELD_OK: Record<FieldKey, (v: string) => boolean> = {
  name: (v) => v.trim().length >= 2,
  phone: (v) => isValidBdPhone(v),
  district: (v) => v.trim().length >= 2,
  address: (v) => v.trim().length >= 5,
};

// Loads Noto Sans Bengali font for crisp Bangla typography on the standalone offer page
const useBanglaFont = (siteName: string) => {
  useEffect(() => {
    document.title = `Special Offer | ${siteName}`;
    if (document.getElementById('pxso-bn-font')) return;
    const link = document.createElement('link');
    link.id = 'pxso-bn-font';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }, [siteName]);
};

// Standalone multi-tenant /special-offer page modeled on SurokkhaShop with dynamic products collection and spam-aware WhatsApp lead flow
export const SpecialOfferPage: React.FC = () => {
  const { siteConfig } = useSiteConfig();
  useBanglaFont(siteConfig.name);

  const [catalogProducts, setCatalogProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState<boolean>(true);
  const [selectedQty, setSelectedQty] = useState<Record<string, number>>({});
  const [form, setForm] = useState<Record<FieldKey, string>>({
    name: '',
    phone: '',
    district: '',
    address: '',
  });
  const [errors, setErrors] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [isSpam, setIsSpam] = useState(false);
  const [checkingSpam, setCheckingSpam] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sessionIdRef = useRef<string>(createLeadSessionId());
  const lastCheckedPhoneRef = useRef<string>('');
  const initiateCheckoutSentRef = useRef<boolean>(false);
  const touchedRef = useRef<Partial<Record<FieldKey, boolean>>>({});
  const fieldRefs = useRef<Partial<Record<FieldKey, HTMLElement | null>>>({});

  useEffect(() => {
    let active = true;
    const loadProductsCollection = async () => {
      setLoadingProducts(true);
      try {
        const res = await apiGetItems({ limit: 100 }, 'products');
        const rawList = res?.data || (Array.isArray(res) ? res : []);
        const mapped: Product[] = Array.isArray(rawList)
          ? rawList.map(mapApiItemToProduct).filter((p) => p.inStock !== false)
          : [];
        const bySlug = new Map<string, Product>();
        mapped.forEach((p) => {
          if (p.slug) bySlug.set(p.slug.toLowerCase(), p);
        });
        const picked = OFFER_PRODUCT_SLUGS.map((slug) => bySlug.get(slug)).filter(
          (p): p is Product => Boolean(p)
        );
        if (active) {
          setCatalogProducts(picked.length > 0 ? picked : mapped.slice(0, 3));
        }
      } catch {
        if (active) {
          setCatalogProducts([]);
        }
      } finally {
        if (active) {
          setLoadingProducts(false);
        }
      }
    };
    loadProductsCollection();
    return () => {
      active = false;
    };
  }, [siteConfig.domain]);

  const selectedItems = useMemo(() => {
    return catalogProducts
      .filter((p) => (selectedQty[p.id] || 0) > 0)
      .map((p) => ({
        product: p,
        qty: selectedQty[p.id] || 0,
      }));
  }, [catalogProducts, selectedQty]);

  const totalItems = useMemo(() => {
    return selectedItems.reduce((sum, entry) => sum + entry.qty, 0);
  }, [selectedItems]);

  const subtotal = useMemo(() => {
    return selectedItems.reduce((sum, entry) => sum + entry.product.price * entry.qty, 0);
  }, [selectedItems]);

  const waDigits = useMemo(() => {
    return (siteConfig.contact.whatsappNumber || siteConfig.contact.phone || '').replace(
      /[^\d]/g,
      ''
    );
  }, [siteConfig.contact.whatsappNumber, siteConfig.contact.phone]);

  // Adjusts the selected quantity for a product in the left summary panel
  const changeProductQty = (productId: string, delta: number) => {
    setSelectedQty((prev) => {
      const next = Math.max(0, Math.min(20, (prev[productId] || 0) + delta));
      return { ...prev, [productId]: next };
    });
  };

  // Fires InitiateCheckout once when the visitor starts filling the form
  const handleFormFocus = () => {
    if (initiateCheckoutSentRef.current) return;
    initiateCheckoutSentRef.current = true;
    const sessionId = sessionIdRef.current;
    const eventId = `ic_${sessionId}`;
    const contentName = `${siteConfig.name} Special Offer`;
    const tracking = getTrackingMeta();
    trackSpecialOfferInitiateCheckout(eventId, contentName);
    apiTrackSpecialOfferInitiateCheckout({
      sessionId,
      fbp: tracking.fbp,
      fbc: tracking.fbc,
      externalId: tracking.externalId,
      sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
      contentName,
    });
  };

  useEffect(() => {
    const cleanPhone = normalizeBdPhone(form.phone);
    if (!isValidBdPhone(cleanPhone)) {
      setIsSpam(false);
      setCheckingSpam(false);
      lastCheckedPhoneRef.current = '';
      return;
    }
    if (lastCheckedPhoneRef.current === cleanPhone) return;

    let cancelled = false;
    setCheckingSpam(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await apiCheckLeadSpam(cleanPhone);
        if (!cancelled) {
          lastCheckedPhoneRef.current = cleanPhone;
          setIsSpam(Boolean(res.isSpam));
        }
      } catch {
        if (!cancelled) {
          setIsSpam(false);
        }
      } finally {
        if (!cancelled) {
          setCheckingSpam(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [form.phone]);

  // Updates a form field and live-validates once touched or on invalid phone prefix
  const setField = (key: FieldKey, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (submitError) setSubmitError(null);
    const bad = touchedRef.current[key]
      ? !FIELD_OK[key](value)
      : key === 'phone' && phoneWrongSoFar(value);
    if (bad !== Boolean(errors[key])) {
      setErrors((prev) => ({ ...prev, [key]: bad }));
    }
  };

  // Validates an individual field when focus leaves it
  const onFieldBlur = (key: FieldKey) => {
    touchedRef.current[key] = true;
    const bad = !FIELD_OK[key](form[key]);
    if (bad !== Boolean(errors[key])) {
      setErrors((prev) => ({ ...prev, [key]: bad }));
    }
  };

  // Builds a prefilled WhatsApp message containing selected products and customer details
  const buildWhatsAppUrl = (cleanPhone: string): string => {
    const lines = [`স্পেশাল অফার অর্ডার — ${siteConfig.name}`];
    if (selectedItems.length > 0) {
      lines.push(
        ...selectedItems.map(
          (entry) =>
            `• ${entry.product.name} × ${entry.qty} = ৳${(
              entry.product.price * entry.qty
            ).toLocaleString('en-IN')}`
        )
      );
      lines.push(`মোট: ৳${subtotal.toLocaleString('en-IN')}`);
    }
    lines.push(
      `নাম: ${form.name.trim()}`,
      `ফোন: ${cleanPhone}`,
      `জেলা: ${form.district.trim()}`,
      `ঠিকানা: ${form.address.trim()}`
    );
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  // Validates all four mandatory fields and scrolls to the first invalid control
  const validateAll = (): boolean => {
    const keys: FieldKey[] = ['name', 'phone', 'district', 'address'];
    const bad: Partial<Record<FieldKey, boolean>> = {};
    keys.forEach((k) => {
      touchedRef.current[k] = true;
      bad[k] = !FIELD_OK[k](form[k]);
    });
    setErrors(bad);
    const firstBad = keys.find((k) => bad[k]);
    if (firstBad) {
      fieldRefs.current[firstBad]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      fieldRefs.current[firstBad]?.focus?.();
      return false;
    }
    return true;
  };

  // Handles form submit: spam numbers go straight to WhatsApp, normal leads save + fire Lead + redirect to WhatsApp
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    if (!validateAll()) return;

    const cleanPhone = normalizeBdPhone(form.phone);
    const waUrl = buildWhatsAppUrl(cleanPhone);

    if (isSpam) {
      window.location.href = waUrl;
      return;
    }

    setSubmitting(true);
    try {
      const sessionId = sessionIdRef.current;
      const eventId = `lead_${sessionId}`;
      const tracking = getTrackingMeta();

      const res = await apiSubmitSpecialOfferLead({
        sessionId,
        eventId,
        eventType: 'Lead',
        skipIfSpam: true,
        fullName: form.name.trim(),
        phone: cleanPhone,
        address: form.address.trim(),
        district: form.district.trim(),
        cartTotal: subtotal,
        items: selectedItems.map((entry) => ({
          slug: entry.product.slug || entry.product.id,
          name: entry.product.name,
          quantity: entry.qty,
          unitPrice: entry.product.price,
        })),
        fbp: tracking.fbp,
        fbc: tracking.fbc,
        externalId: tracking.externalId,
        sourceUrl: typeof window !== 'undefined' ? window.location.href : '',
        customData: {
          content_name: `${siteConfig.name} Special Offer`,
        },
      });

      if (res.isSpam) {
        setIsSpam(true);
        window.location.href = waUrl;
        return;
      }

      trackLead(eventId, {
        content_name: `${siteConfig.name} Special Offer`,
        ...(subtotal > 0 ? { value: subtotal } : {}),
      });

      window.location.href = waUrl;
    } catch (err: unknown) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : 'দুঃখিত, সাবমিট করা যায়নি। আবার চেষ্টা করুন।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const quickWaUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম, আমি ${siteConfig.name}-এর স্পেশাল অফার সম্পর্কে জানতে চাই।`
  )}`;
  const logoUrl = getDynamicLogoUrl();
  const displayPhone = siteConfig.contact.phone || siteConfig.contact.whatsappNumber;

  return (
    <div className="pxso-root">
      <div className="pxso-topbar">
        স্পেশাল অফার: <b>{siteConfig.name}</b> — সারা বাংলাদেশে হোম ডেলিভারি · ক্যাশ অন ডেলিভারি
      </div>

      <header className="pxso-hero">
        <div className="pxso-container pxso-hero-inner">
          {logoUrl && (
            <img src={logoUrl} alt={siteConfig.name} className="pxso-brand-logo" />
          )}
          <span className="pxso-eyebrow">
            <b>SPECIAL OFFER</b> পছন্দের প্রোডাক্ট বেছে নিয়ে অর্ডার করুন
          </span>
          <h1 className="pxso-hero-title">{siteConfig.name} স্পেশাল অফার</h1>
          <p className="pxso-hero-sub">
            নিচ থেকে পছন্দের প্রোডাক্ট যোগ করুন এবং আপনার নাম, নম্বর ও ঠিকানা দিয়ে সাবমিট করুন —
            সরাসরি WhatsApp-এ অর্ডার কনফার্ম হবে।
          </p>
          <div className="pxso-trust">
            <span>
              <Package />
              প্রিমিয়াম প্যাকেজিং
            </span>
            <span>
              <Truck />
              ক্যাশ অন ডেলিভারি
            </span>
            <span>
              <ShieldCheck />
              ১০০% অথেন্টিক
            </span>
          </div>
        </div>
      </header>

      <main className="pxso-main">
        <div className="pxso-container">
          <div className="pxso-order-card">
            <aside className="pxso-summary">
              <div className="pxso-summary-head">
                <h2>প্রোডাক্ট বেছে নিন</h2>
                <small>{bn(catalogProducts.length)}টি প্রোডাক্ট</small>
              </div>

              {loadingProducts ? (
                <div className="pxso-empty-hint">প্রোডাক্ট লোড হচ্ছে...</div>
              ) : catalogProducts.length === 0 ? (
                <div className="pxso-empty-hint">
                  এই মুহূর্তে কোনো প্রোডাক্ট পাওয়া যায়নি। ডান পাশের ফর্ম পূরণ করে সরাসরি WhatsApp-এ অর্ডার করতে পারেন।
                </div>
              ) : (
                <div className="pxso-prod-list">
                  {catalogProducts.map((product) => {
                    const count = selectedQty[product.id] || 0;
                    return (
                      <div key={product.id} className={`pxso-prod${count > 0 ? ' on' : ''}`}>
                        <img
                          src={product.image}
                          alt={product.name}
                          className="pxso-prod-img"
                          loading="lazy"
                        />
                        <div className="pxso-prod-info">
                          <div className="pxso-prod-name">{product.name}</div>
                          <div className="pxso-prod-price">
                            <span>{tk(product.price)}</span>
                            {product.originalPrice && product.originalPrice > product.price && (
                              <s>{tk(product.originalPrice)}</s>
                            )}
                          </div>
                        </div>
                        <div>
                          {count === 0 ? (
                            <button
                              type="button"
                              className="pxso-add-btn"
                              onClick={() => changeProductQty(product.id, 1)}
                            >
                              + যোগ করুন
                            </button>
                          ) : (
                            <div className="pxso-qty-ctl">
                              <button
                                type="button"
                                aria-label="কমান"
                                onClick={() => changeProductQty(product.id, -1)}
                              >
                                −
                              </button>
                              <output>{bn(count)}</output>
                              <button
                                type="button"
                                aria-label="বাড়ান"
                                onClick={() => changeProductQty(product.id, 1)}
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedItems.length > 0 ? (
                <>
                  <div className="pxso-lines">
                    {selectedItems.map((entry) => (
                      <div key={entry.product.id} className="pxso-line">
                        <span>
                          {entry.product.name} × {bn(entry.qty)}
                        </span>
                        <b>{tk(entry.product.price * entry.qty)}</b>
                      </div>
                    ))}
                    <div className="pxso-line">
                      <span>মোট প্রোডাক্ট</span>
                      <b>{bn(totalItems)}টি</b>
                    </div>
                  </div>
                  <div className="pxso-grand">
                    <span>সর্বমোট</span>
                    <b>{tk(subtotal)}</b>
                  </div>
                </>
              ) : (
                <div className="pxso-empty-hint">
                  পছন্দের প্রোডাক্ট এখান থেকে <b>+ যোগ করুন</b> বাটনে ক্লিক করে সিলেক্ট করতে পারেন,
                  অথবা সরাসরি ডান পাশের ফর্ম পূরণ করে WhatsApp-এ কথা বলতে পারেন।
                </div>
              )}
            </aside>

            <form
              className="pxso-form"
              noValidate
              onSubmit={handleSubmit}
              onFocus={handleFormFocus}
            >
              <h3>ডেলিভারির তথ্য দিন</h3>
              <p className="pxso-form-sub">
                সব তথ্য হাতে লিখে পূরণ করুন। সাবমিট করলেই সরাসরি WhatsApp-এ চলে যাবেন।
              </p>

              <div className="pxso-fields">
                <div className={`pxso-field${errors.name ? ' err' : ''}`}>
                  <label htmlFor="pxso-name">
                    আপনার নাম <em>*</em>
                  </label>
                  <input
                    id="pxso-name"
                    ref={(el) => {
                      fieldRefs.current.name = el;
                    }}
                    type="text"
                    autoComplete="name"
                    placeholder="যেমন: রাকিব হাসান"
                    value={form.name}
                    onBlur={() => onFieldBlur('name')}
                    onChange={(e) => setField('name', e.target.value)}
                  />
                  <div className="pxso-msg">আপনার সম্পূর্ণ নাম লিখুন</div>
                </div>

                <div className={`pxso-field${errors.phone || isSpam ? ' err' : ''}`}>
                  <label htmlFor="pxso-phone">
                    মোবাইল নম্বর <em>*</em>
                  </label>
                  <div className="pxso-input-wrap">
                    <input
                      id="pxso-phone"
                      ref={(el) => {
                        fieldRefs.current.phone = el;
                      }}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      maxLength={14}
                      placeholder="01XXXXXXXXX"
                      value={form.phone}
                      onBlur={() => onFieldBlur('phone')}
                      onChange={(e) => setField('phone', e.target.value)}
                    />
                    {checkingSpam && (
                      <Loader2 className="w-4 h-4 animate-spin text-slate-500 absolute right-3.5 top-1/2 -translate-y-1/2" />
                    )}
                  </div>
                  <div className="pxso-msg">
                    {isSpam
                      ? SPAM_PHONE_MSG
                      : 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (01 দিয়ে শুরু)'}
                  </div>
                </div>

                <div className={`pxso-field${errors.district ? ' err' : ''}`}>
                  <label htmlFor="pxso-district">
                    জেলা <em>*</em>
                  </label>
                  <input
                    id="pxso-district"
                    ref={(el) => {
                      fieldRefs.current.district = el;
                    }}
                    type="text"
                    autoComplete="address-level2"
                    placeholder="যেমন: ঢাকা"
                    value={form.district}
                    onBlur={() => onFieldBlur('district')}
                    onChange={(e) => setField('district', e.target.value)}
                  />
                  <div className="pxso-msg">আপনার জেলার নাম লিখুন</div>
                </div>

                <div className={`pxso-field${errors.address ? ' err' : ''}`}>
                  <label htmlFor="pxso-address">
                    সম্পূর্ণ ঠিকানা <em>*</em>
                  </label>
                  <textarea
                    id="pxso-address"
                    ref={(el) => {
                      fieldRefs.current.address = el;
                    }}
                    autoComplete="street-address"
                    placeholder="বাসা/রোড, এলাকা, থানা"
                    value={form.address}
                    onBlur={() => onFieldBlur('address')}
                    onChange={(e) => setField('address', e.target.value)}
                  />
                  <div className="pxso-msg">সম্পূর্ণ ঠিকানা লিখুন (কমপক্ষে ৫ অক্ষর)</div>
                </div>
              </div>

              {isSpam ? (
                <button
                  type="submit"
                  disabled={checkingSpam}
                  className="pxso-btn pxso-btn-wa"
                >
                  <MessageCircle className="w-5 h-5" />
                  <span>WhatsApp-এ মেসেজ করুন</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || checkingSpam}
                  className="pxso-btn pxso-btn-primary"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>সাবমিট হচ্ছে...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-5 h-5" />
                      <span>Order Now</span>
                    </>
                  )}
                </button>
              )}

              {submitError && <div className="pxso-form-err">{submitError}</div>}

              {displayPhone && (
                <p className="pxso-form-foot">
                  অর্ডার করতে সমস্যা? কল বা WhatsApp করুন:{' '}
                  <a href={`tel:${displayPhone}`}>{displayPhone}</a>
                </p>
              )}
            </form>
          </div>
        </div>
      </main>

      <footer className="pxso-footer">
        <div className="pxso-container pxso-footer-inner">
          <b>{siteConfig.name}</b>
          {displayPhone && (
            <span>
              কল / WhatsApp: <a href={`tel:${displayPhone}`}>{displayPhone}</a>
            </span>
          )}
          <span>© {bn(new Date().getFullYear())} {siteConfig.name}. সর্বস্বত্ব সংরক্ষিত।</span>
        </div>
      </footer>

      <a
        className="pxso-wa-float"
        href={quickWaUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp-এ মেসেজ দিন"
      >
        <MessageCircle className="w-7 h-7" />
      </a>
    </div>
  );
};
