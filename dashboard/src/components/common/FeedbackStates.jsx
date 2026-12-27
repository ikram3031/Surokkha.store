import React from 'react';
import { AlertTriangle, Inbox, RotateCcw, SearchX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

// Renders an informative empty state for first-time empty modules or filtered-out searches
export const EmptyState = ({
  icon: Icon,
  title = 'No data available',
  description = 'There are no records to show right now.',
  filtered = false,
  onResetFilters,
  resetLabel = 'Reset Filters',
  action = null,
  className,
}) => {
  const DisplayIcon = Icon || (filtered ? SearchX : Inbox);
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed border-border/80 bg-card/50 px-4 py-10 text-center',
        className
      )}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-muted/70 text-muted-foreground">
        <DisplayIcon className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs text-muted-foreground leading-relaxed">
          {description}
        </p>
      )}
      {(onResetFilters || action) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onResetFilters && (
            <Button
              type="button"
              variant="cancel"
              size="sm"
              onClick={onResetFilters}
              className="min-h-9 gap-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {resetLabel}
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
};

// Renders a danger/red error banner or empty-area error panel with optional retry action
export const ErrorState = ({
  title = 'Could not load data',
  description = 'Something went wrong while fetching this information. Please try again.',
  onRetry,
  retryLabel = 'Retry',
  className,
}) => {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-8 text-center text-destructive',
        className
      )}
    >
      <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <h3 className="text-sm font-semibold">{title}</h3>
      {description && (
        <p className="mt-1 max-w-md text-xs text-destructive/90 leading-relaxed">
          {description}
        </p>
      )}
      {onRetry && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onRetry}
          className="mt-4 min-h-9 gap-1.5 border-destructive/40 bg-background/80 text-xs text-destructive hover:bg-destructive/15 hover:text-destructive"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
};

// Renders consistent loading skeletons for tables, mobile record cards, KPI grids, and forms
export const LoadingSkeleton = ({ variant = 'table', rows = 5, className }) => {
  if (variant === 'kpi') {
    return (
      <div className={cn('grid grid-cols-2 gap-3 lg:grid-cols-4', className)}>
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-28" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'cards') {
    return (
      <div className={cn('space-y-3', className)}>
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="rounded-xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="h-4 w-44" />
            <div className="flex items-center justify-between gap-2 pt-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-24 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'form') {
    return (
      <div className={cn('space-y-4 rounded-xl border border-border bg-card p-5', className)}>
        <Skeleton className="h-5 w-40" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {Array.from({ length: rows }).map((_, idx) => (
            <div key={idx} className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('space-y-2.5 p-3', className)}>
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="flex items-center gap-3 rounded-lg border border-border/50 bg-card/60 px-3 py-3">
          <Skeleton className="h-4 w-4 rounded" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-24 hidden sm:block" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
      ))}
    </div>
  );
};
