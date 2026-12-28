import React, { useEffect } from 'react';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';

// Renders a sticky mobile bottom action bar for editors and multi-step forms
export const MobileActionBar = ({ children, summary = null, className }) => {
  const incrementMobileActionBar = useDashboardStore((state) => state.incrementMobileActionBar);
  const decrementMobileActionBar = useDashboardStore((state) => state.decrementMobileActionBar);

  useEffect(() => {
    incrementMobileActionBar();
    return () => decrementMobileActionBar();
  }, [incrementMobileActionBar, decrementMobileActionBar]);

  return (
    <div
      className={cn(
        'md:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card/95 backdrop-blur-md px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(0,0,0,0.18)]',
        className
      )}
    >
      <div className="mx-auto flex max-w-2xl flex-col gap-2">
        {summary && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            {summary}
          </div>
        )}
        <div className="flex items-center gap-2 [&>button]:min-h-10 [&>a]:min-h-10">
          {children}
        </div>
      </div>
    </div>
  );
};

export default MobileActionBar;
