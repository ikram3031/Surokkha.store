import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDashboardStore } from '@/store/use-dashboard-store';
import { useMotionSettings } from '@/components/motion';

// Renders the animated or static active bar indicator for secondary sidebar links
const SecondaryActiveIndicator = ({ animate }) => {
  if (!animate) {
    return (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
      />
    );
  }
  return (
    <motion.span
      layoutId="secondary-sidebar-active-indicator"
      aria-hidden="true"
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
      className="pointer-events-none absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-primary"
    />
  );
};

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
  const { isEnabled } = useMotionSettings();
  const sidebarAnimate = isEnabled('sidebarAnimation');

  const innerContent = (
    <>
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
    </>
  );

  if (!sidebarAnimate) {
    return (
      <aside
        aria-label={ariaLabel || title || 'Workspace Navigation'}
        className={cn(
          'dark v2-shell hidden md:flex flex-col justify-between h-full shrink-0 bg-card border-r border-sidebar-border text-sidebar-foreground overflow-hidden',
          isOpen ? 'w-[268px] opacity-100' : 'w-0 opacity-0 border-r-0 pointer-events-none',
          className
        )}
      >
        <div className="flex flex-col h-full w-[268px] justify-between">
          {innerContent}
        </div>
      </aside>
    );
  }

  return (
    <motion.aside
      aria-label={ariaLabel || title || 'Workspace Navigation'}
      initial={false}
      animate={{ width: isOpen ? 268 : 0, opacity: isOpen ? 1 : 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'dark v2-shell hidden md:flex flex-col justify-between h-full shrink-0 bg-card border-r border-sidebar-border text-sidebar-foreground overflow-hidden',
        !isOpen && 'border-r-0 pointer-events-none',
        className
      )}
    >
      <motion.div
        initial={{ opacity: 0, x: -8 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col h-full w-[268px] justify-between"
      >
        {innerContent}
      </motion.div>
    </motion.aside>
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
}) => {
  const { isEnabled } = useMotionSettings();
  const sidebarAnimate = isEnabled('sidebarAnimation');
  const microAnimate = isEnabled('microInteractions');

  return (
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
      {active && <SecondaryActiveIndicator animate={sidebarAnimate} />}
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
              microAnimate && 'transition-transform duration-150 group-hover:scale-110',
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
};

// Renders an expandable navigation accordion inside the secondary workspace sidebar
export const SecondaryNavAccordion = ({
  id,
  icon: Icon,
  label,
  active = false,
  open = false,
  onToggle,
  children,
}) => {
  const { isEnabled } = useMotionSettings();
  const sidebarAnimate = isEnabled('sidebarAnimation');
  const microAnimate = isEnabled('microInteractions');

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => onToggle(id)}
        aria-expanded={open}
        className={cn(
          'group w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left text-sm font-medium transition-colors cursor-pointer',
          active
            ? 'border-primary/40 bg-primary/12 text-primary font-semibold'
            : 'border-transparent text-sidebar-foreground/85 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
        )}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {Icon && (
            <Icon
              className={cn(
                'h-4 w-4 shrink-0',
                microAnimate && 'transition-transform duration-150 group-hover:scale-110',
                active ? 'text-primary' : 'text-muted-foreground'
              )}
            />
          )}
          <span className="truncate">{label}</span>
        </span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-muted-foreground shrink-0',
            sidebarAnimate && 'transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>
      {sidebarAnimate ? (
        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="pl-4 space-y-1 pt-0.5">{children}</div>
            </motion.div>
          )}
        </AnimatePresence>
      ) : (
        open && <div className="pl-4 space-y-1 pt-0.5">{children}</div>
      )}
    </div>
  );
};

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
