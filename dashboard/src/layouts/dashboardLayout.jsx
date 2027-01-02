import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useScrollRestore } from '@/hooks/use-scroll-restore';
import { AppSidebar } from '@/components/dashboard/app-sidebar';
import { SitesSidebar } from '@/components/dashboard/sites-sidebar';
import { SettingsSidebar } from '@/components/dashboard/settings-sidebar';
import { InventorySidebar } from '@/components/dashboard/inventory-sidebar';
import { AnalyticsSidebar } from '@/components/dashboard/analytics-sidebar';
import { FinanceSidebar } from '@/components/dashboard/finance-sidebar';
import { BlogSidebar } from '@/components/dashboard/blog-sidebar';
import { Header } from '@/components/dashboard/header';
import { MobileBottomNav } from '@/components/dashboard/MobileBottomNav';
import { ClientSidebarProvider } from '@/components/dashboard/client-sidebar-provider';
import { AuthGuard } from '@/components/auth-guard';
import { ClientRouteGuard } from '@/components/clientRouteGuard';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { AddSiteModal } from '@/pages/sites/AddSiteModal';
import { PageTransition } from '@/components/motion';

const WORKSPACE_SIDEBARS = {
  sites: SitesSidebar,
  settings: SettingsSidebar,
  inventory: InventorySidebar,
  analytics: AnalyticsSidebar,
  finance: FinanceSidebar,
  blog: BlogSidebar,
};

// Resolves whether the current pathname belongs to a dual-rail contextual workspace
const getActiveWorkspace = (pathname) => {
  if (pathname === '/sites' || pathname.startsWith('/sites/')) return 'sites';
  if (pathname === '/settings' || pathname.startsWith('/settings/')) return 'settings';
  if (pathname === '/inventory' || pathname.startsWith('/inventory/')) return 'inventory';
  if (pathname === '/analytics' || pathname.startsWith('/analytics/')) return 'analytics';
  if (pathname === '/finance' || pathname.startsWith('/finance/')) return 'finance';
  if (pathname === '/blog' || pathname.startsWith('/blog/')) return 'blog';
  if (pathname.startsWith('/dashboard/tools/whatsapp')) return 'whatsapp';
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
  const ActiveSecondarySidebar = activeWorkspace ? WORKSPACE_SIDEBARS[activeWorkspace] : null;
  const hasSecondarySidebar = Boolean(ActiveSecondarySidebar);
  const wrapPageContainer = Boolean(activeWorkspace && activeWorkspace !== 'sites' && activeWorkspace !== 'whatsapp');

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
          <div className="flex flex-1 min-h-0 overflow-hidden">
            {ActiveSecondarySidebar && <ActiveSecondarySidebar />}
            <main ref={mainRef} className="flex-1 overflow-y-auto overflow-x-hidden bg-muted/20 min-w-0 p-2 pb-[calc(7.5rem+env(safe-area-inset-bottom))] scroll-pb-32 sm:px-6 sm:pt-6 md:pb-6 md:scroll-pb-6">
              <ClientRouteGuard>
                <PageTransition>
                  {wrapPageContainer ? (
                    <div className="page-container">{children || <Outlet />}</div>
                  ) : (
                    children || <Outlet />
                  )}
                </PageTransition>
              </ClientRouteGuard>
            </main>
          </div>
        </div>

        <MobileBottomNav activeWorkspace={activeWorkspace} />
        {activeWorkspace === 'sites' && <AddSiteModal />}
      </ClientSidebarProvider>
    </AuthGuard>
  );
};

export default DashboardLayout;
