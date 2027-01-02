import { useMemo } from 'react';
import { useSitesData } from '@/pages/sites/useSitesData';
import { clientConfig } from '@/clientConfig';

const BADGE_CLASSES = [
  'border-primary/40 bg-primary/15 text-primary',
  'border-emerald-500/40 bg-emerald-500/15 text-emerald-500',
  'border-sky-500/40 bg-sky-500/15 text-sky-500',
  'border-amber-500/40 bg-amber-500/15 text-amber-500',
];

export const ITEMS_COLLECTION_CONFIG = {
  key: 'items',
  siteName: 'Items Catalog',
  domain: 'items',
  prefix: 'IT',
  collection: 'items',
  route: '/dashboard/items',
  matchPaths: ['/dashboard/items'],
  addNewRoute: '/dashboard/items/new',
  detailBaseRoute: '/dashboard/items',
  apiEndpoint: '/api/v1/items',
  queryKey: 'items',
  menuKey: 'items.list',
  settingsRoute: '/sites',
  badgeClass: BADGE_CLASSES[3],
};

// Maps a storefront catalogCollection key to its API endpoint
const resolveCollectionEndpoint = (collection) => {
  if (collection === 'kawaii_products') return '/api/v1/kawaii-products';
  if (collection === 'store_products') return '/api/v1/store-products';
  if (collection === 'items') return '/api/v1/items';
  return '/api/v1/products';
};

// Maps an array of storefront records into product collection configurations
const mapSitesToCollections = (sites) =>
  sites.map((site, index) => {
    const key = String(site.slug || site.key || `site-${index}`).trim().toLowerCase();
    const storePrefix = String(site.storePrefix || site.shortCode || site.slug || site.key || `site-${index}`).trim().toUpperCase();
    const collection = site.catalogCollection || 'products';
    const isPrimary = index === 0;
    const siteRoute = `/dashboard/products/site/${key}`;
    return {
      key,
      siteName: site.name || site.domain || key,
      domain: site.domain || '',
      prefix: storePrefix,
      orderPrefix: String(site.orderPrefix || '').trim().toUpperCase(),
      collection,
      route: isPrimary ? '/dashboard/products' : siteRoute,
      matchPaths: isPrimary
        ? ['/dashboard/products', '/dashboard/products/list', siteRoute]
        : [siteRoute],
      addNewRoute: isPrimary ? '/dashboard/products/new' : `${siteRoute}/new`,
      detailBaseRoute: isPrimary ? '/dashboard/products' : siteRoute,
      apiEndpoint: resolveCollectionEndpoint(collection),
      queryKey: collection,
      menuKey: 'products.list',
      settingsRoute: `/sites/${key}`,
      badgeClass: BADGE_CLASSES[index % BADGE_CLASSES.length],
    };
  });

// Derives fallback product collections dynamically from clientConfig without hardcoded tenant strings
const buildFallbackCollections = () => {
  const configSites = Array.isArray(clientConfig?.sites)
    ? clientConfig.sites
    : (clientConfig?.sites && typeof clientConfig.sites === 'object' ? Object.values(clientConfig.sites) : []);
  if (configSites.length > 0) {
    return mapSitesToCollections(configSites);
  }
  const key = String(clientConfig?.clientKey || 'default').trim().toLowerCase();
  const domain = String(clientConfig?.domain || '').trim();
  const siteName = String(clientConfig?.brandName || domain || 'Storefront').trim();
  const prefix = String(clientConfig?.storePrefix || key || 'ST').trim().toUpperCase();
  const siteRoute = `/dashboard/products/site/${key}`;
  return [
    {
      key,
      siteName,
      domain,
      prefix,
      orderPrefix: String(clientConfig?.orderPrefix || '').trim().toUpperCase(),
      collection: 'products',
      route: '/dashboard/products',
      matchPaths: ['/dashboard/products', '/dashboard/products/list', siteRoute],
      addNewRoute: '/dashboard/products/new',
      detailBaseRoute: '/dashboard/products',
      apiEndpoint: '/api/v1/products',
      queryKey: 'products',
      menuKey: 'products.list',
      settingsRoute: `/sites/${key}`,
      badgeClass: BADGE_CLASSES[0],
    },
  ];
};

export const PRODUCT_COLLECTIONS = buildFallbackCollections();

// Builds product collection configs dynamically from storefront records with safe fallback
export const buildProductCollections = (sites = []) => {
  if (!Array.isArray(sites) || sites.length === 0) {
    return PRODUCT_COLLECTIONS;
  }
  return mapSitesToCollections(sites);
};

// React hook returning dynamic storefront product collections with loading state
export const useProductCollections = () => {
  const { sites, isLoading } = useSitesData();
  const collections = useMemo(() => buildProductCollections(sites), [sites]);
  return { collections, isLoading, sites };
};

// Finds a registered product collection by its key, slug, prefix, or DB collection name
export const getProductCollection = (keyOrPrefix = '', collections = PRODUCT_COLLECTIONS) => {
  const target = String(keyOrPrefix || '').trim().toLowerCase();
  if (target === 'items') {
    return ITEMS_COLLECTION_CONFIG;
  }
  const source = Array.isArray(collections) && collections.length > 0 ? collections : PRODUCT_COLLECTIONS;
  return (
    source.find(
      (c) =>
        c.key.toLowerCase() === target ||
        c.prefix.toLowerCase() === target ||
        c.collection.toLowerCase() === target ||
        (c.domain && c.domain.toLowerCase() === target)
    ) || source[0]
  );
};

// Checks whether a pathname belongs to a specific registered product collection
export const isProductCollectionActive = (pathname, collectionConfig) => {
  if (!pathname || !collectionConfig) return false;
  if (Array.isArray(collectionConfig.matchPaths) && collectionConfig.matchPaths.includes(pathname)) {
    return true;
  }
  return (
    pathname === collectionConfig.route ||
    pathname.startsWith(`${collectionConfig.route}/`) ||
    pathname === `/dashboard/products/site/${collectionConfig.key}`
  );
};
