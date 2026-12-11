import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { forgotPassword, verifyEmail } from '../utils/customerAuth';

export const WHATSAPP_NUMBER = '8801600905774';

// Converts Bangla digits to English digits for OTP parsing
const toEnDigits = (str) => String(str || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));

// Builds a clean pre-filled WhatsApp order message from checkout form and cart data
export const buildWhatsAppOrderMessage = ({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals, orderNumber = '' }) => {
  const addr = sameAsBilling ? shippingInfo : shippingAddress;
  const lines = [
    'Hello Surokkha, I want to confirm my order:',
    '',
  ];
  if (orderNumber) {
    lines.push(`Order ID: ${orderNumber}`);
  }
  lines.push(
    `Name: ${(addr.fullName || shippingInfo.fullName || '').trim()}`,
    `Phone: ${(addr.phone || shippingInfo.phone || '').trim()}`,
  );
  if (shippingInfo.email?.trim()) {
    lines.push(`Email: ${shippingInfo.email.trim()}`);
  }
  const locationParts = [addr.address, addr.thana, addr.district].map((v) => String(v || '').trim()).filter(Boolean);
  if (locationParts.length > 0) {
    lines.push(`Address: ${locationParts.join(', ')}`);
  }
  lines.push('', 'Items:');
  Object.entries(cart || {}).forEach(([key, qty]) => {
    const numQty = Number(qty) || 0;
    if (numQty <= 0) return;
    const [slug, variantSize] = key.split(':::');
    const prod = products?.[slug];
    const name = prod?.name || slug;
    const label = variantSize ? `${name} (${variantSize})` : name;
    lines.push(`- ${label} x ${numQty}`);
  });
  const totalAmount = Math.round(Number(totals?.total ?? totals?.grandTotal ?? totals?.subtotal ?? 0));
  if (totalAmount > 0) {
    lines.push('', `Total Payable: BDT ${totalAmount}`);
  }
  return lines.join('\n');
};

// Modal asking the customer to verify their order via WhatsApp redirect or Email OTP before submitting
const OrderVerifyModal = ({
  open,
  isBn,
  shippingInfo,
  shippingAddress,
  sameAsBilling,
  cart,
  products,
  totals,
  onClose,
  onEmailVerified,
  onWhatsAppConfirm,
}) => {
  const [mode, setMode] = useState('choose');
  const [emailInput, setEmailInput] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setMode('choose');
    setEmailInput((shippingInfo?.email || '').trim());
    setOtpCode('');
    setBusy(false);
    setErrMsg('');
    setInfoMsg('');
  }, [open, shippingInfo?.email]);

  if (!open) return null;

  // Creates the pending order as a lead and opens WhatsApp with the generated Order ID pre-filled
  const handleWhatsAppRedirect = async () => {
    if (busy) return;
    setBusy(true);
    setErrMsg('');
    const waTab = window.open('', '_blank', 'noopener,noreferrer');
    try {
      let orderNumber = '';
      if (onWhatsAppConfirm) {
        const res = await onWhatsAppConfirm();
        if (!res?.success) {
          if (waTab && !waTab.closed) waTab.close();
          setBusy(false);
          return;
        }
        orderNumber = res.orderNumber || '';
      }
      const msg = buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals, orderNumber });
      const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
      if (waTab && !waTab.closed) {
        waTab.location.href = url;
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      if (waTab && !waTab.closed) waTab.close();
      setErrMsg(err?.message || (isBn ? 'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Could not create order. Please try again.'));
      setBusy(false);
    }
  };

  // Sends a 6-digit verification OTP to the customer's confirmed email address
  const handleSendOtp = async () => {
    const cleanEmail = emailInput.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrMsg(isBn ? 'অনুগ্রহ করে একটি সঠিক ইমেইল ঠিকানা দিন।' : 'Please enter a valid email address.');
      return;
    }
    setBusy(true);
    setErrMsg('');
    setInfoMsg('');
    try {
      await forgotPassword(cleanEmail, 'membership');
      setMode('otp');
      setInfoMsg(isBn ? `${cleanEmail}-এ ৬ ডিজিটের ওটিপি পাঠানো হয়েছে।` : `A 6-digit OTP has been sent to ${cleanEmail}.`);
    } catch (err) {
      setErrMsg(err?.message || (isBn ? 'ওটিপি পাঠানো যায়নি। আবার চেষ্টা করুন।' : 'Could not send OTP. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  // Verifies the 6-digit email OTP, enrolls the customer as a member, and proceeds to place the order
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = toEnDigits(otpCode).replace(/\D/g, '');
    const cleanEmail = emailInput.trim().toLowerCase();
    if (cleanOtp.length !== 6) {
      setErrMsg(isBn ? 'অনুগ্রহ করে ৬ ডিজিটের ওটিপি কোডটি দিন।' : 'Please enter the 6-digit OTP code.');
      return;
    }
    setBusy(true);
    setErrMsg('');
    try {
      await verifyEmail({ email: cleanEmail, otp: cleanOtp });
      onEmailVerified(cleanEmail);
    } catch (err) {
      setErrMsg(err?.message || (isBn ? 'ওটিপি কোডটি সঠিক নয় বা মেয়াদ শেষ হয়ে গেছে।' : 'Invalid or expired OTP code.'));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/75 px-4 backdrop-blur-xs">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
        >
          ✕
        </button>

        <h3 className="pr-8 text-lg font-bold text-slate-900">
          {isBn ? 'অর্ডার ভেরিফিকেশন মেথড বেছে নিন' : 'Choose Order Verification Method'}
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          {isBn
            ? 'ফেক অর্ডার প্রতিরোধে অর্ডার কনফার্ম করার আগে নিচের যেকোনো একটি মাধ্যমে ভেরিফাই করুন।'
            : 'Please verify your order using one of the methods below to confirm.'}
        </p>

        {mode === 'choose' && (
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={handleWhatsAppRedirect}
              disabled={busy}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-4 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#1fb858] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <svg className="h-5 w-5 fill-current shrink-0" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
              <span>{busy ? (isBn ? 'অপেক্ষা করুন...' : 'Processing...') : (isBn ? 'WhatsApp দিয়ে অর্ডার কনফার্ম করুন' : 'Confirm Order via WhatsApp')}</span>
            </button>
            {errMsg && <p className="text-xs font-medium text-red-600">{errMsg}</p>}

            <button
              type="button"
              onClick={() => {
                setErrMsg('');
                setInfoMsg('');
                setMode('email');
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>{isBn ? 'ইমেইল ওটিপি (OTP) দিয়ে কনফার্ম করুন' : 'Confirm via Email OTP'}</span>
            </button>
          </div>
        )}

        {mode === 'email' && (
          <div className="mt-5 space-y-3">
            <label className="block text-xs font-semibold text-slate-700">
              {isBn ? 'এটা কি আপনার সঠিক ইমেইল? ভুল হলে ঠিক করে নিন:' : 'Is this your correct email? Edit if needed:'}
            </label>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            {errMsg && <p className="text-xs font-medium text-red-600">{errMsg}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMode('choose')}
                disabled={busy}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {isBn ? 'পিছনে' : 'Back'}
              </button>
              <button
                type="button"
                onClick={handleSendOtp}
                disabled={busy}
                className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busy ? (isBn ? 'পাঠানো হচ্ছে...' : 'Sending...') : (isBn ? 'ওটিপি পাঠান' : 'Send OTP')}
              </button>
            </div>
          </div>
        )}

        {mode === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-3">
            {infoMsg && <p className="text-xs font-medium text-emerald-700">{infoMsg}</p>}
            <label className="block text-xs font-semibold text-slate-700">
              {isBn ? 'আপনার ইমেইলে পাঠানো ৬ ডিজিটের কোডটি দিন:' : 'Enter the 6-digit code sent to your email:'}
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value)}
              placeholder="123456"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-center text-lg font-bold tracking-[0.35em] text-slate-900 focus:border-slate-900 focus:outline-none"
            />
            {errMsg && <p className="text-xs font-medium text-red-600">{errMsg}</p>}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setMode('email')}
                disabled={busy}
                className="rounded-xl border border-slate-300 px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {isBn ? 'ইমেইল বদলান' : 'Change Email'}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="flex-1 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {busy ? (isBn ? 'যাচাই হচ্ছে...' : 'Verifying...') : (isBn ? 'ভেরিফাই ও অর্ডার কনফার্ম' : 'Verify & Confirm Order')}
              </button>
            </div>
            <button
              type="button"
              onClick={handleSendOtp}
              disabled={busy}
              className="w-full pt-1 text-center text-xs font-semibold text-slate-600 underline hover:text-slate-900"
            >
              {isBn ? 'কোড আসেনি? আবার পাঠান' : 'Did not receive code? Resend'}
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};

export default OrderVerifyModal;
