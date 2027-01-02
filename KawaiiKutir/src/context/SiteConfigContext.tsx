import React, { createContext, useContext, useEffect, useState } from 'react';
import { ORDER_PREFIX, PRODUCTS_PAGE_LIMIT, SITE_DOMAIN, SITE_SLUG } from '../config';
import { CATEGORIES, PRODUCTS } from '../data/products';
import fallbackStyles from '../styles/styles.json';
import {
  DynamicSiteConfig,
  fetchCategories,
  fetchProductsPage,
  fetchReviews,
  fetchSiteConfig,
  resolveAssetUrl,
} from '../services/api';
import { Category, Product, Review } from '../types';

export interface ThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  button: string;
  text: string;
  background: string;
  sectionBackground: string;
}

const FALLBACK_COLORS: ThemeColors = {
  primary: fallbackStyles.colors.primary,
  secondary: fallbackStyles.colors.secondary,
  accent: fallbackStyles.colors.accent,
  button: fallbackStyles.colors.button,
  text: fallbackStyles.colors.text,
  background: fallbackStyles.colors.background,
  sectionBackground: fallbackStyles.colors.sectionBackground,
};

const DEFAULT_SITE_CONFIG: DynamicSiteConfig = {
  name: 'KawaiiKutir',
  domain: SITE_DOMAIN,
  slug: SITE_SLUG,
  orderPrefix: ORDER_PREFIX,
  branding: {
    primaryLogo: '/logo.png',
    darkLogo: '/logo.png',
    favicon: '/fav.png',
  },
  contact: {
    email: 'support@kawaiikutir.shop',
    phone: '',
    whatsappNumber: '',
    address: 'Dhaka, Bangladesh',
    facebookUrl: '',
    instagramUrl: '',
  },
  cms: {
    announcement: 'Spring Sakura Festival: Free Shipping on orders over $35 + Free Kawaii Gift Box!',
    promoMessages: [
      'Spring Sakura Festival: Free Shipping on orders over $35 + Free Kawaii Gift Box!',
    ],
    copyright: '© 2027 KawaiiKutir.shop. Made with love & kawaii magic.',
    about: 'Your cozy corner for authentic Japanese & Asian kawaii plushies, desk decor, stationery kits, and collectibles.',
  },
  slides: [
    {
      title: 'Bring Soft, Pastel Kawaii Joy To Your Everyday.',
      subtitle: 'Curated Japan & Asian aesthetic plushies, desk lights, stationery kits, and blind boxes — handpacked with love!',
      badge: 'New Collection',
      image: '/assets/Products/BunnyPlush_Raw (1).png',
      ctaText: 'Shop Plushies',
      ctaLink: 'plushies',
    },
  ],
  theme: {
    colors: FALLBACK_COLORS,
  },
  seo: {
    title: 'KawaiiKutir | Cute Japanese Plushies & Stationery Store',
    description: 'Curated Japanese & Asian kawaii plushies, desk decor, stationery kits, and blind boxes.',
  },
};

// Resolves effective theme colors giving priority to siteConfig over fallback styles.json
const resolveThemeColors = (remote?: Partial<DynamicSiteConfig> | null): ThemeColors => {
  const remoteColors = remote?.theme?.colors || {};
  return {
    primary: remoteColors.primary || FALLBACK_COLORS.primary,
    secondary: remoteColors.secondary || FALLBACK_COLORS.secondary,
    accent: remoteColors.accent || FALLBACK_COLORS.accent,
    button: remoteColors.button || remoteColors.accent || FALLBACK_COLORS.button,
    text: remoteColors.text || remoteColors.primary || FALLBACK_COLORS.text,
    background: remoteColors.background || remoteColors.surface || FALLBACK_COLORS.background,
    sectionBackground: remoteColors.sectionBackground || remoteColors.card || FALLBACK_COLORS.sectionBackground,
  };
};

// Applies resolved theme colors to CSS custom properties on the document root
const applyThemeCssVars = (colors: ThemeColors) => {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--kk-primary', colors.primary);
  root.setProperty('--kk-secondary', colors.secondary);
  root.setProperty('--kk-accent', colors.accent);
  root.setProperty('--kk-button', colors.button);
  root.setProperty('--kk-text', colors.text);
  root.setProperty('--kk-bg', colors.background);
  root.setProperty('--kk-section-bg', colors.sectionBackground);
};

interface SiteConfigContextValue {
  siteConfig: DynamicSiteConfig;
  themeColors: ThemeColors;
  products: Product[];
  categories: Category[];
  reviews: Review[];
  isLoading: boolean;
  hasMoreProducts: boolean;
  loadMoreProducts: () => Promise<void>;
}

const SiteConfigContext = createContext<SiteConfigContextValue>({
  siteConfig: DEFAULT_SITE_CONFIG,
  themeColors: FALLBACK_COLORS,
  products: PRODUCTS,
  categories: CATEGORIES,
  reviews: [],
  isLoading: false,
  hasMoreProducts: false,
  loadMoreProducts: async () => {},
});

// Merges partial remote site config into the default KawaiiKutir configuration
const mergeSiteConfig = (remote: Partial<DynamicSiteConfig> | null): DynamicSiteConfig => {
  if (!remote) return DEFAULT_SITE_CONFIG;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...remote,
    branding: {
      primaryLogo: resolveAssetUrl(remote.branding?.primaryLogo) || DEFAULT_SITE_CONFIG.branding.primaryLogo,
      darkLogo: resolveAssetUrl(remote.branding?.darkLogo) || DEFAULT_SITE_CONFIG.branding.darkLogo,
      favicon: resolveAssetUrl(remote.branding?.favicon) || DEFAULT_SITE_CONFIG.branding.favicon,
    },
    contact: {
      ...DEFAULT_SITE_CONFIG.contact,
      ...(remote.contact || {}),
    },
    cms: {
      ...DEFAULT_SITE_CONFIG.cms,
      ...(remote.cms || {}),
      promoMessages:
        Array.isArray(remote.cms?.promoMessages) && remote.cms.promoMessages.length > 0
          ? remote.cms.promoMessages
          : DEFAULT_SITE_CONFIG.cms.promoMessages,
    },
    slides:
      Array.isArray(remote.slides) && remote.slides.length > 0
        ? remote.slides.map((s) => ({
            ...s,
            image: resolveAssetUrl(s.image) || DEFAULT_SITE_CONFIG.slides[0].image,
          }))
        : DEFAULT_SITE_CONFIG.slides,
    seo: {
      ...DEFAULT_SITE_CONFIG.seo,
      ...(remote.seo || {}),
    },
    theme: {
      colors: resolveThemeColors(remote),
    },
  };
};

// Provides dynamic site configuration, products, categories, and reviews to KawaiiKutir
export const SiteConfigProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [siteConfig, setSiteConfig] = useState<DynamicSiteConfig>(DEFAULT_SITE_CONFIG);
  const [themeColors, setThemeColors] = useState<ThemeColors>(FALLBACK_COLORS);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(CATEGORIES);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);

  useEffect(() => {
    applyThemeCssVars(themeColors);
  }, [themeColors]);

  useEffect(() => {
    let active = true;

    const bootstrapStorefront = async () => {
      setIsLoading(true);
      const [remoteSite, productPage, remoteCategories, remoteReviews] = await Promise.all([
        fetchSiteConfig(),
        fetchProductsPage(0, PRODUCTS_PAGE_LIMIT),
        fetchCategories(),
        fetchReviews(),
      ]);

      if (!active) return;

      const merged = mergeSiteConfig(remoteSite);
      setSiteConfig(merged);
      setThemeColors(resolveThemeColors(remoteSite));

      if (merged.seo.title) {
        document.title = merged.seo.title;
      }
      if (merged.branding.favicon) {
        const iconLink = document.querySelector("link[rel~='icon']") as HTMLLinkElement | null;
        if (iconLink) {
          iconLink.href = merged.branding.favicon;
        }
      }

      if (productPage.products.length > 0) {
        setProducts(productPage.products);
        setHasMoreProducts(productPage.hasMore);
      }

      if (remoteCategories.length > 0) {
        setCategories([
          {
            id: 'all',
            name: 'All Cute Items',
            icon: '✨',
            count: productPage.products.length || PRODUCTS.length,
            description: 'Browse our complete catalog of kawaii products',
            bannerImage: DEFAULT_SITE_CONFIG.slides[0].image,
          },
          ...remoteCategories,
        ]);
      }

      if (remoteReviews.length > 0) {
        setReviews(remoteReviews);
      }

      setIsLoading(false);
    };

    bootstrapStorefront();

    return () => {
      active = false;
    };
  }, []);

  const loadMoreProducts = async () => {
    const nextPage = await fetchProductsPage(products.length, PRODUCTS_PAGE_LIMIT);
    if (nextPage.products.length > 0) {
      setProducts((prev) => [...prev, ...nextPage.products]);
      setHasMoreProducts(nextPage.hasMore);
    } else {
      setHasMoreProducts(false);
    }
  };

  return (
    <SiteConfigContext.Provider
      value={{
        siteConfig,
        themeColors,
        products,
        categories,
        reviews,
        isLoading,
        hasMoreProducts,
        loadMoreProducts,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
};

// Returns the current dynamic KawaiiKutir storefront context
export const useSiteConfig = () => useContext(SiteConfigContext);
