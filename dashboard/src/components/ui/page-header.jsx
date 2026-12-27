import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { SiteBadge } from '@/components/common/SiteBadge';

// Back button shown before the title: a path renders a link, a function runs on click
const BackButton = ({ back, className }) =>
  typeof back === 'string' ? (
    <Button variant="outline" size="lg" nativeButton={false} render={<Link to={back} />} title="Back" className={cn('shrink-0 border-destructive bg-destructive/20 text-destructive hover:bg-destructive/30 hover:text-destructive', className)}>
      <ChevronLeft className="mr-1 h-4 w-4" />
      Back
    </Button>
  ) : (
    <Button variant="outline" size="lg" type="button" onClick={back} title="Back" className={cn('shrink-0 border-destructive bg-destructive/20 text-destructive hover:bg-destructive/30 hover:text-destructive', className)}>
      <ChevronLeft className="mr-1 h-4 w-4" />
      Back
    </Button>
  );

// Shared header for every dashboard page: optional breadcrumbs, back button, title, site badge, description, and actions
export const PageHeader = ({ back, breadcrumbs, siteKey, title, badge, description, actions, children, className }) => {
  const navigate = useNavigate();
  const resolvedBack = back === false ? null : back || (() => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard')));
  const right = actions ?? children;
  const hasBreadcrumbs = Array.isArray(breadcrumbs) && breadcrumbs.length > 0;
  return (
    <div className={cn('mt-0 pt-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-border pb-3', className)}>
      {hasBreadcrumbs && (
        <nav aria-label="Breadcrumb" className="order-0 w-full flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
          {breadcrumbs.map((crumb, idx) => (
            <span key={`${crumb.label}-${idx}`} className="inline-flex items-center gap-1">
              {idx > 0 && <ChevronRight className="h-3 w-3 shrink-0 opacity-60" />}
              {crumb.to && idx < breadcrumbs.length - 1 ? (
                <Link to={crumb.to} className="hover:text-foreground transition-colors">
                  {crumb.label}
                </Link>
              ) : (
                <span className={idx === breadcrumbs.length - 1 ? 'font-medium text-foreground' : ''}>
                  {crumb.label}
                </span>
              )}
            </span>
          ))}
        </nav>
      )}
      {resolvedBack && <BackButton back={resolvedBack} className="order-1" />}
      <div className={cn('flex min-w-0 items-center gap-3 sm:order-2 sm:w-auto sm:flex-1', resolvedBack ? 'order-3 w-full' : 'order-1 min-w-[200px] flex-1')}>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground md:text-2xl">{title}</h1>
            {siteKey && <SiteBadge siteKey={siteKey} showName />}
            {badge}
          </div>
          {description && <div className="text-sm text-muted-foreground">{description}</div>}
        </div>
      </div>
      {right && <div className="order-2 ml-auto flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2 sm:order-3 sm:ml-0 [&_[data-slot=button]]:h-8">{right}</div>}
    </div>
  );
};

export default PageHeader;
