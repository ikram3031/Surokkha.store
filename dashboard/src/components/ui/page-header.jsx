import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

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

// Shared header for every dashboard page: common back button, title, optional badge and description, and page actions
export const PageHeader = ({ back, title, badge, description, actions, children, className }) => {
  const navigate = useNavigate();
  const resolvedBack = back === false ? null : back || (() => (window.history.length > 1 ? navigate(-1) : navigate('/dashboard')));
  const right = actions ?? children;
  return (
    <div className={cn('mt-0 pt-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-border pb-3 sm:flex-nowrap', className)}>
      {resolvedBack && <BackButton back={resolvedBack} className="order-1" />}
      <div className={cn('flex min-w-0 items-center gap-3 sm:order-2 sm:w-auto sm:flex-1', resolvedBack ? 'order-3 w-full' : 'order-1 flex-1')}>
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground md:text-2xl">{title}</h1>
            {badge}
          </div>
          {description && <div className="text-sm text-muted-foreground">{description}</div>}
        </div>
      </div>
      {right && <div className="order-2 ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2 sm:order-3 sm:ml-0 [&_[data-slot=button]]:h-8">{right}</div>}
    </div>
  );
};

export default PageHeader;
