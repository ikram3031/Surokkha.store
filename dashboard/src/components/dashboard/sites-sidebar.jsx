import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronDown, LayoutGrid, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useSitesData } from '@/pages/sites/useSitesData';
import { SITE_SECTIONS } from '@/pages/sites/siteSections';
import { isSandboxMode } from '@/lib/sandbox';
import { getBrandInitials } from '@/pages/sites/siteUtils';
import {
  SecondaryMobileStrip,
  SecondaryNavGroupLabel,
  SecondaryNavLink,
  SecondarySidebarShell,
} from './secondary-sidebar-shell';

// Extracts the active site slug from a /sites/:slug pathname
const extractSiteSlug = (pathname) => {
  const match = pathname.match(/^\/sites\/([^/]+)/);
  return match ? match[1] : null;
};

// Renders the secondary contextual sidebar for the multi-storefront Sites workspace
export const SitesSidebar = ({ className = '' }) => {
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const setAddSiteModalOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { sites, isLoading } = useSitesData();
  const sandbox = isSandboxMode();

  const isAllSites = pathname === '/sites' || pathname === '/sites/';
  const activeSlug = extractSiteSlug(pathname);
  const requestedTab = searchParams.get('tab');
  const activeTab = SITE_SECTIONS.some((s) => s.key === requestedTab) ? requestedTab : 'general';

  const [expandedSlug, setExpandedSlug] = useState(activeSlug);

  useEffect(() => {
    if (activeSlug) {
      setExpandedSlug(activeSlug);
    }
  }, [activeSlug]);

  const handleToggleSite = (siteSlug) => {
    if (activeSlug === siteSlug) {
      setExpandedSlug((prev) => (prev === siteSlug ? null : siteSlug));
      return;
    }
    setExpandedSlug(siteSlug);
    navigate(`/sites/${siteSlug}?tab=general`);
  };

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
        <div className="space-y-1.5">
          {sites.map((site) => {
            const isActiveSite = activeSlug === site.slug || activeSlug === site._id;
            const isExpanded = expandedSlug === site.slug;
            const isLive = site.status !== 'inactive';
            const hasTestCode = Boolean(site.pixel?.testEventCode?.trim());
            const prefixLabel = site.orderPrefix || getBrandInitials(site.name);

            return (
              <div key={site._id || site.slug} className="space-y-1">
                <button
                  type="button"
                  onClick={() => handleToggleSite(site.slug)}
                  aria-expanded={isExpanded}
                  className={cn(
                    'group relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer',
                    isActiveSite
                      ? 'border-primary/45 bg-primary/12 text-sidebar-foreground shadow-xs'
                      : 'border-transparent text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                  )}
                >
                  {isActiveSite && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
                  )}
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={cn(
                        'h-2 w-2 rounded-full shrink-0',
                        isLive ? 'bg-success' : 'bg-warning'
                      )}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-sidebar-foreground truncate leading-tight">
                        {site.name}
                      </div>
                      <div className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
                        {site.domain}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={cn(
                        'px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-semibold',
                        isActiveSite
                          ? 'bg-primary/15 border-primary/40 text-primary'
                          : 'bg-sidebar border-sidebar-border text-muted-foreground'
                      )}
                    >
                      {prefixLabel}
                    </span>
                    <ChevronDown
                      className={cn(
                        'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200',
                        isExpanded && 'rotate-180 text-primary'
                      )}
                    />
                  </div>
                </button>

                <div
                  className={cn(
                    'grid transition-[grid-template-rows] duration-200 ease-out',
                    isExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                  )}
                >
                  <div className={cn('min-h-0 overflow-hidden', isExpanded ? 'visible' : 'invisible')}>
                    <div className="ml-3.5 pl-2.5 border-l border-sidebar-border space-y-0.5 py-1">
                      {SITE_SECTIONS.map((section) => {
                        const Icon = section.icon;
                        const isSectionActive = isActiveSite && activeTab === section.key;

                        return (
                          <Link
                            key={section.key}
                            to={`/sites/${site.slug}?tab=${section.key}`}
                            className={cn(
                              'group/sub flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors',
                              isSectionActive
                                ? 'bg-primary/15 text-primary font-semibold'
                                : 'text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground font-medium'
                            )}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <Icon
                                className={cn(
                                  'h-3.5 w-3.5 shrink-0',
                                  isSectionActive
                                    ? 'text-primary'
                                    : 'text-muted-foreground group-hover/sub:text-primary'
                                )}
                              />
                              <span className="truncate">{section.label}</span>
                            </span>
                            {section.key === 'pixels' && (
                              <span
                                className={cn(
                                  'h-1.5 w-1.5 rounded-full shrink-0',
                                  hasTestCode ? 'bg-warning animate-pulse' : 'bg-success'
                                )}
                              />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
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
  const [searchParams] = useSearchParams();
  const setAddSiteModalOpen = useDashboardStore((state) => state.setAddSiteModalOpen);
  const { sites } = useSitesData();

  const activeSlug = extractSiteSlug(pathname);
  const requestedTab = searchParams.get('tab');
  const activeTab = SITE_SECTIONS.some((s) => s.key === requestedTab) ? requestedTab : 'general';

  if (activeSlug) {
    const sectionItems = [
      {
        to: '/sites',
        label: 'Sites',
        icon: ArrowLeft,
        active: false,
      },
      ...SITE_SECTIONS.map((section) => ({
        to: `/sites/${activeSlug}?tab=${section.key}`,
        label: section.label,
        icon: section.icon,
        active: activeTab === section.key,
      })),
    ];
    return <SecondaryMobileStrip items={sectionItems} />;
  }

  const isAllSites = pathname === '/sites' || pathname === '/sites/';
  const items = [
    {
      to: '/sites',
      label: `Sites (${sites.length})`,
      icon: LayoutGrid,
      active: isAllSites,
    },
    ...sites.map((site) => ({
      to: `/sites/${site.slug}?tab=general`,
      label: site.name,
      dotTone: site.status !== 'inactive' ? 'success' : 'warning',
      active: false,
    })),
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
