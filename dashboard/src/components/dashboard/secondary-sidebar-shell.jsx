import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';

// Renders the shared contextual secondary sidebar shell using dynamic theme classes
export const SecondarySidebarShell = ({
  eyebrow,
  title,
  subtitle,
  action,
  footer,
  ariaLabel,
  children,
  className = '',
}) => {
  const isOpen = useDashboardStore((state) => state.isSecondarySidebarOpen);

  return (
    <aside
      aria-label={ariaLabel || title || 'Workspace Navigation'}
      className={cn(
        'dark v2-shell hidden md:flex flex-col justify-between h-full shrink-0 bg-card border-r border-sidebar-border text-sidebar-foreground overflow-hidden transition-[width,opacity] duration-300 ease-in-out',
        isOpen ? 'w-[268px] opacity-100' : 'w-0 opacity-0 border-r-0 pointer-events-none',
        className
      )}
    >
      <div className="flex flex-col h-full w-[268px] justify-between">
        <div className="p-4 space-y-4 overflow-y-auto no-scrollbar flex-1 min-h-0">
          <div className="flex items-start justify-between gap-2 pt-0.5">
            <div className="min-w-0">
              {eyebrow && (
                <span className="text-[10px] uppercase tracking-widest font-semibold text-primary block">
                  {eyebrow}
                </span>
              )}
              <h2 className="text-base font-bold tracking-tight text-sidebar-foreground truncate">
                {title}
              </h2>
              {subtitle && (
                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                  {subtitle}
                </p>
              )}
            </div>
            {action && <div className="shrink-0">{action}</div>}
          </div>

          <nav className="space-y-1">{children}</nav>
        </div>

        {footer && (
          <div className="p-4 border-t border-sidebar-border bg-sidebar/70 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </aside>
  );
};

// Renders a section group heading inside the secondary workspace sidebar
export const SecondaryNavGroupLabel = ({ children, right }) => (
  <div className="flex items-center justify-between px-1 pt-3 pb-1 first:pt-0">
    <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </span>
    {right}
  </div>
);

// Renders a navigation link row inside the secondary workspace sidebar
export const SecondaryNavLink = ({
  to,
  active = false,
  icon: Icon,
  label,
  subtitle,
  badge,
  dotTone,
  className = '',
}) => (
  <Link
    to={to}
    className={cn(
      'group relative w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border text-left transition-colors',
      active
        ? 'border-primary/45 bg-primary/12 text-primary font-semibold shadow-xs'
        : 'border-transparent text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
      className
    )}
  >
    {active && (
      <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary" />
    )}
    <div className="flex items-center gap-2.5 min-w-0">
      {dotTone && (
        <span
          className={cn(
            'h-2 w-2 rounded-full shrink-0',
            dotTone === 'success' && 'bg-success',
            dotTone === 'warning' && 'bg-warning',
            dotTone === 'destructive' && 'bg-destructive',
            dotTone === 'primary' && 'bg-primary'
          )}
        />
      )}
      {Icon && (
        <Icon
          className={cn(
            'h-4 w-4 shrink-0',
            active ? 'text-primary' : 'text-muted-foreground group-hover:text-primary'
          )}
        />
      )}
      <div className="min-w-0">
        <div
          className={cn(
            'text-sm truncate leading-tight',
            active ? 'text-sidebar-foreground font-semibold' : 'font-medium'
          )}
        >
          {label}
        </div>
        {subtitle && (
          <div className="text-[11px] font-mono text-muted-foreground truncate mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
    </div>
    {badge !== undefined && badge !== null && badge !== '' && (
      <span
        className={cn(
          'px-2 py-0.5 rounded-md border text-[11px] font-mono font-semibold shrink-0',
          active
            ? 'bg-primary/15 border-primary/40 text-primary'
            : 'bg-sidebar border-sidebar-border text-muted-foreground'
        )}
      >
        {badge}
      </span>
    )}
  </Link>
);

// Renders an expandable navigation accordion inside the secondary workspace sidebar
export const SecondaryNavAccordion = ({
  id,
  icon: Icon,
  label,
  active = false,
  open = false,
  onToggle,
  children,
}) => (
  <div className="space-y-1">
    <button
      type="button"
      onClick={() => onToggle(id)}
      aria-expanded={open}
      className={cn(
        'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer',
        active
          ? 'border-primary/40 bg-primary/12 text-primary font-semibold'
          : 'border-transparent text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
      )}
    >
      <span className="flex items-center gap-2.5 min-w-0">
        {Icon && (
          <Icon className={cn('h-4 w-4 shrink-0', active ? 'text-primary' : 'text-muted-foreground')} />
        )}
        <span className="truncate">{label}</span>
      </span>
      <ChevronDown
        className={cn(
          'h-3.5 w-3.5 text-muted-foreground transition-transform duration-200 shrink-0',
          open && 'rotate-180'
        )}
      />
    </button>
    <div
      className={cn(
        'grid transition-[grid-template-rows] duration-200 ease-out',
        open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
      )}
    >
      <div className={cn('min-h-0 overflow-hidden', open ? 'visible' : 'invisible')}>
        <div className="pl-4 space-y-1 pt-0.5">{children}</div>
      </div>
    </div>
  </div>
);

// Renders a responsive horizontal pill bar on mobile viewports for contextual workspace navigation
export const SecondaryMobileStrip = ({ items = [], action = null }) => {
  const stripRef = useRef(null);
  const activeTo = items.find((item) => item.active)?.to || '';

  useEffect(() => {
    const strip = stripRef.current;
    const activeEl = strip?.querySelector('[aria-current="page"]');
    if (!strip || !activeEl || strip.scrollWidth <= strip.clientWidth) return;
    strip.scrollLeft = activeEl.offsetLeft - (strip.clientWidth - activeEl.offsetWidth) / 2;
  }, [activeTo, items.length]);

  return (
    <div ref={stripRef} className="md:hidden flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-border bg-card px-3 py-2.5 shrink-0">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.to}
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors',
              item.danger
                ? 'bg-destructive/15 text-destructive border-destructive/30 hover:bg-destructive/25'
                : item.active
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-muted/50 text-muted-foreground border-border hover:text-foreground'
            )}
          >
            {item.dotTone && (
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  item.dotTone === 'success' && 'bg-success',
                  item.dotTone === 'warning' && 'bg-warning',
                  item.dotTone === 'destructive' && 'bg-destructive'
                )}
              />
            )}
            {Icon && <Icon className="h-3.5 w-3.5 shrink-0" />}
            <span>{item.label}</span>
          </Link>
        );
      })}
      {action && <div className="ml-auto shrink-0">{action}</div>}
    </div>
  );
};

export default SecondarySidebarShell;
