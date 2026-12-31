import React, { useEffect, useMemo, useState } from 'react';
import { useStore } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';

const DEAL_PRODUCT_IDS = [
  'all-in-one-special',
  'ultimate-30',
  '30-pieces-combo-blue',
  '20-pcs-combo-mo-pink',
  '30-pcs-combo-mo-ultra-white',
  '6b1b132159fc7523987a3481',
  '6b1b13bd59fc7523987a35ac',
  '6b1b140259fc7523987a3641',
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

// Converts ASCII digits to Bengali numerals
const toBnDigits = (val) => String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

const DEAL_END_MS = new Date('2026-12-31T23:59:59+06:00').getTime();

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
    () => DEAL_PRODUCT_IDS.map((id) => resolveDealKey(products, id)).filter(Boolean).slice(0, 4),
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
  ];

  if (!isLoadingProducts && dealKeys.length === 0) return null;

  return (
    <section className="w-full py-6 sm:py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-center mb-5 sm:mb-6">
          <h2
            className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight text-center"
            style={{ fontFamily: "'Noto Sans Bengali', system-ui, sans-serif" }}
          >
            {isBn ? 'বেস্ট ডিল' : 'Best Deals'}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {isLoadingProducts && dealKeys.length === 0
            ? DEAL_PRODUCT_IDS.slice(0, 4).map((id) => <ProductCardSkeleton key={id} />)
            : dealKeys.map((key) => <ProductCard key={key} productKey={key} />)}
        </div>
      </div>
    </section>
  );
};

export default TodaysBestDealsSection;
