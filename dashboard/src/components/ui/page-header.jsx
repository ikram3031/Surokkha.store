import { Link } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

// Back button shown before the title: a path renders a link, a function runs on click
const BackButton = ({ back, className }) =>
  typeof back === 'string' ? (
    <Button variant="destructive" size="sm" nativeButton={false} render={<Link to={back} />} title="Back" className={cn('shrink-0', className)}>
      <ChevronLeft className="mr-1 h-4 w-4" />
      Back
    </Button>
  ) : (
    <Button variant="destructive" size="sm" type="button" onClick={back} title="Back" className={cn('shrink-0', className)}>
      <ChevronLeft className="mr-1 h-4 w-4" />
      Back
    </Button>
  );

// Shared header for every dashboard page: back button, icon, title, optional badge and description on the left, page actions on the right
export const PageHeader = ({ back, icon, title, badge, description, actions, children, className }) => {
  const right = actions ?? children;
  return (
    <div className={cn('mt-0 pt-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-border pb-3 sm:flex-nowrap', className)}>
      {back && <BackButton back={back} className="order-1" />}
      <div className="order-3 flex w-full min-w-0 items-center gap-3 sm:order-2 sm:w-auto sm:flex-1">
        {icon && (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary [&_svg]:size-5">
            {icon}
          </span>
        )}
        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-xl font-bold tracking-tight text-foreground md:text-2xl">{title}</h1>
            {badge}
          </div>
          {description && <div className="text-sm text-muted-foreground">{description}</div>}
        </div>
      </div>
      {right && <div className="order-2 ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2 sm:order-3 sm:ml-0">{right}</div>}
    </div>
  );
};

export default PageHeader;
