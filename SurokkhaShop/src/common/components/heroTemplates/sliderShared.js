import { useStore } from '../../store/useStore';

const API_BASE_URL = import.meta.env?.VITE_API_BASE_URL || 'https://api.surokkha.store';

export const PALETTE = {
  ivory: '#FAF6EF',
  ivory100: '#F4EDE1',
  ivory200: '#EAE0CF',
  wine: '#5B0E1E',
  wine700: '#4A0B18',
  wine800: '#360812',
  wine900: '#22050B',
  crimson: '#9B1B30',
  crimson400: '#C0334B',
  ink: '#1A0E10',
  gold: '#C9A46A',
  gold300: '#E2C99B',
};

export const FONT_DISPLAY = "'Marcellus', 'Noto Serif Bengali', serif";
export const FONT_UI = "'Manrope', 'Noto Serif Bengali', sans-serif";
export const FONT_PRODUCT = "'Jost', 'Noto Serif Bengali', sans-serif";

// Resolves a stored image path into a full URL
export const resolveImage = (path) => {
  if (!path) return '';
  return /^https?:\/\//.test(path) ? path : `${API_BASE_URL}${path}`;
};

// Routes a slide CTA: "shop", "combo", a URL/path, or a product slug
export const useSlideCta = () => {
  const openProduct = useStore((state) => state.openProduct);
  const navigateTo = useStore((state) => state.navigateTo);
  const navigateToCombo = useStore((state) => state.navigateToCombo);
  const buyNowDirect = useStore((state) => state.buyNowDirect);
  const products = useStore((state) => state.products);

  return (rawLink) => {
    const link = (rawLink || '').trim();
    if (!link) return;
    if (link === 'shop') return navigateTo('shop');
    if (link === 'combo') return navigateToCombo();
    if (/^https?:\/\//.test(link) || link.startsWith('/')) {
      window.location.href = link;
      return;
    }
    const prod = products?.[link];
    const hasVariants = prod?.type === 'variant' && Array.isArray(prod.variants) && prod.variants.length > 0;
    if (prod && !hasVariants) return buyNowDirect(link);
    openProduct(link);
  };
};

// Joins a slide's two title halves into one plain string
export const slideTitle = (slide) => [slide.titleDark, slide.titleAccent].filter(Boolean).join(' ');

// A slide that carries only a banner image: no headline copy, so the picture is the banner
export const isImageOnly = (slide) =>
  Boolean(slide.image) &&
  !slide.badge &&
  !slide.titleDark &&
  !slide.titleAccent &&
  !slide.subtitle &&
  !(slide.tagline || []).length &&
  !(slide.chips || []).length;
