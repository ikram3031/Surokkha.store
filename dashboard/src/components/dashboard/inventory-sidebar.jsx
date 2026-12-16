import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Boxes, History, Layers, Package, ShoppingCart, Store, Truck } from 'lucide-react';

import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Builds RBAC-filtered navigation sections and mobile links for the /inventory workspace
const useInventoryNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const showPurchases = hasMenuAccess(user, 'inventory.purchases');

  const stockItems = [
    {
      to: '/inventory',
      active: pathname === '/inventory' || pathname === '/inventory/',
      icon: Boxes,
      label: t('inventory.items', 'Stock Items'),
    },
  ];

  const catalogItems = [
    {
      to: '/inventory/products',
      active: pathname.startsWith('/inventory/products'),
      icon: Package,
      label: t('inventory.products', 'Products'),
    },
    {
      to: '/inventory/items',
      active: pathname.startsWith('/inventory/items'),
      icon: Layers,
      label: t('inventory.catalog_items', 'Items'),
    },
  ];

  const historyItems = [
    {
      to: '/inventory/movements',
      active: pathname.startsWith('/inventory/movements'),
      icon: History,
      label: t('inventory.movements', 'Stock History'),
    },
  ];

  const purchaseItems = [
    ...(showPurchases
      ? [
          {
            to: '/inventory/purchases',
            active: pathname.startsWith('/inventory/purchases'),
            icon: ShoppingCart,
            label: t('inventory.purchases', 'Purchases'),
          },
          {
            to: '/inventory/vendors',
            active: pathname.startsWith('/inventory/vendors'),
            icon: Store,
            label: t('inventory.vendors', 'Vendors'),
          },
        ]
      : []),
    {
      to: '/inventory/receipts',
      active: pathname.startsWith('/inventory/receipts'),
      icon: Truck,
      label: t('inventory.receipts', 'Received Purchases'),
    },
  ];

  return {
    t,
    stockItems,
    catalogItems,
    historyItems,
    purchaseItems,
    mobileItems: [...stockItems, ...catalogItems, ...historyItems, ...purchaseItems],
  };
};

// Renders the contextual secondary sidebar for the /inventory Warehouse workspace
export const InventorySidebar = ({ className = '' } = {}) => {
  const { t, stockItems, catalogItems, historyItems, purchaseItems } = useInventoryNav();

  return (
    <SecondarySidebarShell
      eyebrow="Warehouse"
      title={t('inventory.workspace', 'Inventory')}
      subtitle="Unit-level stock, movements & purchases"
      className={className}
    >
      <SecondaryNavGroupLabel>{t('inventory.group_stock', 'Stock')}</SecondaryNavGroupLabel>
      {stockItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      <SecondaryNavGroupLabel>{t('inventory.group_catalog', 'Catalog links')}</SecondaryNavGroupLabel>
      {catalogItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      <SecondaryNavGroupLabel>{t('inventory.group_history', 'History')}</SecondaryNavGroupLabel>
      {historyItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}

      <SecondaryNavGroupLabel>{t('inventory.group_purchases', 'Purchases')}</SecondaryNavGroupLabel>
      {purchaseItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}
    </SecondarySidebarShell>
  );
};

// Renders the horizontal mobile navigation strip for the /inventory workspace
export const InventoryMobileStrip = () => {
  const { mobileItems } = useInventoryNav();
  return <SecondaryMobileStrip items={mobileItems} />;
};

export default InventorySidebar;
