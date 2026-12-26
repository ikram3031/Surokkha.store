import React, { useEffect, useMemo, useState } from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useStore } from '../store/useStore';
import ProductCard from './ProductCard';
import ProductCardSkeleton from './ProductCardSkeleton';
import { isMoProduct } from '../utils/moProducts';

const MO_LINEUP_LIMIT = 6;
const GRID_CLASS = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-6 content-start';

let showcaseRequest = null;
// Loads dashboard product showcases once per page load
const loadShowcases = () => {
  const base = (SITE_CONFIG.apiBaseUrl || 'https://api.surokkha.shop').replace(/\/$/, '');
  showcaseRequest ??= fetch(`${base}/api/v1/store-utils`, { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => j?.data || {})
    .catch(() => ({}));
  return showcaseRequest;
};

// Returns product ids for a dashboard showcase ('featured' | 'onSale' | 'bestSeller')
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

// Maps showcase product ids to active store keys in the configured order
export const keysForIds = (ids, productKeys, products) => {
  const byId = new Map((productKeys || []).map((k) => [String(products[k]?._id), k]));
  return (ids || [])
    .map((id) => byId.get(String(id)))
    .filter((k) => k && products[k].isActive !== false && products[k].status !== 'inactive');
};

// Renders 6 active MO-brand products in a balanced 3x2 desktop / 2x3 mobile grid
const MoLineupCarousel = () => {
  const products = useStore((s) => s.products);
  const productKeys = useStore((s) => s.productKeys);
  const isLoadingProducts = useStore((s) => s.isLoadingProducts);

  const keys = useMemo(() => {
    const seen = new Set();
    const out = [];
    for (const key of productKeys || []) {
      const p = products[key];
      if (!p || p.isActive === false || p.status === 'inactive') continue;
      if (p.itemType === 'item' || p.type === 'item' || p.entityType === 'item') continue;
      if (!isMoProduct(p, key)) continue;
      const outOfStock = Boolean(
        p.isOutOfStock === true ||
        p.stockStatus === 'outofstock' ||
        p.stockStatus === 'out_of_stock'
      );
      if (outOfStock) continue;
      const id = p.did || p.slug || p._id || key;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(key);
      if (out.length >= MO_LINEUP_LIMIT) break;
    }
    return out;
  }, [productKeys, products]);

  if (isLoadingProducts) {
    return (
      <div className={GRID_CLASS}>
        {Array.from({ length: MO_LINEUP_LIMIT }).map((_, i) => <ProductCardSkeleton key={`mo-skel-${i}`} />)}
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
