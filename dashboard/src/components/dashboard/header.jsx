import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { ArrowLeft, PanelLeftIcon, RotateCw } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { NotificationBell } from './NotificationBell';
import { PushNotificationToggle } from './PushNotificationToggle';
import { CacheCleanButton } from './CacheCleanButton';
import { BrandLogo } from '@/components/BrandLogo';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { isSandboxMode } from '@/lib/sandbox';

// Renders the top navigation header containing refresh button, cache clean, theme toggle, and notifications
export const Header = ({ hasSecondarySidebar = false }) => {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isMobile } = useSidebar();
  const toggleSecondarySidebar = useDashboardStore((state) => state.toggleSecondarySidebar);
  const isHome = /^\/dashboard\/?$/.test(location.pathname);
  const canGoBack = !isHome && (window.history.state?.idx ?? 0) > 0;
  const goBack = () => (canGoBack ? navigate(-1) : navigate('/dashboard'));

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
        {!isHome && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={goBack}
            className="h-8.5 w-8.5 rounded-lg border-destructive! bg-destructive/20! text-destructive! hover:bg-destructive/30! hover:text-destructive! shrink-0 cursor-pointer"
            title={t('common.back', 'Back')}
            aria-label={t('common.back', 'Back')}
          >
            <ArrowLeft className="h-4 w-4 text-destructive" />
          </Button>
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

      <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-3 min-w-0">
        {isSandboxMode() && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-success/40 bg-success/10 px-2.5 py-1 text-[11px] font-mono font-semibold text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
            SANDBOX
          </span>
        )}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <CacheCleanButton />
          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
          </div>
          <PushNotificationToggle />
          <NotificationBell />
        </div>
      </div>
    </header>
  );
};

