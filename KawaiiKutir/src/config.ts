const isLocalHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  (isLocalHost ? 'http://localhost:5092' : 'https://api.kawaiikutir.shop')
).replace(/\/$/, '');

export const SITE_SLUG = 'kkt';
export const SITE_DOMAIN = import.meta.env.VITE_SITE_DOMAIN || 'kawaiikutir.shop';
export const ORDER_PREFIX = 'KKT';
export const DEFAULT_CURRENCY = '৳';
export const PRODUCTS_PAGE_LIMIT = 12;
