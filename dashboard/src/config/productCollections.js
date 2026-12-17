// Manual registry of storefront product collections rendered through the unified ProductListView
export const PRODUCT_COLLECTIONS = [
  {
    key: 'shop',
    siteName: 'Surokkha Shop',
    domain: 'surokkha.shop',
    prefix: 'SH',
    collection: 'products',
    route: '/dashboard/products',
    matchPaths: ['/dashboard/products', '/dashboard/products/list'],
    addNewRoute: '/dashboard/products/new',
    detailBaseRoute: '/dashboard/products',
    apiEndpoint: '/api/v1/products',
    queryKey: 'products',
    menuKey: 'products.list',
    settingsRoute: '/sites',
    badgeClass: 'border-primary/40 bg-primary/15 text-primary',
  },
  {
    key: 'plexivia',
    siteName: 'Plexivia Store',
    domain: 'plexivia.online',
    prefix: 'PX',
    collection: 'items',
    route: '/dashboard/items',
    matchPaths: ['/dashboard/items'],
    addNewRoute: '/dashboard/items/new',
    detailBaseRoute: '/dashboard/items',
    apiEndpoint: '/api/v1/items',
    queryKey: 'items',
    menuKey: 'items.list',
    settingsRoute: '/sites/plexivia',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500',
  },
];

// Finds a registered product collection by its key, slug, or prefix
export const getProductCollection = (keyOrPrefix = 'shop') => {
  const target = String(keyOrPrefix || '').trim().toLowerCase();
  return (
    PRODUCT_COLLECTIONS.find(
      (c) =>
        c.key.toLowerCase() === target ||
        c.prefix.toLowerCase() === target ||
        c.collection.toLowerCase() === target
    ) || PRODUCT_COLLECTIONS[0]
  );
};

// Checks whether a pathname belongs to a specific registered product collection
export const isProductCollectionActive = (pathname, collectionConfig) => {
  if (!pathname || !collectionConfig) return false;
  if (collectionConfig.key === 'shop') {
    return (
      pathname === '/dashboard/products' ||
      pathname === '/dashboard/products/list' ||
      pathname === '/dashboard/products/site/shop'
    );
  }
  return (
    pathname === collectionConfig.route ||
    pathname.startsWith(`${collectionConfig.route}/`) ||
    pathname === `/dashboard/products/site/${collectionConfig.key}`
  );
};
