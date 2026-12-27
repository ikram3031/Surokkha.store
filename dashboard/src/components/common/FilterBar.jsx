import React, { useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

// Renders a unified search input, desktop inline filters, and a mobile bottom filter drawer
export const FilterBar = ({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search...',
  activeFilterCount = 0,
  onResetFilters,
  children,
  drawerTitle = 'Filters',
  drawerDescription = 'Refine results using the filters below.',
  trailing = null,
  className,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className={cn('flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between', className)}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {onSearchChange && (
          <div className="relative min-w-0 flex-1 md:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="h-10 md:h-9 pl-9 pr-8 text-sm"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-destructive hover:bg-destructive/15 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {children && (
          <Button
            type="button"
            variant="outline"
            onClick={() => setDrawerOpen(true)}
            className="md:hidden h-10 shrink-0 gap-1.5 px-3 text-xs font-medium"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </Button>
        )}
      </div>

      <div className="hidden md:flex flex-wrap items-center gap-2">
        {children}
        {activeFilterCount > 0 && onResetFilters && (
          <Button
            type="button"
            variant="cancel"
            size="sm"
            onClick={onResetFilters}
            className="h-9 gap-1.5 px-3 text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
        {trailing}
      </div>

      {trailing && (
        <div className="flex md:hidden flex-wrap items-center gap-2">
          {trailing}
        </div>
      )}

      {children && (
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="bottom" className="max-h-[85svh] rounded-t-2xl">
            <SheetHeader>
              <SheetTitle>{drawerTitle}</SheetTitle>
              <SheetDescription>{drawerDescription}</SheetDescription>
            </SheetHeader>
            <div className="flex flex-col gap-3 overflow-y-auto px-4 pb-4 [&>*]:w-full">
              {children}
            </div>
            <SheetFooter className="flex-row gap-2 border-t border-border pt-3">
              {onResetFilters && (
                <Button
                  type="button"
                  variant="cancel"
                  className="h-10 flex-1 text-xs"
                  onClick={() => {
                    onResetFilters();
                    setDrawerOpen(false);
                  }}
                >
                  Reset
                </Button>
              )}
              <Button
                type="button"
                className="h-10 flex-1 bg-primary text-primary-foreground text-xs font-semibold"
                onClick={() => setDrawerOpen(false)}
              >
                Apply Filters
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
};

export default FilterBar;
