import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FileText, Filter, LayoutDashboard, List, Package, Radio, Send, Settings, Timer } from 'lucide-react';

import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Builds navigation links and mobile items for the /analytics workspace
export const useAnalyticsNav = () => {
  const { t } = useTranslation();
  const { pathname } = useLocation();

  const primaryItems = [
    {
      to: '/analytics/live',
      active: pathname.startsWith('/analytics/live'),
      icon: Radio,
      label: t('analytics.live', 'Live Today'),
    },
    {
      to: '/analytics/overview',
      active: pathname.startsWith('/analytics/overview'),
      icon: LayoutDashboard,
      label: t('analytics.overview', 'Overview'),
    },
    {
      to: '/analytics/conversion',
      active: pathname.startsWith('/analytics/conversion'),
      icon: Filter,
      label: t('analytics.conversion', 'Conversion Details'),
    },
    {
      to: '/analytics/products',
      active: pathname.startsWith('/analytics/products'),
      icon: Package,
      label: t('analytics.products', 'Product Rankings'),
    },
    {
      to: '/analytics/pages',
      active: pathname.startsWith('/analytics/pages'),
      icon: FileText,
      label: t('analytics.pages', 'Pages'),
    },
    {
      to: '/analytics/capi',
      active: pathname === '/analytics/capi',
      icon: Send,
      label: t('analytics.capi', 'Meta Events'),
    },
  ];

  const capiSubItems = [
    {
      to: '/analytics/capi/logs',
      active: pathname.startsWith('/analytics/capi/logs'),
      icon: List,
      label: t('analytics.capi_logs', 'Events Log'),
    },
    {
      to: '/analytics/capi/drip',
      active: pathname.startsWith('/analytics/capi/drip'),
      icon: Timer,
      label: t('analytics.capi_drip', 'One-Time Drip'),
    },
    {
      to: '/analytics/settings',
      active: pathname.startsWith('/analytics/settings'),
      icon: Settings,
      label: t('analytics.settings', 'Settings'),
    },
  ];

  return {
    t,
    primaryItems,
    capiSubItems,
    mobileItems: [...primaryItems, ...capiSubItems],
  };
};

// Renders the contextual secondary sidebar for the /analytics Insights workspace
export const AnalyticsSidebar = ({ className = '' } = {}) => {
  const { t, primaryItems, capiSubItems } = useAnalyticsNav();

  return (
    <SecondarySidebarShell
      eyebrow="Insights"
      title={t('analytics.workspace', 'Analytics')}
      subtitle="Live traffic, funnels & Meta CAPI"
      className={className}
    >
      <SecondaryNavGroupLabel>{t('analytics.group_store', 'Store')}</SecondaryNavGroupLabel>
      {primaryItems.map((item) => (
        <SecondaryNavLink key={item.to} {...item} />
      ))}
      <div className="pl-4 space-y-1">
        {capiSubItems.map((item) => (
          <SecondaryNavLink key={item.to} {...item} />
        ))}
      </div>
    </SecondarySidebarShell>
  );
};

// Renders the horizontal mobile navigation strip for the /analytics workspace
export const AnalyticsMobileStrip = () => {
  const { mobileItems } = useAnalyticsNav();
  return <SecondaryMobileStrip items={mobileItems} />;
};

export default AnalyticsSidebar;
