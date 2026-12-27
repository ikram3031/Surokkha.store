import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Activity,
  Clock,
  CreditCard,
  Globe,
  Images,
  Landmark,
  LayoutDashboard,
  LifeBuoy,
  Mail,
  MessageCircle,
  Newspaper,
  Package,
  PanelLeftIcon,
  PlusCircle,
  RotateCw,
  Search,
  Send,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Star,
  Terminal,
  Trash2,
  TrendingUp,
  Truck,
  User,
  Users,
  Warehouse,
  X,
  Zap,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { LanguageToggle } from '@/components/LanguageToggle';
import { NotificationBell } from './NotificationBell';
import { CacheCleanButton } from './CacheCleanButton';
import { BrandLogo } from '@/components/BrandLogo';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { isSandboxMode } from '@/lib/sandbox';
import { useAuth } from '@/lib/auth-context';
import { hasMenuAccess } from '@/lib/rbac';
import { useProductCollections, ITEMS_COLLECTION_CONFIG } from '@/config/productCollections';
import { cn } from '@/lib/utils';

const RECENT_STORAGE_KEY = 'dashboard_recent_pages';
const PINNED_STORAGE_KEY = 'dashboard_pinned_pages';
const MAX_RECENT_PAGES = 6;

const STATIC_PALETTE_ITEMS = [
  { id: 'action-new-order', label: 'New In-Store Order', group: 'Quick Actions', path: '/dashboard/orders/new', keywords: 'pos create order bill', menuKey: 'orders.new', icon: PlusCircle, isQuickAction: true },
  { id: 'action-new-custom-order', label: 'New Custom Order', group: 'Quick Actions', path: '/dashboard/orders/custom/new', keywords: 'custom order create', menuKey: 'orders.custom-new', icon: PlusCircle, isQuickAction: true },
  { id: 'action-new-product', label: 'New Product', group: 'Quick Actions', path: '/dashboard/products/new', keywords: 'add product catalog', menuKey: 'products.new', icon: PlusCircle, isQuickAction: true },
  { id: 'action-meta-catalog', label: 'Meta Catalog & Storefronts', group: 'Quick Actions', path: '/sites', keywords: 'facebook meta catalog pixel sites', menuKey: 'settings.business', icon: Globe, isQuickAction: true },
  { id: 'action-pathao', label: 'Pathao Parcels & Same Day', group: 'Quick Actions', path: '/dashboard/pathao', keywords: 'courier delivery pathao', menuKey: 'orders.pathao', icon: Truck, isQuickAction: true },
  { id: 'route-overview', label: 'Overview', group: 'Main', path: '/dashboard', keywords: 'home dashboard kpi sales', menuKey: 'overview', icon: LayoutDashboard },
  { id: 'route-webmail', label: 'Webmail & Inquiries', group: 'Communication', path: '/dashboard/tools/messages', keywords: 'email inbox mail contact', menuKey: 'tools.messages', icon: Mail },
  { id: 'route-support', label: 'Support Desk', group: 'Communication', path: '/dashboard/tools/support', keywords: 'tickets help engineering', menuKey: 'tools.support', icon: LifeBuoy },
  { id: 'route-whatsapp', label: 'WhatsApp Inbox', group: 'Communication', path: '/dashboard/tools/whatsapp', keywords: 'chat wa messages', menuKey: 'tools.support', icon: MessageCircle },
  { id: 'route-marketing', label: 'Marketing Messages', group: 'Communication', path: '/dashboard/tools/marketing-messages', keywords: 'whatsapp campaign broadcast', menuKey: 'tools.support', icon: Send },
  { id: 'route-orders', label: 'Orders List', group: 'Sell', path: '/dashboard/orders', keywords: 'orders sales tracking', menuKey: 'orders.list', icon: ShoppingBag },
  { id: 'route-custom-orders', label: 'Custom Orders', group: 'Sell', path: '/dashboard/orders/custom', keywords: 'custom orders', menuKey: 'orders.custom', icon: ShoppingBag },
  { id: 'route-leads', label: 'Order Leads', group: 'Sell', path: '/dashboard/orders/leads', keywords: 'leads incomplete', menuKey: 'orders.list', icon: Users },
  { id: 'route-instore', label: 'In-Store Orders', group: 'Sell', path: '/dashboard/orders/in-store', keywords: 'pos instore', menuKey: 'orders.instore', icon: ShoppingBag },
  { id: 'route-abandoned', label: 'Abandoned Checkouts', group: 'Sell', path: '/dashboard/orders/abandoned', keywords: 'abandoned cart checkout', menuKey: 'orders.list', icon: ShoppingCart },
  { id: 'route-spam', label: 'Spam List', group: 'Sell', path: '/dashboard/orders/spamlist', keywords: 'fraud fake block', menuKey: 'orders.spamlist', icon: Zap },
  { id: 'route-pathao-parcels', label: 'Pathao Parcels', group: 'Logistics', path: '/dashboard/pathao/parcels', keywords: 'courier parcels', menuKey: 'orders.pathao', icon: Package },
  { id: 'route-pathao-sameday', label: 'Pathao Same Day Order', group: 'Logistics', path: '/dashboard/pathao/same-day', keywords: 'same day courier', menuKey: 'orders.pathao', icon: Zap },
  { id: 'route-customers', label: 'Customer List', group: 'Sell', path: '/dashboard/members', keywords: 'customers buyers', menuKey: 'members', icon: Users },
  { id: 'route-members', label: 'Registered Members', group: 'Sell', path: '/dashboard/registered-members', keywords: 'members accounts', menuKey: 'members', icon: Users },
  { id: 'route-reviews', label: 'Reviews', group: 'Sell', path: '/dashboard/reviews', keywords: 'ratings testimonials', menuKey: 'reviews', icon: Star },
  { id: 'route-categories', label: 'Categories', group: 'Catalog', path: '/dashboard/products/categories', keywords: 'categories taxonomy', menuKey: 'products.categories', icon: Package },
  { id: 'route-brands', label: 'Brands', group: 'Catalog', path: '/dashboard/products/brands', keywords: 'brands', menuKey: 'products.brands', icon: CreditCard },
  { id: 'route-attributes', label: 'Attributes', group: 'Catalog', path: '/dashboard/products/attributes', keywords: 'variants size color', menuKey: 'products.attributes', icon: Package },
  { id: 'route-coupons', label: 'Coupons', group: 'Promotions', path: '/dashboard/products/coupons', keywords: 'discount promo code', menuKey: 'products.coupons', icon: CreditCard },
  { id: 'route-group-offers', label: 'Group Offers', group: 'Promotions', path: '/dashboard/products/group-offers', keywords: 'offers bundle', menuKey: 'products.coupons', icon: CreditCard },
  { id: 'route-direct-offers', label: 'Direct Offers', group: 'Promotions', path: '/dashboard/products/direct-offers', keywords: 'direct offers', menuKey: 'products.coupons', icon: CreditCard },
  { id: 'route-showcases', label: 'Product Showcases', group: 'Promotions', path: '/dashboard/settings/products', keywords: 'featured showcase', menuKey: 'products.showcases', icon: Package },
  { id: 'route-analytics', label: 'Analytics Workspace', group: 'Analytics', path: '/analytics', keywords: 'live conversion capi', menuKey: 'products.list', icon: TrendingUp },
  { id: 'route-inventory', label: 'Inventory Workspace', group: 'Inventory', path: '/inventory', keywords: 'stock purchases vendors movements', menuKey: 'inventory', icon: Warehouse },
  { id: 'route-finance-balance', label: 'Finance Balance', group: 'Finance', path: '/finance/balance', keywords: 'accounts ledger balance', menuKey: 'accounts.balance', icon: Landmark },
  { id: 'route-finance-bills', label: 'Bills & Expenses', group: 'Finance', path: '/finance/bills', keywords: 'bills expenses', menuKey: 'accounts.bills', icon: Landmark },
  { id: 'route-finance-payments', label: 'Payments', group: 'Finance', path: '/finance/payments', keywords: 'payments receipts', menuKey: 'accounts.payments', icon: Landmark },
  { id: 'route-finance-reports', label: 'Finance Reports', group: 'Finance', path: '/finance/reports', keywords: 'reports p&l export', menuKey: 'reports', icon: Landmark },
  { id: 'route-blog', label: 'Blog & SEO', group: 'Content', path: '/blog', keywords: 'posts articles seo', menuKey: 'blog', icon: Newspaper },
  { id: 'route-media', label: 'All Media', group: 'System', path: '/dashboard/media', keywords: 'images uploads assets', menuKey: 'tools.media', icon: Images },
  { id: 'route-resize', label: 'Bulk Image Resize', group: 'System', path: '/dashboard/tools/bulk-image-resize', keywords: 'webp compress resize', menuKey: 'tools.bulk-image-resize', icon: Images },
  { id: 'route-settings', label: 'Settings', group: 'System', path: '/settings', keywords: 'config couriers smtp meta pixel', menuKey: 'settings', icon: Settings },
  { id: 'route-cf', label: 'Cloudflare Analytics', group: 'System', path: '/dashboard/cloudflare-analytics', keywords: 'cloudflare traffic cdn', menuKey: 'analytics', icon: TrendingUp },
  { id: 'route-activity', label: 'Activity Logs', group: 'System', path: '/dashboard/activity-logs', keywords: 'audit trail', menuKey: 'activity-logs', icon: Activity },
  { id: 'route-logs', label: 'System Logs', group: 'System', path: '/dashboard/logs', keywords: 'server errors logs', menuKey: 'logs', icon: Terminal },
  { id: 'route-trash', label: 'Trash', group: 'System', path: '/dashboard/trash', keywords: 'deleted restore', menuKey: 'trash', icon: Trash2 },
  { id: 'route-profile', label: 'Profile', group: 'Account', path: '/dashboard/profile', keywords: 'account password avatar', menuKey: null, icon: User },
];

// Safely reads a JSON array of strings from localStorage
const readStoredPaths = (storageKey) => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((p) => typeof p === 'string') : [];
  } catch {
    return [];
  }
};

// Safely writes a JSON array of strings to localStorage
const writeStoredPaths = (storageKey, paths) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(paths));
  } catch {
    return;
  }
};

// Renders the top navigation header containing search command palette, refresh, language, theme toggle, and notifications
export const Header = ({ hasSecondarySidebar = false }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentPaths, setRecentPaths] = useState(() => readStoredPaths(RECENT_STORAGE_KEY));
  const [pinnedPaths, setPinnedPaths] = useState(() => readStoredPaths(PINNED_STORAGE_KEY));
  const { isMobile } = useSidebar();
  const toggleSecondarySidebar = useDashboardStore((state) => state.toggleSecondarySidebar);
  const { collections: productCollections } = useProductCollections();

  const allPaletteItems = useMemo(() => {
    const hasItems = productCollections.some((col) => col.key === 'items' || col.collection === 'items');
    const cols = hasItems ? productCollections : [...productCollections, ITEMS_COLLECTION_CONFIG];
    const collectionItems = cols.map((col) => ({
      id: `col-${col.key}`,
      label: col.key === 'items' ? 'Shared Items' : col.siteName,
      group: 'Catalog',
      path: col.route,
      keywords: `${col.siteName} ${col.prefix} ${col.domain || ''} products catalog`,
      menuKey: col.menuKey,
      badge: col.prefix,
      icon: Package,
    }));
    const combined = [...STATIC_PALETTE_ITEMS, ...collectionItems];
    return combined.filter((item) => !item.menuKey || hasMenuAccess(user, item.menuKey));
  }, [productCollections, user]);

  useEffect(() => {
    const match = allPaletteItems.find((item) => item.path === pathname);
    if (!match) return;
    setRecentPaths((prev) => {
      const next = [match.path, ...prev.filter((p) => p !== match.path)].slice(0, MAX_RECENT_PAGES);
      writeStoredPaths(RECENT_STORAGE_KEY, next);
      return next;
    });
  }, [pathname, allPaletteItems]);

  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  useEffect(() => {
    if (paletteOpen) {
      setSearchQuery('');
      setActiveIndex(0);
    }
  }, [paletteOpen]);

  const displayedItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const pinnedSet = new Set(pinnedPaths);
    const byPath = new Map();
    allPaletteItems.forEach((item) => {
      if (!byPath.has(item.path)) byPath.set(item.path, item);
    });

    if (!q) {
      const pinned = pinnedPaths
        .map((p) => byPath.get(p))
        .filter(Boolean)
        .map((item) => ({ ...item, section: 'Pinned Favourites' }));
      const recent = recentPaths
        .filter((p) => !pinnedSet.has(p))
        .map((p) => byPath.get(p))
        .filter(Boolean)
        .map((item) => ({ ...item, section: 'Recent Pages' }));
      const quick = allPaletteItems
        .filter((item) => item.isQuickAction && !pinnedSet.has(item.path))
        .map((item) => ({ ...item, section: 'Quick Actions' }));
      const rest = allPaletteItems
        .filter((item) => !item.isQuickAction && !pinnedSet.has(item.path) && !recentPaths.includes(item.path))
        .slice(0, 8)
        .map((item) => ({ ...item, section: 'All Pages' }));
      return [...pinned, ...recent, ...quick, ...rest];
    }

    return allPaletteItems
      .filter((item) => {
        const hay = `${item.label} ${item.group} ${item.path} ${item.keywords || ''} ${item.badge || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .map((item) => ({
        ...item,
        section: pinnedSet.has(item.path) ? 'Pinned Favourites' : item.group,
      }));
  }, [allPaletteItems, searchQuery, pinnedPaths, recentPaths]);

  useEffect(() => {
    if (activeIndex >= displayedItems.length) {
      setActiveIndex(0);
    }
  }, [displayedItems.length, activeIndex]);

  // Refreshes active react-query caches with brief spinner feedback
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries();
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 500);
    }
  };

  // Navigates to a selected command palette target and closes the dialog
  const handleSelectRoute = (path) => {
    setPaletteOpen(false);
    navigate(path);
  };

  // Toggles a route path in the persistent pinned favourites list
  const handleTogglePin = (e, path) => {
    e.stopPropagation();
    setPinnedPaths((prev) => {
      const next = prev.includes(path) ? prev.filter((p) => p !== path) : [path, ...prev];
      writeStoredPaths(PINNED_STORAGE_KEY, next);
      return next;
    });
  };

  // Handles keyboard arrow and enter navigation inside the command palette input
  const handlePaletteKeyDown = (e) => {
    if (displayedItems.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % displayedItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + displayedItems.length) % displayedItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = displayedItems[activeIndex];
      if (target) handleSelectRoute(target.path);
    }
  };

  return (
    <header className="dark v2-shell sticky top-0 z-30 flex h-14 sm:h-16 shrink-0 items-center justify-between gap-2 sm:gap-4 border-b border-sidebar-border bg-sidebar px-3 sm:px-5 text-sidebar-foreground">
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {hasSecondarySidebar && !isMobile ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleSecondarySidebar}
            className="h-8.5 w-8.5 rounded-lg border border-primary bg-transparent text-primary hover:bg-primary/10 hover:text-primary shrink-0 cursor-pointer"
            title="Toggle Workspace Sidebar"
            aria-label="Toggle Workspace Sidebar"
          >
            <PanelLeftIcon className="h-4 w-4" />
          </Button>
        ) : (
          <SidebarTrigger className="h-8.5 w-8.5 rounded-lg border border-primary bg-transparent text-primary hover:bg-primary/10 hover:text-primary shrink-0 cursor-pointer" />
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="h-8.5 w-8.5 rounded-lg border-primary! bg-primary! text-primary-foreground! hover:bg-primary/85! shrink-0 cursor-pointer"
          title={t('common.refresh', 'Refresh')}
          aria-label={t('common.refresh', 'Refresh')}
        >
          <RotateCw className={`h-4 w-4 text-primary-foreground ${isRefreshing ? 'animate-spin' : ''}`} />
        </Button>
        <div className="md:hidden flex items-center">
          <BrandLogo className="w-[85px] sm:w-[110px] h-8" />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => setPaletteOpen(true)}
          className="inline-flex h-8.5 items-center gap-2 rounded-lg border border-sidebar-border bg-sidebar-accent/40 px-2.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-sidebar-accent hover:text-sidebar-foreground cursor-pointer sm:min-w-[200px] lg:min-w-[260px]"
          title="Quick Search (Ctrl+K)"
          aria-label="Open Global Search"
        >
          <Search className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span className="hidden sm:inline truncate">{t('common.global_search', 'Search pages & actions...')}</span>
          <kbd className="ml-auto hidden sm:inline-flex items-center gap-0.5 rounded border border-sidebar-border bg-sidebar px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
            Ctrl K
          </kbd>
        </button>

        {isSandboxMode() && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/10 px-2.5 py-1 text-[11px] font-mono font-semibold text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            SANDBOX
          </span>
        )}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <CacheCleanButton />
          <LanguageToggle
            variant="outline"
            className="h-8.5 border-sidebar-border bg-sidebar-accent/40 text-sidebar-foreground hover:bg-sidebar-accent"
          />
          <ThemeToggle />
          <NotificationBell />
        </div>
      </div>

      <Dialog open={paletteOpen} onOpenChange={setPaletteOpen}>
        <DialogContent className="sm:max-w-xl p-0 gap-0 overflow-hidden">
          <DialogHeader className="sr-only">
            <DialogTitle>Global Dashboard Search</DialogTitle>
            <DialogDescription>Search pages, quick actions, recent visits, and pinned routes.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-2 border-b border-border px-3 py-2.5 pr-12">
            <Search className="h-4 w-4 shrink-0 text-primary" />
            <Input
              autoFocus
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handlePaletteKeyDown}
              placeholder="Jump to page, storefront, or quick action..."
              className="h-8 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-[380px] overflow-y-auto p-2 space-y-1">
            {displayedItems.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No matching pages or actions found.
              </div>
            ) : (
              displayedItems.map((item, idx) => {
                const Icon = item.icon || LayoutDashboard;
                const isPinned = pinnedPaths.includes(item.path);
                const isRecent = recentPaths.includes(item.path);
                const showSectionHeader = idx === 0 || displayedItems[idx - 1].section !== item.section;
                const isSelected = idx === activeIndex;

                return (
                  <React.Fragment key={`${item.section}-${item.id}`}>
                    {showSectionHeader && (
                      <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {item.section}
                      </div>
                    )}
                    <div
                      role="button"
                      tabIndex={0}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => handleSelectRoute(item.path)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleSelectRoute(item.path);
                        }
                      }}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer',
                        isSelected ? 'bg-primary/15 text-primary' : 'text-foreground hover:bg-muted/60'
                      )}
                    >
                      <Icon className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-muted-foreground')} />
                      <span className="font-medium truncate">{item.label}</span>
                      {item.badge && (
                        <span className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-foreground">
                          {item.badge}
                        </span>
                      )}
                      {isRecent && item.section !== 'Recent Pages' && (
                        <Clock className="h-3 w-3 shrink-0 text-muted-foreground/70" />
                      )}
                      <span className="ml-auto hidden sm:inline font-mono text-[10px] text-muted-foreground truncate max-w-[170px]">
                        {item.path}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => handleTogglePin(e, item.path)}
                        title={isPinned ? 'Unpin favourite' : 'Pin favourite'}
                        aria-label={isPinned ? 'Unpin favourite' : 'Pin favourite'}
                        className={cn(
                          'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded transition-colors cursor-pointer',
                          isPinned
                            ? 'text-amber-500 hover:bg-amber-500/10'
                            : 'text-muted-foreground/50 hover:bg-muted hover:text-foreground'
                        )}
                      >
                        <Star className={cn('h-3.5 w-3.5', isPinned && 'fill-amber-500')} />
                      </button>
                    </div>
                  </React.Fragment>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-between border-t border-border bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
            <span>↑↓ Navigate · Enter Open · ★ Pin</span>
            <span className="font-mono">Ctrl+K / Esc</span>
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
};

