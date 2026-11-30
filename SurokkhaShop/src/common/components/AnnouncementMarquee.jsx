import React from 'react';
import { useStore, TRIAL_PACK_SLUG } from '../store/useStore';
import { useTranslation } from '../i18n/useTranslation';

const MEGA_COMBO_SLUG = 'ultimate-30';
const MEGA_COMBO_ID = '6ab8a664721c81cc89218856';
const MEGA_COMBO_DID = '3c9a5f2e8b1d704e';

// Finds the Ultimate 3-in-1 (30 Pcs) combo dynamically from the loaded catalog
const findUltimateCombo = (products) => {
  if (!products) return null;
  if (products[MEGA_COMBO_SLUG]) return products[MEGA_COMBO_SLUG];
  if (products[MEGA_COMBO_ID]) return products[MEGA_COMBO_ID];
  return Object.values(products).find((p) => {
    if (!p) return false;
    if (p.did === MEGA_COMBO_DID || p._id === MEGA_COMBO_ID || p.id === MEGA_COMBO_ID) return true;
    const text = `${p.slug || ''} ${p.name || ''}`.toLowerCase();
    return text.includes('3-in-1') && text.includes('30');
  }) || null;
};

// Scrolling offer ticker above the header. Pauses on hover; each message opens its product.
export default function AnnouncementMarquee() {
  const openProduct = useStore((state) => state.openProduct);
  const products = useStore((state) => state.products);
  const { isBn, formatPrice } = useTranslation();

  const trial = products[TRIAL_PACK_SLUG];
  const trialOnSale = Boolean(trial?.freeDelivery) && trial.isActive !== false && !trial.isOutOfStock &&
    trial.stockStatus !== 'outofstock' && trial.stockStatus !== 'out_of_stock' && trial.stockAmount !== 0;
  const trialPrice = trial ? Number(trial.offerPrice || trial.price || 0) : 0;

  const mega = findUltimateCombo(products);
  const megaKey = mega?.slug || MEGA_COMBO_SLUG;
  const megaOld = Number(mega?.regularPrice || mega?.price || 0);
  const megaOffer = Number(mega?.offerPrice || 0);
  const megaPrice = megaOffer > 0 && megaOffer < megaOld ? megaOffer : megaOld;
  const megaPct = megaOld > megaPrice && megaOld > 0 ? Math.round(((megaOld - megaPrice) / megaOld) * 100) : 0;

  const messages = [
    trialOnSale && {
      lead: isBn ? '🚚 ফ্রি ডেলিভারি!' : '🚚 Free Delivery!',
      text: isBn
        ? `সুরক্ষা ট্রায়াল প্যাক: ৬ ভ্যারিয়েন্টের ১২ পিস${trialPrice ? ` মাত্র ${formatPrice(trialPrice)}` : ''}, সাথে ফ্রি হোম ডেলিভারি`
        : `Surokkha Trial Pack: 12 pcs of 6 variants${trialPrice ? ` for ${formatPrice(trialPrice)}` : ''}, with free home delivery`,
      action: isBn ? 'অর্ডার করুন →' : 'Order now →',
      onClick: () => openProduct(TRIAL_PACK_SLUG),
    },
    megaPrice > 0 && {
      lead: megaPct > 0
        ? (isBn ? `🔥 ${megaPct}% ছাড়!` : `🔥 ${megaPct}% OFF!`)
        : (isBn ? '🔥 মেগা কম্বো!' : '🔥 Mega Combo!'),
      text: megaPct > 0
        ? (isBn
          ? `৩০ পিসের মেগা কম্বো, ৳${megaOld} এর বদলে মাত্র ৳${megaPrice}`
          : `30 piece Mega Combo, only ৳${megaPrice} instead of ৳${megaOld}`)
        : (isBn
          ? `৩০ পিসের মেগা কম্বো, মাত্র ৳${megaPrice}`
          : `30 piece Mega Combo, only ৳${megaPrice}`),
      action: isBn ? 'অফারটি দেখুন →' : 'See offer →',
      onClick: () => openProduct(megaKey),
    },
  ].filter(Boolean);

  if (messages.length === 0) return null;

  const renderSet = (hidden) => (
    <div className="flex items-center shrink-0" aria-hidden={hidden || undefined}>
      {messages.map((m, i) => (
        <button
          key={i}
          type="button"
          tabIndex={hidden ? -1 : undefined}
          onClick={m.onClick}
          className="flex items-center gap-2 pl-4 sm:pl-5 cursor-pointer hover:opacity-80 transition-opacity"
        >
          <span className="font-extrabold text-sm sm:text-[15px] text-[#b0213f]">{m.lead}</span>
          <span className="font-semibold text-sm sm:text-[15px] text-black">{m.text}</span>
          <span className="font-bold text-sm sm:text-[15px] text-[#b0213f] underline underline-offset-4">{m.action}</span>
          <span className="ml-4 sm:ml-5 w-1.5 h-1.5 rounded-full bg-[#b0213f] shrink-0" />
        </button>
      ))}
    </div>
  );

  return (
    <div className="bg-gradient-to-r from-[#fde8ec] via-[#fff5e6] to-[#fde8ec] text-black border-b border-rose-200 py-2 select-none overflow-hidden group">
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] items-center whitespace-nowrap">
        {renderSet(false)}
        {renderSet(true)}
      </div>
    </div>
  );
}
