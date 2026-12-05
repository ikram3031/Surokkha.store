import React, { useEffect, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useStore } from '../store/useStore';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';
import { isMoProduct } from '../utils/moProducts';

// MO combos left out of the lineup (matched by slug prefix or combo category)
const EXCLUDED_SLUG_PREFIXES = [
  '30-pieces',
  'mo-combo',
  'care-combo',
];

const isExcluded = (p, key) => {
  const slug = String(p?.slug || key || '').toLowerCase();
  if (p?.categorySlug === 'combo' || slug.includes('combo')) return true;
  return EXCLUDED_SLUG_PREFIXES.some((prefix) => slug.startsWith(prefix));
};

// Combos shown after the first three MO products, in this order (each only while it is active)
const LINEUP_COMBOS = [
  'all-in-one-special',
  'sm-18',
  'white-30',
  '30-pieces-combo-blue',
  'ultimate-30',
];
const COMBO_POSITION = 3;

const GRID_CLASS = 'grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-6 content-start';

// Every MO-brand product except the combos above, shown together in one grid (no carousel)
// Product showcases picked in the dashboard (Settings → Products Showcases), one request per page load
let showcaseRequest = null;
const loadShowcases = () => {
  const base = (SITE_CONFIG.apiBaseUrl || 'https://api.surokkha.store').replace(/\/$/, '');
  showcaseRequest ??= fetch(`${base}/api/v1/store-utils`, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => j?.data || {})
    .catch(() => ({}));
  return showcaseRequest;
};

/** Ids of a dashboard showcase ('featured' | 'onSale' | 'bestSeller'); null while loading */
export const useShowcaseIds = (name) => {
  const [ids, setIds] = useState(null);
  useEffect(() => {
    let cancelled = false;
    loadShowcases().then((data) => {
      if (cancelled) return;
      setIds((data[name] || []).map((v) => (typeof v === 'string' ? v : v?._id || v?.id)).filter(Boolean));
    });
    return () => { cancelled = true; };
  }, [name]);
  return ids;
};

/** Store keys of the given ids, in that order, active products only */
export const keysForIds = (ids, productKeys, products) => {
  const byId = new Map((productKeys || []).map((k) => [String(products[k]?._id), k]));
  return (ids || [])
    .map((id) => byId.get(String(id)))
    .filter((k) => k && products[k].isActive !== false && products[k].status !== 'inactive');
};

const MoLineupCarousel = () => {
  const products = useStore((s) => s.products);
  const productKeys = useStore((s) => s.productKeys);
  const isLoadingProducts = useStore((s) => s.isLoadingProducts);
  const featuredIds = useShowcaseIds('featured');

  const keys = useMemo(() => {
    // Dashboard featured products, in the order they were set
    if (featuredIds?.length) return keysForIds(featuredIds, productKeys, products);

    const seen = new Set();
    const out = [];
    for (const key of productKeys || []) {
      const p = products[key];
      if (!p || p.isActive === false || p.status === 'inactive') continue;
      if (p.itemType === 'item' || p.type === 'item' || p.entityType === 'item') continue;
      if (!isMoProduct(p, key) || isExcluded(p, key)) continue;
      const id = p.did || p.slug || p._id || key;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(key);
    }
    const comboKeys = LINEUP_COMBOS
      .map((slug) => (productKeys || []).find((k) => k === slug || products[k]?.slug === slug))
      .filter((k) => k && products[k].isActive !== false && products[k].status !== 'inactive' && !out.includes(k));
    out.splice(Math.min(COMBO_POSITION, out.length), 0, ...comboKeys);
    return out;
  }, [productKeys, products, featuredIds]);

  if (isLoadingProducts || featuredIds === null) {
    return (
      <div className={GRID_CLASS}>
        {Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={`mo-skel-${i}`} />)}
      </div>
    );
  }

  return (
    <div className={GRID_CLASS}>
      {keys.map((key) => <ProductCard key={`mo-${key}`} productKey={key} className="h-full" />)}
    </div>
  );
};

export default MoLineupCarousel;
