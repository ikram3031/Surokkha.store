import React, { useEffect, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useStore } from '../store/useStore';
import './comboHomeHero.css';

const OFFER = { regularPrice: 810, offerPrice: 672 };
const bn = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[Number(d)]);
const tk = (n) => '৳' + bn(Number(n).toLocaleString('en-IN'));

const IconCart = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg>);
const IconCheck = ({ w = 2.4 }) => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>);
const IconTruck = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="1" y="3" width="15" height="13"/><path d="M16 8h4l3 3v5h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>);
const IconShield = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>);
const IconBox = () => (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.7l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.7l7 4a2 2 0 0 0 2 0l7-4a2 2 0 0 0 1-1.7z"/></svg>);

const PRODUCT_SLUG = 'sm-18';

// Renders a 5-layer stacked packet visual matching the SpecialOffer landing hero
const PacketStack = ({ cls, img }) => (
  <div className={`stack ${cls}`}>
    {[0, 1, 2, 3, 4].map((i) => <div key={i} className={`skh-img ${img}`} />)}
  </div>
);

// Home hero banner for MO 3 in 1 Smart Pack (18 Pcs) mirroring the SpecialOffer packet stack visual
const SmartPack18Hero = () => {
  const navigateTo = useStore((st) => st.navigateTo);
  const openProduct = (e) => {
    if (!navigateTo) return;
    e.preventDefault();
    navigateTo('product', PRODUCT_SLUG);
  };
  const [price, setPrice] = useState({ regular: OFFER.regularPrice, offer: OFFER.offerPrice });

  useEffect(() => {
    const base = (SITE_CONFIG.apiBaseUrl || '').replace(/\/$/, '');
    fetch(`${base}/api/v1/products/${PRODUCT_SLUG}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        const p = json?.data || json;
        const regular = Number(p?.price);
        const offer = Number(p?.offerPrice);
        if (regular > 0) setPrice({ regular, offer: offer > 0 && offer < regular ? offer : regular });
      })
      .catch(() => {});
  }, []);

  const discount = Math.max(0, price.regular - price.offer);
  const discountPct = price.regular > 0 ? Math.round((discount / price.regular) * 100) : 0;

  useEffect(() => {
    if (document.getElementById('so-fonts')) return;
    const link = document.createElement('link');
    link.id = 'so-fonts';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,800;1,700&display=swap';
    document.head.appendChild(link);
  }, []);

  return (
    <div className="ch-hero w-full">
      <header className="hero">
        <div className="container">
          <div className="hero-grid">
            <div>
              <span className="eyebrow"><b>COMBO</b> ৩ ভ্যারিয়েন্ট এক স্মার্ট প্যাকে</span>
              <div className="brandline">Surokkha Shop</div>
              <h2 className="hero-title">MO 3 in 1 <em>Smart Pack</em></h2>
              <p className="hero-sub"><strong>MO Blue, MO White ও MO Multi-Texture</strong> — প্রতিটি ৬ পিস করে মোট ১৮ পিসের প্রিমিয়াম পার্সোনাল কেয়ার কম্বো।</p>

              <div className="mix">
                <span className="chip"><i style={{ background: '#38bdf8' }} />৬ পিস Blue</span>
                <span className="op">+</span>
                <span className="chip"><i style={{ background: '#f1f5f9' }} />৬ পিস White</span>
                <span className="op">+</span>
                <span className="chip"><i style={{ background: '#f4a7c4' }} />৬ পিস Multi-Texture</span>
                <span className="op">=</span>
                <span className="total">১৮ <small>পিস</small></span>
              </div>

              <div className="price-row">
                <div className="price-now"><sup>৳</sup>{bn(price.offer.toLocaleString('en-IN'))}</div>
                <div className="price-tags"><span className="price-old">{tk(price.regular)}</span></div>
                {discount > 0 && (
                  <div className="price-tags">
                    <span className="ptag ptag-free"><IconCheck />{tk(discount)} ছাড় · {bn(discountPct)}%</span>
                  </div>
                )}
              </div>

              <div className="ctas">
                <a href={`/product/${PRODUCT_SLUG}`} onClick={openProduct} className="btn btn-primary"><IconCart />এখনই অর্ডার করুন</a>
                <a href={`/product/${PRODUCT_SLUG}`} onClick={openProduct} className="btn btn-ghost">বক্সে কী আছে দেখুন</a>
              </div>

              <div className="trust">
                <span><IconBox />বেস্ট প্যাকেজিং</span>
                <span><IconTruck />ক্যাশ অন ডেলিভারি</span>
                <span><IconShield />১০০% অরিজিনাল</span>
              </div>
            </div>

            <div className="visual" aria-hidden="true">
              <div className="glow" /><div className="ring" />
              <PacketStack cls="s-white" img="skh-i-white" />
              <PacketStack cls="s-pink" img="skh-i-pink" />
              <PacketStack cls="s-blue" img="skh-i-blue" />
              <span className="count c-white"><i style={{ background: '#f1f5f9' }} />৬ পিস MO White</span>
              <span className="count c-pink"><i style={{ background: '#f4a7c4' }} />৬ পিস MO Multi-Texture</span>
              <span className="count c-blue"><i style={{ background: '#38bdf8' }} />৬ পিস MO Blue</span>
              <div className="seal"><div><b>১৮ পিস</b>স্মার্ট প্যাক</div></div>
              <div className="ftag">
                <div className="ic"><IconBox /></div>
                <div><b>প্রিমিয়াম প্যাকেজিং</b><small>ডেলিভারিতে কোনো ড্যামেজ হবে না</small></div>
              </div>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
};

export default SmartPack18Hero;
