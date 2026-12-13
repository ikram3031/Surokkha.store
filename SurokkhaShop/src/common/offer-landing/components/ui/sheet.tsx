import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface SheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

// Renders a right-side slide-over drawer for the offer landing cart
export const Sheet: React.FC<SheetProps> = ({ open = false, onOpenChange, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange?.(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange?.(false);
      }}
    >
      <div className="relative flex h-full w-full max-w-md flex-col border-l border-border bg-card text-card-foreground shadow-2xl">
        <button
          type="button"
          onClick={() => onOpenChange?.(false)}
          aria-label="Close"
          style={{ backgroundColor: 'rgba(220, 38, 38, 0.2)', color: '#dc2626' }}
          className="absolute right-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full transition hover:opacity-85 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
        {children}
      </div>
    </div>
  );
};

// Renders the sheet drawer content container
export const SheetContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`flex h-full flex-col overflow-y-auto p-5 ${className}`} {...props}>
    {children}
  </div>
);

// Renders the sheet drawer header container
export const SheetHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`mb-4 pr-8 ${className}`} {...props}>
    {children}
  </div>
);

// Renders the sheet drawer title
export const SheetTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', children, ...props }) => (
  <h3 className={`text-lg font-bold text-foreground ${className}`} {...props}>
    {children}
  </h3>
);
