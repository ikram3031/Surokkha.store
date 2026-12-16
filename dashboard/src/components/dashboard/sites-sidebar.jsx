import { useLocation } from 'react-router-dom';
import { LayoutGrid, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useSitesData } from '@/pages/sites/useSitesData';
import { isSandboxMode } from '@/lib/sandbox';
import { getBrandInitials } from '@/pages/dashboard/settings/whiteLabel/whiteLabelUtils';
import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Renders the secondary contextual sidebar for the multi-storefront Sites workspace
export const SitesSidebar = ({ className = '' }) => {
  const { pathname } = useLocation();
  const setAddSiteModalOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { sites, isLoading } = useSitesData();
  const sandbox = isSandboxMode();

  const isAllSites = pathname === '/sites' || pathname === '/sites/';

  const addAction = (
    <button
      type="button"
      onClick={() => setAddSiteModalOpen(true)}
      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-primary/90 transition-colors shadow-sm shrink-0 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
      <span>Add Site</span>
    </button>
  );

  return (
    <SecondarySidebarShell
      eyebrow="Multi-Storefront"
      title="Sites Workspace"
      ariaLabel="Sites Workspace Navigation"
      action={addAction}
      className={className}
    >
      <SecondaryNavLink
        to="/sites"
        active={isAllSites}
        icon={LayoutGrid}
        label="Sites"
        subtitle="/sites"
        badge={sites.length}
      />

      <SecondaryNavGroupLabel
        right={
          <span
            className={cn(
              'text-[10px] font-mono font-semibold',
              sandbox ? 'text-success' : 'text-primary'
            )}
          >
            {sandbox ? 'SANDBOX' : 'LIVE DB'}
          </span>
        }
      >
        Configured Storefronts
      </SecondaryNavGroupLabel>

      {isLoading ? (
        <div className="space-y-2 pt-1">
          <div className="h-14 rounded-xl bg-sidebar border border-sidebar-border animate-pulse" />
          <div className="h-14 rounded-xl bg-sidebar border border-sidebar-border animate-pulse" />
        </div>
      ) : (
        <div className="space-y-1">
          {sites.map((site) => {
            const targetPath = `/sites/${site.slug}`;
            const isActiveSite = pathname === targetPath || pathname.startsWith(`${targetPath}/`);
            const isLive = site.status !== 'inactive';
            const prefixLabel = site.orderPrefix || getBrandInitials(site.name);

            return (
              <SecondaryNavLink
                key={site._id || site.slug}
                to={targetPath}
                active={isActiveSite}
                dotTone={isLive ? 'success' : 'warning'}
                label={site.name}
                subtitle={site.domain}
                badge={prefixLabel}
              />
            );
          })}
        </div>
      )}
    </SecondarySidebarShell>
  );
};

// Renders a compact horizontal Sites switcher bar on mobile viewports below md
export const SitesMobileStrip = () => {
  const { pathname } = useLocation();
  const setAddSiteModalOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { sites } = useSitesData();
  const isAllSites = pathname === '/sites' || pathname === '/sites/';

  const items = [
    {
      to: '/sites',
      label: `Sites (${sites.length})`,
      icon: LayoutGrid,
      active: isAllSites,
    },
    ...sites.map((site) => {
      const target = `/sites/${site.slug}`;
      return {
        to: target,
        label: site.name,
        dotTone: site.status !== 'inactive' ? 'success' : 'warning',
        active: pathname === target || pathname.startsWith(`${target}/`),
      };
    }),
  ];

  const addButton = (
    <button
      type="button"
      onClick={() => setAddSiteModalOpen(true)}
      className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
    >
      <Plus className="h-3.5 w-3.5" />
      <span>Add</span>
    </button>
  );

  return <SecondaryMobileStrip items={items} action={addButton} />;
};

export default SitesSidebar;
