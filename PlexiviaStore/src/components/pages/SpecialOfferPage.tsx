import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import {
  apiCheckLeadSpam,
  apiSubmitSpecialOfferLead,
  apiTrackSpecialOfferInitiateCheckout,
} from '../../services/api';
import {
  getTrackingMeta,
  trackLead,
  trackSpecialOfferInitiateCheckout,
} from '../../utils/analytics';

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

// Builds a unique session identifier for lead tracking and deduplication
const createLeadSessionId = (): string => {
  return `so_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
};

// Renders the dynamic multi-tenant /special-offer lead capture form with spam-aware WhatsApp routing
export const SpecialOfferPage: React.FC = () => {
  const { siteConfig } = useSiteConfig();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('');

  const [isSpam, setIsSpam] = useState(false);
  const [checkingSpam, setCheckingSpam] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [whatsappRedirectUrl, setWhatsappRedirectUrl] = useState('');

  const sessionIdRef = useRef<string>(createLeadSessionId());
  const lastCheckedPhoneRef = useRef<string>('');
  const initiateCheckoutSentRef = useRef<boolean>(false);

  // Fires InitiateCheckout once when the visitor starts filling the form
  const handleFormStart = () => {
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

  // Builds the tenant WhatsApp deep-link containing the customer's submitted details
  const buildWhatsAppUrl = (cleanPhone: string): string => {
    const digits = (siteConfig.contact.whatsappNumber || siteConfig.contact.phone || '').replace(
      /[^\d]/g,
      ''
    );
    const lines = [
      `Special Offer Inquiry — ${siteConfig.name}`,
      `Name: ${fullName.trim()}`,
      `Phone: ${cleanPhone}`,
      `Address: ${address.trim()}`,
      `District: ${district.trim()}`,
    ];
    return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
  };

  useEffect(() => {
    const cleanPhone = normalizeBdPhone(phone);
    if (!isValidBdPhone(cleanPhone)) {
      setIsSpam(false);
      setCheckingSpam(false);
      lastCheckedPhoneRef.current = '';
      return;
    }
    if (lastCheckedPhoneRef.current === cleanPhone) {
      return;
    }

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
  }, [phone]);

  // Validates all four mandatory manual inputs before submission or WhatsApp redirect
  const validateFields = (): string | null => {
    if (!fullName.trim()) return 'Please enter your full name.';
    if (!isValidBdPhone(phone)) {
      return 'Please enter a valid 11-digit Bangladeshi phone number (e.g., 017XXXXXXXX).';
    }
    if (!address.trim()) return 'Please enter your full address.';
    if (!district.trim()) return 'Please enter your district.';
    return null;
  };

  // Handles form submit: spam numbers redirect directly to WhatsApp without saving a lead
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const validationError = validateFields();
    if (validationError) {
      setError(validationError);
      return;
    }

    const cleanPhone = normalizeBdPhone(phone);
    const waUrl = buildWhatsAppUrl(cleanPhone);

    if (isSpam) {
      setWhatsappRedirectUrl(waUrl);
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
        fullName: fullName.trim(),
        phone: cleanPhone,
        address: address.trim(),
        district: district.trim(),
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
        setWhatsappRedirectUrl(waUrl);
        window.location.href = waUrl;
        return;
      }

      trackLead(eventId, {
        content_name: `${siteConfig.name} Special Offer`,
      });

      setWhatsappRedirectUrl(waUrl);
      setSubmitted(true);
      window.location.href = waUrl;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full min-h-[70vh] bg-[var(--color-plexivia-surface)] py-6 sm:py-10 px-4">
      <div className="max-w-lg mx-auto">
        <div className="bg-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] rounded-3xl p-5 sm:p-7 shadow-2xl">
          <div className="text-center mb-5">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--color-plexivia-cyan)]/15 border border-[var(--color-plexivia-cyan)]/30 text-[var(--color-plexivia-cyan)] text-[11px] font-bold uppercase tracking-wider mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Special Offer</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[var(--color-plexivia-white)] tracking-tight">
              {siteConfig.name}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--color-plexivia-muted)] mt-2">
              Fill in your details below to claim your special offer on WhatsApp.
            </p>
          </div>

          {submitted ? (
            <div className="text-center py-6 space-y-5">
              <div className="w-14 h-14 rounded-full bg-[#25D366]/15 border border-[#25D366]/40 text-[#25D366] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--color-plexivia-white)]">
                  Request Received
                </h2>
                <p className="text-xs sm:text-sm text-[var(--color-plexivia-muted)] mt-1">
                  Redirecting you to WhatsApp to confirm your details...
                </p>
              </div>
              {whatsappRedirectUrl && (
                <a
                  href={whatsappRedirectUrl}
                  className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-black font-bold text-sm transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Continue on WhatsApp</span>
                </a>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} onFocus={handleFormStart} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="special-offer-name"
                  className="block text-xs font-semibold text-[var(--color-plexivia-white)] mb-1.5"
                >
                  Full Name <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--color-plexivia-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="special-offer-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none text-sm text-[var(--color-plexivia-white)] placeholder:text-[var(--color-plexivia-muted)]/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="special-offer-phone"
                  className="block text-xs font-semibold text-[var(--color-plexivia-white)] mb-1.5"
                >
                  Phone Number <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[var(--color-plexivia-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="special-offer-phone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="01XXXXXXXXX"
                    autoComplete="tel"
                    className="w-full pl-10 pr-10 py-3 rounded-xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none text-sm text-[var(--color-plexivia-white)] placeholder:text-[var(--color-plexivia-muted)]/60 transition-colors"
                  />
                  {checkingSpam && (
                    <Loader2 className="w-4 h-4 text-[var(--color-plexivia-cyan)] animate-spin absolute right-3.5 top-1/2 -translate-y-1/2" />
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="special-offer-address"
                  className="block text-xs font-semibold text-[var(--color-plexivia-white)] mb-1.5"
                >
                  Full Address <span className="text-red-400">*</span>
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[var(--color-plexivia-muted)] absolute left-3.5 top-3.5 pointer-events-none" />
                  <textarea
                    id="special-offer-address"
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="House, road, area"
                    autoComplete="street-address"
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none text-sm text-[var(--color-plexivia-white)] placeholder:text-[var(--color-plexivia-muted)]/60 transition-colors resize-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="special-offer-district"
                  className="block text-xs font-semibold text-[var(--color-plexivia-white)] mb-1.5"
                >
                  District <span className="text-red-400">*</span>
                </label>
                <input
                  id="special-offer-district"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => {
                    setDistrict(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter your district"
                  autoComplete="address-level2"
                  className="w-full px-4 py-3 rounded-xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] focus:border-[var(--color-plexivia-cyan)] focus:outline-none text-sm text-[var(--color-plexivia-white)] placeholder:text-[var(--color-plexivia-muted)]/60 transition-colors"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-xl bg-white border border-red-300 text-red-600 text-xs font-semibold flex items-center gap-2 shadow-sm"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>
              )}

              {isSpam ? (
                <button
                  type="submit"
                  disabled={checkingSpam}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-black font-bold text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(37,211,102,0.3)] transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Message on WhatsApp</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting || checkingSpam}
                  className="w-full py-3.5 px-6 rounded-xl bg-[var(--color-plexivia-cyan)] hover:bg-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99] disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Submit & Continue to WhatsApp</span>
                    </>
                  )}
                </button>
              )}

              <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-[var(--color-plexivia-muted)]">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--color-plexivia-cyan)]" />
                <span>Your information is kept private and secure.</span>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
