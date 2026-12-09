import React from 'react';

const PROMO_ITEMS = [
  'Free nationwide shipping on orders over ৳ 2,000',
  'Use code PLEXIVIA10 for 10% off your first order',
  'New arrivals in Bags, Wallets, Keychains & T-Shirts now in stock',
  '7-day hassle-free exchange guarantee across all items',
];

export const AnnouncementBar: React.FC = () => {
  return (
    <div className="w-full bg-[#070E10] border-b border-[#1E373D] text-[#94AFB5] text-[11px] sm:text-xs py-2 overflow-hidden">
      <div className="animate-marquee flex items-center whitespace-nowrap">
        {[0, 1].map((dupIndex) => (
          <div key={dupIndex} className="flex items-center gap-8 pr-8" aria-hidden={dupIndex === 1}>
            {PROMO_ITEMS.map((item, idx) => (
              <React.Fragment key={`${dupIndex}-${idx}`}>
                <span className="font-medium tracking-wide text-[#F5F7F7]/90">
                  {item}
                </span>
                <span className="text-[#58C1C3] font-bold" aria-hidden="true">
                  •
                </span>
              </React.Fragment>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
