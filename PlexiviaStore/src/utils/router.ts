import { PageView } from '../types';

export interface ParsedRoute {
  page: PageView;
  productId: string | null;
  category?: string;
}

const STATIC_PAGE_PATHS: Record<Exclude<PageView, 'home' | 'product-details'>, string> = {
  shop: '/shop',
  offers: '/offers',
  contact: '/contact',
  wishlist: '/wishlist',
  checkout: '/checkout',
  profile: '/profile',
};

const PATH_TO_PAGE: Record<string, PageView> = {
  '/': 'home',
  '/shop': 'shop',
  '/offers': 'offers',
  '/contact': 'contact',
  '/wishlist': 'wishlist',
  '/checkout': 'checkout',
  '/profile': 'profile',
};

// Normalizes a URL pathname by stripping trailing slashes except root
const normalizePathname = (pathname: string): string => {
  if (!pathname || pathname === '/') return '/';
  return pathname.replace(/\/+$/, '') || '/';
};

// Builds a browser URL path and query string for a target storefront route
export const buildRouteUrl = (
  page: PageView,
  productIdentifier?: string | null,
  category?: string
): string => {
  const currentParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
  const nextParams = new URLSearchParams();
  const domainParam = currentParams.get('domain');
  if (domainParam) {
    nextParams.set('domain', domainParam);
  }

  let pathname = '/';
  if (page === 'product-details' && productIdentifier) {
    pathname = `/product/${encodeURIComponent(productIdentifier)}`;
  } else if (page !== 'home' && page !== 'product-details') {
    pathname = STATIC_PAGE_PATHS[page];
  }

  if (page === 'shop' && category && category !== 'All') {
    nextParams.set('category', category);
  }

  const query = nextParams.toString();
  return query ? `${pathname}?${query}` : pathname;
};

// Parses the current window location into storefront page, product, and category state
export const parseRouteFromLocation = (): ParsedRoute => {
  if (typeof window === 'undefined') {
    return { page: 'home', productId: null };
  }

  const pathname = normalizePathname(window.location.pathname);
  const params = new URLSearchParams(window.location.search);

  if (pathname.startsWith('/product/')) {
    const rawSlugOrId = pathname.slice('/product/'.length).split('/')[0];
    const decoded = rawSlugOrId ? decodeURIComponent(rawSlugOrId) : null;
    if (decoded) {
      return { page: 'product-details', productId: decoded };
    }
    return { page: 'shop', productId: null, category: 'All' };
  }

  const matchedPage = PATH_TO_PAGE[pathname] || 'home';
  if (matchedPage === 'shop') {
    const category = params.get('category') || 'All';
    return { page: 'shop', productId: null, category };
  }

  return { page: matchedPage, productId: null };
};
