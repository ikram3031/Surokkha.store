import React, { useEffect, useState } from 'react';
import { WhatsAppButton } from '../common/WhatsAppButton';
import { Sparkles, ArrowRight, ShoppingBag } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { apiGetItemById, resolveMediaUrl } from '../../services/api';
import { Product } from '../../types';

interface DemoCTAProps {
  variant: 'laptop-preview' | 'whatsapp-focus' | 'final-cta';
}

const ULTIMATE_COMBO_ID = '6ab8a664721c81cc89218856';
const ULTIMATE_COMBO_SLUG = 'ultimate-30';

// Maps a raw API product response to the storefront Product shape for the spotlight card
const mapSpotlightProduct = (p: any): Product => {
  const rawRegular = Number(p?.price) || 0;
  const rawOffer = Number(p?.offerPrice) || 0;
  const hasOffer = rawOffer > 0 && rawOffer < rawRegular;
  const price = hasOffer ? rawOffer : rawRegular;
  const originalPrice = hasOffer ? rawRegular : undefined;
  const mainImage = resolveMediaUrl(p?.mainImage || p?.imageUrl || p?.image || '');
  const images = [mainImage, ...(Array.isArray(p?.images) ? p.images.map((i: any) => resolveMediaUrl(typeof i === 'string' ? i : i?.url || i?.imageUrl || '')) : [])].filter(Boolean);
  return {
    id: String(p?._id || p?.id || ULTIMATE_COMBO_ID),
    slug: p?.slug || ULTIMATE_COMBO_SLUG,
    name: p?.name || 'Ultimate 3-in-1 Pack (30 Pcs)',
    price,
    originalPrice,
    category: 'Combo',
    description: p?.shortDescription || p?.description || '',
    image: images[0] || '',
    images,
    inStock: p?.stockStatus !== 'outofstock' && p?.isOutOfStock !== true,
    stockCount: Number(p?.stockAmount ?? 50),
    rating: 4.9,
    reviewCount: 42,
    featured: true,
    itemType: 'product',
  };
};

// Renders homepage promotional and customer-support CTA banners wired to active tenant config
export const DemoCTA: React.FC<DemoCTAProps> = ({ variant }) => {
  const navigateTo = useStore((state) => state.navigateTo);
  const addToCart = useStore((state) => state.addToCart);
  const products = useStore((state) => state.products);
  const featuredProducts = useStore((state) => state.featuredProducts);
  const { siteConfig } = useSiteConfig();
  const [fetchedCombo, setFetchedCombo] = useState<Product | null>(null);

  const storeCombo =
    [...featuredProducts, ...products].find(
      (p) =>
        String(p.id) === ULTIMATE_COMBO_ID ||
        String(p.slug || '').toLowerCase() === ULTIMATE_COMBO_SLUG
    ) || null;
  const combo = storeCombo || fetchedCombo;

  useEffect(() => {
    if (variant !== 'laptop-preview' || storeCombo || fetchedCombo) return;
    let cancelled = false;
    apiGetItemById(ULTIMATE_COMBO_SLUG, 'products')
      .then((res) => {
        if (cancelled) return;
        const raw = res?.data || res;
        if (raw && (raw._id || raw.id || raw.name)) setFetchedCombo(mapSpotlightProduct(raw));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [variant, storeCombo, fetchedCombo]);

  if (variant === 'laptop-preview') {
    const offerPrice = combo?.price || 986;
    const regularPrice = combo?.originalPrice || 1350;
    const savings = regularPrice > offerPrice ? regularPrice - offerPrice : 0;
    const discountPct = regularPrice > offerPrice ? Math.round((savings / regularPrice) * 100) : 0;

    return (
      <section className="w-full py-10 sm:py-14 bg-[var(--color-plexivia-surface)]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--color-plexivia-surface)] to-[var(--color-plexivia-card)] border border-[var(--color-plexivia-border)] p-6 sm:p-10 lg:p-12 flex flex-col md:flex-row items-center justify-between gap-8 shadow-2xl shadow-black/40">
            <div className="max-w-xl text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--color-plexivia-cyan)]/10 border border-[var(--color-plexivia-cyan)]/30 text-[var(--color-plexivia-cyan)] text-[11px] font-bold tracking-wider uppercase mb-3">
                <Sparkles className="w-3 h-3" />
                <span>Combo Spotlight · 30 Pcs</span>
              </div>
              <h3
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-2xl sm:text-3xl lg:text-4xl font-black text-[var(--color-plexivia-white)] tracking-tight mb-3"
              >
                {combo?.name || 'Ultimate 3-in-1 Pack (30 Pcs)'}
              </h3>
              <p className="text-sm sm:text-base text-[var(--color-plexivia-muted)] leading-relaxed mb-5">
                MO White (10 Pcs) + MO Blue (10 Pcs) + MO Multi-Texture (10 Pcs) — 3 sealed boxes bundled together with plain discreet packaging and cash on delivery.
              </p>

              <div className="flex items-baseline flex-wrap gap-3 mb-6">
                <span className="text-3xl sm:text-4xl font-black text-[var(--color-plexivia-green)] tabular-nums">
                  ৳ {offerPrice.toLocaleString()}
                </span>
                {regularPrice > offerPrice && (
                  <span className="text-base sm:text-lg text-[var(--color-plexivia-muted)] line-through tabular-nums">
                    ৳ {regularPrice.toLocaleString()}
                  </span>
                )}
                {discountPct > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--color-plexivia-cyan)] text-white">
                    Save ৳ {savings.toLocaleString()} ({discountPct}% OFF)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    if (combo) navigateTo('product', combo.id);
                    else navigateTo('shop');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-bold rounded-full bg-gradient-to-r from-[var(--color-plexivia-cyan)] to-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] shadow-lg hover:brightness-105 transition-all duration-300 transform active:scale-95 cursor-pointer"
                >
                  <span>Order Now</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                {combo && (
                  <button
                    onClick={() => addToCart(combo, 1)}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold rounded-full border border-[var(--color-plexivia-green)]/60 text-[var(--color-plexivia-green)] hover:bg-[var(--color-plexivia-green)]/10 transition-all duration-300 cursor-pointer"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Add to Cart</span>
                  </button>
                )}
              </div>
            </div>

            <div className="relative w-full md:w-auto flex-shrink-0 flex items-center justify-center">
              <button
                type="button"
                onClick={() => (combo ? navigateTo('product', combo.id) : navigateTo('shop'))}
                className="relative w-64 sm:w-80 h-56 sm:h-64 rounded-2xl bg-[var(--color-plexivia-dark)] border-2 border-[var(--color-plexivia-border)] overflow-hidden shadow-2xl group cursor-pointer"
              >
                {combo?.image ? (
                  <img
                    src={combo.image}
                    alt={combo.name}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[var(--color-plexivia-muted)]">
                    Ultimate 3-in-1 Pack (30 Pcs)
                  </div>
                )}
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[var(--color-plexivia-dark)]/85 border border-[var(--color-plexivia-green)]/50 text-[var(--color-plexivia-green)] backdrop-blur-sm">
                  30 Pcs · 3-in-1
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'whatsapp-focus') {
    return (
      <section className="w-full py-8 sm:py-12 bg-[var(--color-plexivia-surface)]">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-[var(--color-plexivia-surface)] border border-[var(--color-plexivia-border)] p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="text-left">
              <h3
                style={{ fontFamily: 'var(--font-display)' }}
                className="text-xl sm:text-2xl font-bold text-[var(--color-plexivia-white)] mb-1.5"
              >
                Need Help With Your Order?
              </h3>
              <p className="text-xs sm:text-sm text-[var(--color-plexivia-muted)]">
                Message the {siteConfig.name} customer care team directly on WhatsApp for fast product guidance and delivery updates.
              </p>
            </div>
            <div className="flex items-center gap-4 flex-shrink-0">
              <WhatsAppButton size="md" label="Chat on WhatsApp" variant="primary" />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full py-14 sm:py-20 bg-gradient-to-b from-[var(--color-plexivia-dark)] to-[var(--color-plexivia-surface)] border-t border-[var(--color-plexivia-border)]/60">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <h3
          style={{ fontFamily: 'var(--font-display)' }}
          className="text-2xl sm:text-4xl font-black text-[var(--color-plexivia-white)] tracking-tight mb-3"
        >
          Discover Your Next Everyday Favorite
        </h3>
        <p className="text-sm sm:text-base text-[var(--color-plexivia-muted)] max-w-xl mx-auto mb-8">
          {siteConfig.cms.announcement ||
            `Shop with confidence at ${siteConfig.name} with responsive support whenever you need us.`}
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <button
            onClick={() => navigateTo('shop')}
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 text-base font-bold rounded-full bg-gradient-to-r from-[var(--color-plexivia-cyan)] to-[var(--color-plexivia-green)] text-[var(--color-plexivia-dark)] shadow-lg hover:brightness-105 transition-all duration-300 transform active:scale-95 cursor-pointer"
          >
            <span>Shop Collection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <WhatsAppButton size="lg" label="Chat on WhatsApp" variant="pill" />
        </div>
      </div>
    </section>
  );
};
