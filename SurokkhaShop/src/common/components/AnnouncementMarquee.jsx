import React, { useEffect } from 'react';
import { useStore } from '../store/useStore';

const MEMBERSHIP_PROMO = {
  text: 'মেম্বারশিপ রেজিস্ট্রেশন করলে সকল অর্ডারে ৫% এক্সট্রা ছাড়।',
  link: '/account',
};

// Dynamic scrolling header promo bar above the header, driven by Dashboard -> Promotions -> Promo
const AnnouncementMarquee = () => {
  const headerPromos = useStore((state) => state.headerPromos);
  const fetchPromo = useStore((state) => state.fetchPromo);
  const navigateTo = useStore((state) => state.navigateTo);

  useEffect(() => {
    fetchPromo();
  }, [fetchPromo]);

  const apiPromos = Array.isArray(headerPromos) ? headerPromos : [];
  const hasMembershipPromo = apiPromos.some((m) => m?.text?.trim() === MEMBERSHIP_PROMO.text);
  const promos = hasMembershipPromo ? apiPromos : [MEMBERSHIP_PROMO, ...apiPromos];

  const repeat = promos.length === 1 ? 6 : 3;

  const handleOpen = (e, link) => {
    if (!link) return;
    if (/^https?:\/\//.test(link)) return;
    e.preventDefault();
    if (link === '/shop') navigateTo('shop');
    else if (link === '/offers') navigateTo('combo');
    else if (link === '/account') navigateTo('account');
    else window.location.href = link;
  };

  const renderSet = (hidden) => (
    <div className="flex items-center shrink-0" aria-hidden={hidden || undefined}>
      {Array.from({ length: repeat }).flatMap((_, r) =>
        promos.map((m, i) => {
          const Tag = m.link ? 'a' : 'span';
          return (
            <Tag
              key={`${r}-${i}`}
              href={m.link || undefined}
              tabIndex={hidden ? -1 : undefined}
              onClick={m.link ? (e) => handleOpen(e, m.link) : undefined}
              className={`flex items-center gap-2 pl-4 sm:pl-5 ${m.link ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`}
            >
              <span className="font-semibold text-sm sm:text-[15px] text-black">{m.text}</span>
              <span className="ml-4 sm:ml-5 w-1.5 h-1.5 rounded-full bg-[#b0213f] shrink-0" />
            </Tag>
          );
        }),
      )}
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
};

export default AnnouncementMarquee;
