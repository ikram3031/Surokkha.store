import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { getSiteWhatsappUrl, getSiteTelUrl, getSitePhoneDisplay } from '../config/siteConfig';

export const WHATSAPP_NUMBER = `88${getSitePhoneDisplay()}`;
export const SUPPORT_CALL_NUMBER = `+88${getSitePhoneDisplay()}`;

// Opens native WhatsApp on mobile (bypassing Facebook IAB interstitial) with web fallback
const openWhatsAppDirect = (text) => {
  const encoded = encodeURIComponent(text);
  const webUrl = getSiteWhatsappUrl(text);
  const phoneDigits = `88${getSitePhoneDisplay()}`;
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (!isMobile) {
    const win = window.open(webUrl, '_blank', 'noopener,noreferrer');
    if (!win) window.location.href = webUrl;
    return webUrl;
  }
  const appUrl = `whatsapp://send?phone=${phoneDigits}&text=${encoded}`;
  window.location.href = appUrl;
  window.setTimeout(() => {
    if (!document.hidden) window.location.href = webUrl;
  }, 1400);
  return webUrl;
};

// Builds a clean pre-filled WhatsApp order message from checkout form and cart data
export const buildWhatsAppOrderMessage = ({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals, orderNumber = '' }) => {
  const addr = sameAsBilling ? shippingInfo : shippingAddress;
  const lines = [
    'অর্ডার কনফার্মেশন:',
    '',
  ];
  if (orderNumber) {
    lines.push(`অর্ডার নম্বর: ${orderNumber}`);
  }
  lines.push(
    `নাম: ${(addr.fullName || shippingInfo.fullName || '').trim()}`,
    `ফোন: ${(addr.phone || shippingInfo.phone || '').trim()}`,
  );
  if (shippingInfo.email?.trim()) {
    lines.push(`ইমেইল: ${shippingInfo.email.trim()}`);
  }
  const locationParts = [addr.address, addr.thana, addr.district].map((v) => String(v || '').trim()).filter(Boolean);
  if (locationParts.length > 0) {
    lines.push(`ঠিকানা: ${locationParts.join(', ')}`);
  }
  lines.push('', 'পণ্য:');
  Object.entries(cart || {}).forEach(([key, qty]) => {
    const numQty = Number(qty) || 0;
    if (numQty <= 0) return;
    const [slug, variantSize] = key.split(':::');
    const prod = products?.[slug];
    const name = prod?.name || slug;
    const label = variantSize ? `${name} (${variantSize})` : name;
    lines.push(`• ${label} × ${numQty}`);
  });
  const totalAmount = Math.round(Number(totals?.total ?? totals?.grandTotal ?? totals?.subtotal ?? 0));
  if (totalAmount > 0) {
    lines.push('', `সর্বমোট: ৳${totalAmount}`);
  }
  return lines.join('\n');
};

// Modal asking the customer to verify their order via WhatsApp or direct phone call (saves as Lead Order)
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
  onWhatsAppConfirm,
}) => {
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!open) return;
    setBusy(false);
    setErrMsg('');
  }, [open]);

  if (!open) return null;

  // Saves the order as a lead and redirects directly to WhatsApp with order details pre-filled
  const handleWhatsAppConfirm = async () => {
    if (busy) return;
    setBusy(true);
    setErrMsg('');
    try {
      let orderNumber = '';
      if (onWhatsAppConfirm) {
        const res = await onWhatsAppConfirm();
        if (!res?.success) {
          setBusy(false);
          return;
        }
        orderNumber = res.orderNumber || '';
      }
      const msg = buildWhatsAppOrderMessage({ shippingInfo, shippingAddress, sameAsBilling, cart, products, totals, orderNumber });
      openWhatsAppDirect(msg);
    } catch (err) {
      setErrMsg(err?.message || (isBn ? 'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Could not create order. Please try again.'));
      setBusy(false);
    }
  };

  // Saves the order as a lead and opens the phone dialer to confirm by call
  const handleCallConfirm = async () => {
    if (busy) return;
    setBusy(true);
    setErrMsg('');
    try {
      if (onWhatsAppConfirm) {
        const res = await onWhatsAppConfirm();
        if (!res?.success) {
          setBusy(false);
          return;
        }
      }
      window.location.href = getSiteTelUrl();
    } catch (err) {
      setErrMsg(err?.message || (isBn ? 'অর্ডার তৈরি করা যায়নি। আবার চেষ্টা করুন।' : 'Could not create order. Please try again.'));
      setBusy(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[2147483647] flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="Close"
          style={{ backgroundColor: 'rgba(220, 38, 38, 0.2)', color: '#dc2626' }}
          className="absolute right-3.5 top-3.5 flex h-8 w-8 items-center justify-center rounded-full font-bold transition hover:opacity-85 cursor-pointer"
        >
          ✕
        </button>

        <h3 className="pr-8 text-lg font-bold text-slate-900">
          {isBn ? 'অর্ডার ভেরিফাই করুন' : 'Verify Your Order'}
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          {isBn
            ? 'অর্ডার কনফার্ম করতে নিচের WhatsApp বা কল বাটনে ক্লিক করুন।'
            : 'Confirm your order via WhatsApp or phone call below.'}
        </p>

        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={handleWhatsAppConfirm}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#25D366] px-4 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#1fb858] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <svg className="h-5 w-5 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            <span>{busy ? (isBn ? 'অপেক্ষা করুন...' : 'Processing...') : (isBn ? 'WhatsApp দিয়ে কনফার্ম করুন' : 'Confirm via WhatsApp')}</span>
          </button>

          <button
            type="button"
            onClick={handleCallConfirm}
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-3.5 text-sm font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
            </svg>
            <span>{isBn ? `কল করে কনফার্ম করুন (${getSitePhoneDisplay()})` : `Confirm via Call (${getSitePhoneDisplay()})`}</span>
          </button>

          {errMsg && <p className="text-xs font-medium text-red-600">{errMsg}</p>}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default OrderVerifyModal;
