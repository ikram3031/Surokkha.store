import React, { useState } from 'react';
import { LayoutGrid, Table as TableIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EmptyState, ErrorState, LoadingSkeleton } from './FeedbackStates';

// Renders an individual mobile record card with consistent border, padding, and press feedback
export const MobileRecordCard = ({ children, selected = false, onClick, className }) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        'rounded-xl border bg-card p-3.5 shadow-2xs transition-colors space-y-2.5',
        selected ? 'border-primary/60 bg-primary/5' : 'border-border/80',
        onClick ? 'cursor-pointer active:bg-muted/40' : '',
        className
      )}
    >
      {children}
    </div>
  );
};

// Renders desktop table content above md and mobile record cards below md with optional view switch
export const ResponsiveDataTable = ({
  rows = [],
  renderTable,
  renderMobileCard,
  isLoading = false,
  isError = false,
  errorTitle,
  errorDescription,
  onRetry,
  emptyTitle = 'No records found',
  emptyDescription = 'No items match your current criteria.',
  emptyFiltered = false,
  onResetFilters,
  emptyAction = null,
  allowTableToggle = true,
  pagination = null,
  mobileListClassName = 'p-2.5',
  className,
}) => {
  const [forceTableOnMobile, setForceTableOnMobile] = useState(false);

  if (isLoading) {
    return (
      <div className={className}>
        <div className="md:hidden">
          <LoadingSkeleton variant="cards" rows={4} />
        </div>
        <div className="hidden md:block">
          <LoadingSkeleton variant="table" rows={6} />
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={cn('p-3', className)}>
        <ErrorState title={errorTitle} description={errorDescription} onRetry={onRetry} />
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={cn('p-3', className)}>
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          filtered={emptyFiltered}
          onResetFilters={onResetFilters}
          action={emptyAction}
        />
      </div>
    );
  }

  const hasCards = typeof renderMobileCard === 'function';

  return (
    <div className={cn('min-w-0', className)}>
      {hasCards && allowTableToggle && (
        <div className="flex md:hidden items-center justify-end gap-1 border-b border-border/60 px-3 py-1.5">
          <Button
            type="button"
            variant={!forceTableOnMobile ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setForceTableOnMobile(false)}
            className="h-7 gap-1 px-2 text-[11px]"
          >
            <LayoutGrid className="h-3 w-3" />
            Cards
          </Button>
          <Button
            type="button"
            variant={forceTableOnMobile ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setForceTableOnMobile(true)}
            className="h-7 gap-1 px-2 text-[11px]"
          >
            <TableIcon className="h-3 w-3" />
            Table
          </Button>
        </div>
      )}

      {hasCards && !forceTableOnMobile && (
        <div className={cn('md:hidden space-y-2.5', mobileListClassName)}>
          {rows.map((row, idx) => renderMobileCard(row, idx))}
        </div>
      )}

      <div className={hasCards && !forceTableOnMobile ? 'hidden md:block' : 'block'}>
        {renderTable()}
      </div>

      {pagination && <div className="border-t border-border/60 p-3">{pagination}</div>}
    </div>
  );
};

export default ResponsiveDataTable;
