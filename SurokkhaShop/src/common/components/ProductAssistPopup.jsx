import React, { useState, useEffect, useRef } from 'react';
import { getSiteWhatsappUrl } from '../config/siteConfig';

// Delayed product assistance pill at 3s and auto-open chat popup at 10s for single product pages
const ProductAssistPopup = ({ productName, isBn = true }) => {
  const [isPillVisible, setIsPillVisible] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const userInteractedRef = useRef(false);

  useEffect(() => {
    setIsPillVisible(false);
    setIsOpen(false);
    userInteractedRef.current = false;

    const pillTimer = setTimeout(() => {
      setIsPillVisible(true);
    }, 5500);

    const openTimer = setTimeout(() => {
      if (!userInteractedRef.current) {
        setIsPillVisible(true);
        setIsOpen(true);
      }
    }, 10000);

    return () => {
      clearTimeout(pillTimer);
      clearTimeout(openTimer);
    };
  }, [productName]);

  const cleanName = (productName || '').trim() || (isBn ? 'এই প্রোডাক্টটি' : 'this product');

  const quickPrompts = isBn
    ? [
        {
          id: 'how-it-works',
          label: 'কোনটা কীভাবে কাজ করে?',
          message: `হ্যালো, "${cleanName}" কীভাবে কাজ করে এবং বিস্তারিত জানতে চাই।`
        },
        {
          id: 'authenticity',
          label: 'বিস্তারিত ও অথেনটিসিটি জানতে চাই',
          message: `হ্যালো, "${cleanName}" সম্পর্কে বিস্তারিত ও অথেনটিসিটি জানতে চাই।`
        },
        {
          id: 'order-help',
          label: 'অর্ডার করতে সাহায্য চাই',
          message: `হ্যালো, আমি "${cleanName}" অর্ডার করতে চাই, একটু সাহায্য করবেন?`
        }
      ]
    : [
        {
          id: 'how-it-works',
          label: 'How does it work?',
          message: `Hello, I want to know how "${cleanName}" works and get more details.`
        },
        {
          id: 'authenticity',
          label: 'Product details & authenticity',
          message: `Hello, I want to know full details and authenticity for "${cleanName}".`
        },
        {
          id: 'order-help',
          label: 'Need help ordering',
          message: `Hello, I need help ordering "${cleanName}".`
        }
      ];

  const defaultMessage = isBn
    ? `হ্যালো, আমি "${cleanName}" সম্পর্কে বিস্তারিত জানতে চাই।`
    : `Hello, I want to know more details about "${cleanName}".`;

  const bengaliFont = { fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" };

  const handleOpen = () => {
    userInteractedRef.current = true;
    setIsOpen(true);
  };

  const handleClose = () => {
    userInteractedRef.current = true;
    setIsOpen(false);
    setIsPillVisible(true);
  };

  if (!isPillVisible && !isOpen) {
    return null;
  }

  if (!isOpen) {
    return (
      <div
        className="fixed right-3 sm:right-5 bottom-20 md:bottom-6 z-50 animate-in fade-in slide-in-from-bottom-3 duration-300"
        style={isBn ? bengaliFont : undefined}
      >
        <button
          type="button"
          onClick={handleOpen}
          className="flex items-center gap-2 bg-[#E11D48] hover:bg-[#BE123C] text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-full shadow-xl border border-rose-300/30 cursor-pointer transition-transform hover:scale-105"
        >
          <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
          <span>{isBn ? 'প্রোডাক্ট নিয়ে প্রশ্ন?' : 'Product Question?'}</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4 sm:items-end sm:justify-end sm:p-6"
      onClick={handleClose}
      style={isBn ? bengaliFont : undefined}
    >
      <div
        className="w-full max-w-[340px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isBn ? 'প্রোডাক্ট সহায়তা' : 'Product Assistance'}
      >
        <div className="bg-[#110d0f] text-white px-4 py-3 flex items-center justify-between gap-2 border-b border-rose-500/20">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#25D366] opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#25D366]" />
            </span>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold leading-tight truncate">
                Live Chat
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="w-8 h-8 shrink-0 rounded-full bg-white hover:bg-slate-100 text-red-600 hover:text-red-700 border border-slate-300 shadow-[inset_0_2px_5px_rgba(0,0,0,0.22)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.75" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3 bg-[#faf9fa]">
          <div className="bg-white border border-slate-200/90 rounded-xl rounded-tl-xs p-3 shadow-2xs">
            <p className="text-xs sm:text-[13px] text-slate-800 leading-relaxed font-medium">
              {isBn
                ? 'প্রোডাক্ট নিয়ে কনফিউজড? বুঝতে পারছেন না কোনটা কীভাবে কাজ করে? বিস্তারিত বা অথেনটিসিটি জানতে আমাদের হোয়াটসঅ্যাপে মেসেজ করুন।'
                : 'Confused about this product or how it works? Message us on WhatsApp for full details and authenticity info.'}
            </p>
          </div>

          <div className="space-y-1.5">
            {quickPrompts.map((item) => (
              <a
                key={item.id}
                href={getSiteWhatsappUrl(item.message)}
                target="_blank"
                rel="noopener noreferrer"
                className="block w-full text-left text-xs font-semibold text-slate-700 hover:text-[#110d0f] bg-white hover:bg-emerald-50 border border-slate-200 hover:border-emerald-400 rounded-lg px-3 py-2 transition-colors"
              >
                → {item.label}
              </a>
            ))}
          </div>

          <a
            href={getSiteWhatsappUrl(defaultMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1fb858] text-[#110d0f] font-bold text-xs sm:text-sm py-2.5 px-4 rounded-xl shadow-sm transition-colors"
          >
            <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
            </svg>
            <span>{isBn ? 'হোয়াটসঅ্যাপে মেসেজ করুন' : 'Message on WhatsApp'}</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export default ProductAssistPopup;
