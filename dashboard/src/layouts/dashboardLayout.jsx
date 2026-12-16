import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useScrollRestore } from '@/hooks/use-scroll-restore';
import { AppSidebar } from '@/components/dashboard/app-sidebar';
import { SitesSidebar, SitesMobileStrip } from '@/components/dashboard/sites-sidebar';
import { SettingsSidebar, SettingsMobileStrip } from '@/components/dashboard/settings-sidebar';
import { InventorySidebar, InventoryMobileStrip } from '@/components/dashboard/inventory-sidebar';
import { AnalyticsSidebar, AnalyticsMobileStrip } from '@/components/dashboard/analytics-sidebar';
import { FinanceSidebar, FinanceMobileStrip } from '@/components/dashboard/finance-sidebar';
import { BlogSidebar, BlogMobileStrip } from '@/components/dashboard/blog-sidebar';
import { Header } from '@/components/dashboard/header';
import { ClientSidebarProvider } from '@/components/dashboard/client-sidebar-provider';
import { AuthGuard } from '@/components/auth-guard';
import { ClientThemeProvider } from '@/components/clientThemeProvider';
import { ClientRouteGuard } from '@/components/clientRouteGuard';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { AddSiteModal } from '@/pages/sites/AddSiteModal';

const WORKSPACE_SIDEBARS = {
  sites: SitesSidebar,
  settings: SettingsSidebar,
  inventory: InventorySidebar,
  analytics: AnalyticsSidebar,
  finance: FinanceSidebar,
  blog: BlogSidebar,
};

const WORKSPACE_MOBILE_STRIPS = {
  sites: SitesMobileStrip,
  settings: SettingsMobileStrip,
  inventory: InventoryMobileStrip,
  analytics: AnalyticsMobileStrip,
  finance: FinanceMobileStrip,
  blog: BlogMobileStrip,
};

// Resolves whether the current pathname belongs to a dual-rail contextual workspace
const getActiveWorkspace = (pathname) => {
  if (pathname === '/sites' || pathname.startsWith('/sites/')) return 'sites';
  if (pathname === '/settings' || pathname.startsWith('/settings/')) return 'settings';
  if (pathname === '/inventory' || pathname.startsWith('/inventory/')) return 'inventory';
  if (pathname === '/analytics' || pathname.startsWith('/analytics/')) return 'analytics';
  if (pathname === '/finance' || pathname.startsWith('/finance/')) return 'finance';
  if (pathname === '/blog' || pathname.startsWith('/blog/')) return 'blog';
  return null;
};

// Renders the shared persistent application shell with auto-collapsing dual-rail support
const DashboardLayout = ({ children }) => {
  const mainRef = useRef(null);
  const { pathname } = useLocation();
  const isSidebarOpen = useDashboardStore((state) => state.isSidebarOpen);
  const setSidebarOpen = useDashboardStore((state) => state.setSidebarOpen);
  const setSecondarySidebarOpen = useDashboardStore((state) => state.setSecondarySidebarOpen);
  const prevWorkspaceRef = useRef(undefined);

  useScrollRestore(mainRef);

  const activeWorkspace = getActiveWorkspace(pathname);
  const hasSecondarySidebar = activeWorkspace !== null;
  const ActiveSecondarySidebar = activeWorkspace ? WORKSPACE_SIDEBARS[activeWorkspace] : null;
  const ActiveMobileStrip = activeWorkspace ? WORKSPACE_MOBILE_STRIPS[activeWorkspace] : null;
  const wrapPageContainer = Boolean(activeWorkspace && activeWorkspace !== 'sites');

  useEffect(() => {
    const prev = prevWorkspaceRef.current;
    prevWorkspaceRef.current = activeWorkspace;

    if (activeWorkspace && prev !== activeWorkspace) {
      setSidebarOpen(false);
      setSecondarySidebarOpen(true);
    } else if (!activeWorkspace && prev) {
      setSidebarOpen(true);
    } else if (activeWorkspace && useDashboardStore.getState().isSidebarOpen) {
      setSidebarOpen(false);
    }
  }, [activeWorkspace, pathname, setSidebarOpen, setSecondarySidebarOpen]);

  return (
    <AuthGuard>
      <ClientThemeProvider>
        <ClientSidebarProvider>
          <AppSidebar overlayOnExpand={hasSecondarySidebar} />

          {hasSecondarySidebar && isSidebarOpen && (
            <button
              type="button"
              aria-label="Collapse main navigation"
              onClick={() => setSidebarOpen(false)}
              className="hidden md:block fixed inset-0 z-30 bg-background/60 backdrop-blur-[1px] cursor-default"
            />
          )}

          <div className="flex flex-1 flex-col overflow-hidden min-w-0 w-full">
            <Header hasSecondarySidebar={hasSecondarySidebar} />
            {ActiveMobileStrip && <ActiveMobileStrip />}
            <div className="flex flex-1 min-h-0 overflow-hidden">
              {ActiveSecondarySidebar && <ActiveSecondarySidebar />}
              <main ref={mainRef} className="flex-1 overflow-y-auto bg-muted/20 min-w-0 p-2 sm:p-6">
                <ClientRouteGuard>
                  {wrapPageContainer ? (
                    <div className="page-container">{children || <Outlet />}</div>
                  ) : (
                    children || <Outlet />
                  )}
                </ClientRouteGuard>
              </main>
            </div>
          </div>

          {activeWorkspace === 'sites' && <AddSiteModal />}
        </ClientSidebarProvider>
      </ClientThemeProvider>
    </AuthGuard>
  );
};

export default DashboardLayout;
