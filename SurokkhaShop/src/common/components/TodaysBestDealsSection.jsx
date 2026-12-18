import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';

const DEAL_PRODUCT_IDS = [
  'all-in-one-special',
  'ultimate-30',
  '30-pieces-combo-blue',
  'care-bundle',
  '6b1b132159fc7523987a3481',
  '6b1b13bd59fc7523987a35ac',
  '6b1b140259fc7523987a3641',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

// Converts ASCII digits to Bengali numerals
const toBnDigits = (val) => String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const DEAL_END_MS = new Date('2026-12-18T23:59:59+06:00').getTime();

const getSecondsUntilDealEnd = () => Math.max(0, Math.floor((DEAL_END_MS - Date.now()) / 1000));

const resolveDealKey = (products, targetId) => {
  if (!products || !targetId) return null;
  if (products[targetId]) return targetId;
  const entry = Object.entries(products).find(([, prod]) => {
    if (!prod) return false;
    return (
      String(prod.id || '') === targetId ||
      String(prod._id || '') === targetId ||
      String(prod.did || '') === targetId ||
      String(prod.slug || '') === targetId
    );
  });
  return entry ? entry[0] : null;
};

const TodaysBestDealsSection = () => {
  const products = useStore((state) => state.products);
  const isLoadingProducts = useStore((state) => state.isLoadingProducts);
  const { isBn } = useTranslation();
  const [secondsLeft, setSecondsLeft] = useState(getSecondsUntilDealEnd);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft(getSecondsUntilDealEnd());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const dealKeys = useMemo(
    () => DEAL_PRODUCT_IDS.map((id) => resolveDealKey(products, id)).filter(Boolean),
    [products]
  );

  const days = String(Math.floor(secondsLeft / 86400)).padStart(2, '0');
  const hours = String(Math.floor((secondsLeft % 86400) / 3600)).padStart(2, '0');
  const minutes = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const seconds = String(secondsLeft % 60).padStart(2, '0');

  const timeParts = [
    { value: isBn ? toBnDigits(days) : days, label: isBn ? 'দিন' : 'Day' },
    { value: isBn ? toBnDigits(hours) : hours, label: isBn ? 'ঘণ্টা' : 'Hr' },
    { value: isBn ? toBnDigits(minutes) : minutes, label: isBn ? 'মিনিট' : 'Min' },
    { value: isBn ? toBnDigits(seconds) : seconds, label: isBn ? 'সেকেন্ড' : 'Sec' },
  ];

  if (!isLoadingProducts && dealKeys.length === 0) return null;

  return (
    <section className="w-full py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="mb-4 sm:mb-5 flex items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-center text-xs sm:text-sm font-extrabold text-emerald-900 shadow-2xs"
          style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
        >
          <span className="text-base">🚚</span>
          <span>
            {isBn
              ? '১,০০০ টাকার উপরে যেকোনো অর্ডারে পাচ্ছেন ফ্রি হোম ডেলিভারি'
              : 'Free Home Delivery on Any Order Over ৳1,000'}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4 mb-5 sm:mb-6">
          <h2
            className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight"
            style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
          >
            {isBn ? 'বেস্ট ডিল' : 'Best Deals'}
          </h2>

          <div className="flex items-center gap-2 sm:gap-2.5 self-start sm:self-auto" aria-live="off">
            <span
              className="text-xs sm:text-sm font-semibold text-rose-700"
              style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
            >
              {isBn ? '১৮ ডিসেম্বর পর্যন্ত:' : 'Ends Dec 18:'}
            </span>
            <div className="flex items-center gap-1 sm:gap-1.5">
              {timeParts.map((part, idx) => (
                <React.Fragment key={part.label}>
                  {idx > 0 && (
                    <span className="text-base font-extrabold text-rose-600">:</span>
                  )}
                  <div className="flex flex-col items-center justify-center min-w-[2.6rem] sm:min-w-[3.25rem] px-1.5 sm:px-2 py-1 rounded-xl bg-[#1c1416] border border-rose-500/30 text-white">
                    <span
                      className="text-sm sm:text-base font-extrabold leading-tight"
                      style={{
                        fontFamily: "'Noto Sans Bengali', system-ui, sans-serif",
                        fontVariantNumeric: 'lining-nums tabular-nums',
                      }}
                    >
                      {part.value}
                    </span>
                    <span
                      className="text-[10px] text-rose-200 leading-none mt-0.5"
                      style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
                    >
                      {part.label}
                    </span>
                  </div>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-6">
          {isLoadingProducts && dealKeys.length === 0
            ? DEAL_PRODUCT_IDS.map((id) => <ProductCardSkeleton key={id} />)
            : dealKeys.map((key) => <ProductCard key={key} productKey={key} />)}
        </div>
      </div>
    </section>
  );
};

export default TodaysBestDealsSection;
