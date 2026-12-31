import React, { useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Home,
  Menu,
  Package,
  PanelRight,
  Search,
} from 'lucide-react';
import { useSidebar } from '@/components/ui/sidebar';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import { useProductCollections, ITEMS_COLLECTION_CONFIG } from '@/config/productCollections';
import { STATIC_PALETTE_ITEMS, RECENT_STORAGE_KEY } from '@/components/dashboard/header';
import { useSitesNav } from '@/components/dashboard/sites-sidebar';
import { useSettingsNav } from '@/components/dashboard/settings-sidebar';
import { useInventoryNav } from '@/components/dashboard/inventory-sidebar';
import { useAnalyticsNav } from '@/components/dashboard/analytics-sidebar';
import { useFinanceNav } from '@/components/dashboard/finance-sidebar';
import { useBlogNav } from '@/components/dashboard/blog-sidebar';
import { useWhatsAppAccounts } from '@/hooks/use-whatsapp-accounts';
import { cn } from '@/lib/utils';

const WORKSPACE_META = {
  sites: { labelKey: 'nav.sites', fallback: 'Sites' },
  settings: { labelKey: 'nav.settings', fallback: 'Settings' },
  inventory: { labelKey: 'nav.inventory_workspace', fallback: 'Inventory' },
  analytics: { labelKey: 'nav.analytics', fallback: 'Analytics' },
  finance: { labelKey: 'nav.finance', fallback: 'Finance' },
  blog: { labelKey: 'nav.blog', fallback: 'Blog' },
  whatsapp: { labelKey: 'nav.whatsapp_inboxes', fallback: 'Inboxes' },
};

// Safely reads recently visited page paths from localStorage
const readRecentPaths = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((p) => typeof p === 'string') : [];
  } catch {
    return [];
  }
};

// Renders vertical navigation items inside the mobile right drawer
const DrawerNavList = ({ items, onSelect }) => (
  <div className="space-y-1">
    {items.map((item) => {
      const Icon = item.icon;
      return (
        <Link
          key={item.to}
          to={item.to}
          onClick={onSelect}
          className={cn(
            'flex min-h-12 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
            item.danger
              ? 'border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20'
              : item.active
                ? 'bg-primary/12 text-primary font-semibold'
                : 'text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
          )}
        >
          {item.dotTone && (
            <span
              className={cn(
                'h-2 w-2 shrink-0 rounded-full',
                item.dotTone === 'success' && 'bg-success',
                item.dotTone === 'warning' && 'bg-warning',
                item.dotTone === 'destructive' && 'bg-destructive'
              )}
            />
          )}
          {Icon && (
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                item.danger ? 'text-destructive' : item.active ? 'text-primary' : 'text-muted-foreground'
              )}
            />
          )}
          <span className="min-w-0 flex-1 truncate">
            <span className="block truncate">{item.label}</span>
            {item.subtitle && (
              <span className="block truncate text-[11px] font-normal text-muted-foreground">
                {item.subtitle}
              </span>
            )}
          </span>
          {item.active ? (
            <Check className="h-4 w-4 shrink-0 text-primary" />
          ) : (
            <ChevronRight
              className={cn('h-4 w-4 shrink-0', item.danger ? 'text-destructive' : 'text-muted-foreground')}
            />
          )}
        </Link>
      );
    })}
  </div>
);

// Renders Sites workspace navigation inside the mobile right drawer
const SitesDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useSitesNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders Settings workspace navigation inside the mobile right drawer
const SettingsDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useSettingsNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders Inventory workspace navigation inside the mobile right drawer
const InventoryDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useInventoryNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders Analytics workspace navigation inside the mobile right drawer
const AnalyticsDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useAnalyticsNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders Finance workspace navigation inside the mobile right drawer
const FinanceDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useFinanceNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders WhatsApp inboxes inside the mobile right drawer
const WhatsAppDrawerLinks = ({ onSelect }) => {
  const location = useLocation();
  const currentAccountId = new URLSearchParams(location.search).get('accountId') || 'default';
  const { data: accounts = [] } = useWhatsAppAccounts(true);
  const items = accounts.map((acc) => ({
    to: `/dashboard/tools/whatsapp?accountId=${encodeURIComponent(acc.accountId)}`,
    label: acc.name,
    subtitle: acc.connectedPhone ? `+${acc.connectedPhone}` : (acc.status === 'connected' ? 'Connected' : 'Disconnected'),
    dotTone: acc.status === 'connected' ? 'success' : (acc.status === 'connecting' || acc.status === 'qr' ? 'warning' : 'destructive'),
    active: currentAccountId === acc.accountId,
  }));
  return <DrawerNavList items={items} onSelect={onSelect} />;
};

// Renders Blog workspace navigation inside the mobile right drawer
const BlogDrawerLinks = ({ onSelect }) => {
  const { mobileItems } = useBlogNav();
  return <DrawerNavList items={mobileItems} onSelect={onSelect} />;
};

// Renders RBAC-filtered recently visited pages from localStorage inside the mobile right drawer
const RecentPagesDrawerLinks = ({ onSelect }) => {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { collections: productCollections } = useProductCollections();

  const allPaletteItems = useMemo(() => {
    const hasItems = productCollections.some((col) => col.key === 'items' || col.collection === 'items');
    const cols = hasItems ? productCollections : [...productCollections, ITEMS_COLLECTION_CONFIG];
    const collectionItems = cols.map((col) => ({
      id: `col-${col.key}`,
      label: col.key === 'items' ? 'Shared Items' : col.siteName,
      group: 'Catalog',
      path: col.route,
      menuKey: col.menuKey,
      icon: Package,
    }));
    return [...STATIC_PALETTE_ITEMS, ...collectionItems].filter(
      (item) => !item.menuKey || hasMenuAccess(user, item.menuKey)
    );
  }, [productCollections, user]);

  const recentItems = useMemo(() => {
    const paths = readRecentPaths();
    const byPath = new Map();
    allPaletteItems.forEach((item) => {
      if (!byPath.has(item.path)) byPath.set(item.path, item);
    });
    return paths
      .map((p) => byPath.get(p))
      .filter(Boolean)
      .map((item) => ({
        to: item.path,
        label: item.label,
        subtitle: item.group,
        icon: item.icon || Clock,
        active: item.path === pathname,
      }));
  }, [allPaletteItems, pathname]);

  if (recentItems.length === 0) {
    return (
      <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/20 px-3 py-6 text-center text-xs text-muted-foreground">
        {t('nav.no_recent_pages', 'No recent pages visited yet.')}
      </div>
    );
  }

  return <DrawerNavList items={recentItems} onSelect={onSelect} />;
};

// Renders the mobile bottom navigation dock and contextual right-side drawer
export const MobileBottomNav = ({ activeWorkspace = null }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const { openMobile, setOpenMobile } = useSidebar();
  const isPaletteOpen = useDashboardStore((state) => state.isPaletteOpen);
  const setPaletteOpen = useDashboardStore((state) => state.setPaletteOpen);
  const isRightDrawerOpen = useDashboardStore((state) => state.isRightDrawerOpen);
  const setRightDrawerOpen = useDashboardStore((state) => state.setRightDrawerOpen);
  const mobileActionBarCount = useDashboardStore((state) => state.mobileActionBarCount);

  useEffect(() => {
    setRightDrawerOpen(false);
  }, [pathname, search, setRightDrawerOpen]);

  if (mobileActionBarCount > 0) {
    return null;
  }

  const workspaceMeta = activeWorkspace ? WORKSPACE_META[activeWorkspace] : null;
  const rightButtonLabel = workspaceMeta
    ? t(workspaceMeta.labelKey, workspaceMeta.fallback)
    : t('nav.recent', 'Recent');
  const drawerTitle = workspaceMeta
    ? t(workspaceMeta.labelKey, workspaceMeta.fallback)
    : t('nav.recent_pages', 'Recent Pages');
  const RightIcon = workspaceMeta ? PanelRight : Clock;

  const handleMenuClick = () => {
    const next = !openMobile;
    if (next) {
      setRightDrawerOpen(false);
      setPaletteOpen(false);
    }
    setOpenMobile(next);
  };

  const handleBackClick = () => {
    if (openMobile || isRightDrawerOpen || isPaletteOpen) {
      setOpenMobile(false);
      setRightDrawerOpen(false);
      setPaletteOpen(false);
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  const handleHomeClick = () => {
    setOpenMobile(false);
    setRightDrawerOpen(false);
    setPaletteOpen(false);
    navigate('/dashboard');
  };

  const handleSearchClick = () => {
    const next = !isPaletteOpen;
    if (next) {
      setOpenMobile(false);
      setRightDrawerOpen(false);
    }
    setPaletteOpen(next);
  };

  const handleRightClick = () => {
    const next = !isRightDrawerOpen;
    if (next) {
      setOpenMobile(false);
      setPaletteOpen(false);
    }
    setRightDrawerOpen(next);
  };

  const closeRightDrawer = () => {
    setRightDrawerOpen(false);
  };

  return (
    <>
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed inset-x-0 bottom-0 z-40 dark v2-shell border-t border-sidebar-border bg-sidebar text-sidebar-foreground px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-7px_24px_rgba(0,0,0,0.18)]"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleMenuClick}
            className={cn(
              'flex flex-1 min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer',
              openMobile ? 'text-primary' : 'text-muted-foreground hover:text-sidebar-foreground'
            )}
            aria-label={t('nav.menu', 'Menu')}
          >
            <Menu className="h-[21px] w-[21px]" />
            <span>{t('nav.menu', 'Menu')}</span>
          </button>

          <button
            type="button"
            onClick={handleBackClick}
            className="flex flex-1 min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold text-destructive hover:bg-destructive/10 transition-colors cursor-pointer"
            aria-label={t('common.back', 'Back')}
          >
            <ArrowLeft className="h-[21px] w-[21px]" />
            <span>{t('common.back', 'Back')}</span>
          </button>

          <button
            type="button"
            onClick={handleHomeClick}
            className="flex flex-1 min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold text-sidebar-foreground transition-colors cursor-pointer"
            aria-label={t('nav.home', 'Home')}
          >
            <span className="inline-flex items-center justify-center rounded-2xl bg-primary px-3.5 py-1.5 text-primary-foreground shadow-xs">
              <Home className="h-[19px] w-[19px]" />
            </span>
            <span>{t('nav.home', 'Home')}</span>
          </button>

          <button
            type="button"
            onClick={handleSearchClick}
            className={cn(
              'flex flex-1 min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer',
              isPaletteOpen ? 'text-primary' : 'text-muted-foreground hover:text-sidebar-foreground'
            )}
            aria-label={t('common.search', 'Search')}
          >
            <Search className="h-[21px] w-[21px]" />
            <span>{t('common.search', 'Search')}</span>
          </button>

          <button
            type="button"
            onClick={handleRightClick}
            className={cn(
              'flex flex-1 min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer',
              isRightDrawerOpen ? 'text-primary' : 'text-muted-foreground hover:text-sidebar-foreground'
            )}
            aria-label={rightButtonLabel}
          >
            <RightIcon className="h-[21px] w-[21px]" />
            <span className="truncate max-w-full px-1">{rightButtonLabel}</span>
          </button>
        </div>
      </nav>

      <Sheet open={isRightDrawerOpen} onOpenChange={setRightDrawerOpen}>
        <SheetContent
          side="right"
          className="dark v2-shell w-[85vw] max-w-[328px] sm:max-w-[328px] bg-sidebar text-sidebar-foreground border-l border-sidebar-border p-4 overflow-y-auto"
        >
          <SheetHeader className="p-0 pr-9 pb-3 border-b border-sidebar-border">
            <SheetTitle className="text-base font-bold text-sidebar-foreground">
              {drawerTitle}
            </SheetTitle>
            <SheetDescription className="sr-only">
              {workspaceMeta ? `${drawerTitle} navigation links` : 'Recently visited pages'}
            </SheetDescription>
          </SheetHeader>

          <div className="pt-1 pb-6">
            {activeWorkspace === 'sites' && <SitesDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'settings' && <SettingsDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'inventory' && <InventoryDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'analytics' && <AnalyticsDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'finance' && <FinanceDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'blog' && <BlogDrawerLinks onSelect={closeRightDrawer} />}
            {activeWorkspace === 'whatsapp' && <WhatsAppDrawerLinks onSelect={closeRightDrawer} />}
            {!activeWorkspace && <RecentPagesDrawerLinks onSelect={closeRightDrawer} />}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
};

export default MobileBottomNav;
