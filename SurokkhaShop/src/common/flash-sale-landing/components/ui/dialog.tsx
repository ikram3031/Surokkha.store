import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  contentClassName?: string;
  children: React.ReactNode;
}

// Renders a lightweight modal dialog overlay for offer landing quick-views and variant pickers
export const Dialog: React.FC<DialogProps> = ({ open = false, onOpenChange, contentClassName, children }) => {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-2 sm:p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onOpenChange?.(false);
      }}
    >
      <div className={`relative rounded-xl border border-border bg-card text-card-foreground shadow-2xl ${contentClassName || 'w-full max-w-lg max-h-[90vh] overflow-y-auto'}`}>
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

// Renders the dialog body container
export const DialogContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({ className = '', children, ...props }) => (
  <div className={`p-5 ${className}`} {...props}>
    {children}
  </div>
);

// Renders the dialog heading
export const DialogTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({ className = '', children, ...props }) => (
  <h3 className={`text-lg font-bold text-foreground ${className}`} {...props}>
    {children}
  </h3>
);

// Renders the dialog description text
export const DialogDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({ className = '', children, ...props }) => (
  <p className={`text-sm text-muted-foreground ${className}`} {...props}>
    {children}
  </p>
);
