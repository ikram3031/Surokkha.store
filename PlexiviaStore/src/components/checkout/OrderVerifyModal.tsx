import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Mail, Loader2 } from 'lucide-react';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { API_BASE_URL } from '../../services/api';
import { CartItem } from '../../types';

interface OrderVerifyModalProps {
  open: boolean;
  customer: {
    fullName: string;
    phone: string;
    email: string;
    address: string;
    district: string;
    postalCode: string;
  };
  cart: CartItem[];
  total: number;
  onClose: () => void;
  onEmailVerified: (verifiedEmail: string) => void;
}

// Converts Bangla digits to English digits
const toEnDigits = (str: string): string =>
  String(str || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

// Builds a pre-filled WhatsApp order confirmation message
const buildWhatsAppOrderMessage = (
  customer: OrderVerifyModalProps['customer'],
  cart: CartItem[],
  total: number,
  brandName: string
): string => {
  const lines = [
    `Hello ${brandName}, I want to confirm my order:`,
    '',
    `Name: ${customer.fullName.trim()}`,
    `Phone: ${customer.phone.trim()}`,
  ];
  if (customer.email.trim()) {
    lines.push(`Email: ${customer.email.trim()}`);
  }
  const locationParts = [customer.address, customer.district, customer.postalCode]
    .map((v) => v.trim())
    .filter(Boolean);
  if (locationParts.length > 0) {
    lines.push(`Address: ${locationParts.join(', ')}`);
  }
  lines.push('', 'Items:');
  cart.forEach((item) => {
    lines.push(`- ${item.product.name} x ${item.quantity}`);
  });
  if (total > 0) {
    lines.push('', `Total Payable: BDT ${Math.round(total)}`);
  }
  return lines.join('\n');
};

// Opens native WhatsApp app directly on mobile & Meta In-App Browser without WhatsApp Web popup
const openWhatsAppNative = (phone: string, message: string): void => {
  const cleanPhone = phone.replace(/\D/g, '');
  const encoded = encodeURIComponent(message);
  const webFallback = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encoded}`;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);

  if (isAndroid) {
    const intentUrl = `intent://send/?phone=${cleanPhone}&text=${encoded}#Intent;scheme=whatsapp;package=com.whatsapp;S.browser_fallback_url=${encodeURIComponent(webFallback)};end`;
    window.location.href = intentUrl;
    return;
  }

  if (isIOS) {
    window.location.href = `whatsapp://send?phone=${cleanPhone}&text=${encoded}`;
    window.setTimeout(() => {
      if (!document.hidden) {
        window.location.href = webFallback;
      }
    }, 1500);
    return;
  }

  window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, '_blank', 'noopener,noreferrer');
};

// Modal asking the customer to confirm via native WhatsApp or Email OTP before placing the order
export const OrderVerifyModal: React.FC<OrderVerifyModalProps> = ({
  open,
  customer,
  cart,
  total,
  onClose,
  onEmailVerified,
}) => {
  const { siteConfig } = useSiteConfig();
  const [mode, setMode] = useState<'choose' | 'email' | 'otp'>('choose');
  const [emailInput, setEmailInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode('choose');
    setEmailInput((customer.email || '').trim());
    setOtpCode('');
    setBusy(false);
    setErrMsg('');
    setInfoMsg('');
  }, [open, customer.email]);

  if (!open) return null;

  // Launches native WhatsApp app with pre-filled order details
  const handleWhatsAppRedirect = () => {
    const msg = buildWhatsAppOrderMessage(customer, cart, total, siteConfig.name);
    openWhatsAppNative(siteConfig.contact.whatsappNumber, msg);
  };

  // Sends a 6-digit verification OTP to the customer's email address
  const handleSendOtp = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrMsg('Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setErrMsg('');
    setInfoMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/customer-auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, purpose: 'membership' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.message || 'Could not send OTP. Please try again.');
      }
      setMode('otp');
      setInfoMsg(`A 6-digit OTP has been sent to ${cleanEmail}.`);
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : 'Could not send OTP. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  // Verifies the 6-digit OTP and proceeds to place the order
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOtp = toEnDigits(otpCode).replace(/\D/g, '');
    const cleanEmail = emailInput.trim().toLowerCase();
    if (cleanOtp.length !== 6) {
      setErrMsg('Please enter the 6-digit OTP code.');
      return;
    }
    setBusy(true);
    setErrMsg('');
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/customer-auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp: cleanOtp }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json.message || 'Invalid or expired OTP code.');
      }
      onEmailVerified(cleanEmail);
    } catch (err: unknown) {
      setErrMsg(err instanceof Error ? err.message : 'Invalid or expired OTP code.');
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl bg-plexivia-surface border border-plexivia-border p-6 text-left shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#DC143C] hover:bg-[#B91C1C] text-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h3 className="pr-8 text-lg font-bold text-plexivia-white">
          Choose Order Verification Method
        </h3>
        <p className="mt-1 text-xs text-plexivia-muted">
          To prevent fake orders, please verify your order using one of the methods below.
        </p>

        {mode === 'choose' && (
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={handleWhatsAppRedirect}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-4 py-3.5 text-sm font-bold text-plexivia-dark shadow-md hover:bg-[#20bd5a] transition-colors cursor-pointer"
            >
              <span>Confirm Order via WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrMsg('');
                setMode('email');
              }}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-plexivia-card border border-plexivia-cyan/50 px-4 py-3.5 text-sm font-bold text-plexivia-white hover:border-plexivia-cyan transition-colors cursor-pointer"
            >
              <Mail className="w-4 h-4 text-plexivia-cyan" />
              <span>Verify via Email OTP</span>
            </button>
          </div>
        )}

        {mode === 'email' && (
          <div className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                Email Address <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder="you@example.com"
                className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-sm text-plexivia-white"
              />
            </div>

            {errMsg && <p className="text-xs text-red-400">{errMsg}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('choose')}
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-plexivia-card border border-plexivia-border text-xs font-semibold text-plexivia-muted hover:text-plexivia-white cursor-pointer"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={busy}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Send 6-Digit OTP</span>
              </button>
            </div>
          </div>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            {infoMsg && <p className="text-xs text-plexivia-green">{infoMsg}</p>}
            <div>
              <label className="block text-xs font-semibold text-plexivia-muted mb-1">
                Enter 6-Digit OTP <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value)}
                placeholder="123456"
                className="w-full bg-plexivia-card border border-plexivia-border-light focus:border-plexivia-cyan focus:outline-none rounded-xl px-3.5 py-2.5 text-center text-lg font-mono tracking-[0.35em] text-plexivia-white"
              />
            </div>

            {errMsg && <p className="text-xs text-red-400">{errMsg}</p>}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('email')}
                disabled={busy}
                className="px-4 py-2.5 rounded-xl bg-plexivia-card border border-plexivia-border text-xs font-semibold text-plexivia-muted hover:text-plexivia-white cursor-pointer"
              >
                Change Email
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-plexivia-green hover:bg-plexivia-cyan text-plexivia-dark font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Verify & Place Order</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};
