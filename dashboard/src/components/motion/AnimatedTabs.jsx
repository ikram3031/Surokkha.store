import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { useMotionSettings } from './useMotionSettings';

// Render tab buttons with an animated shared-layout active indicator pill
export const AnimatedTabs = ({
  items = [],
  value,
  onChange,
  layoutId = 'active-tab',
  className,
}) => {
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const active = isEnabled('microInteractions') && shouldAnimate;

  return (
    <div
      role="tablist"
      className={cn(
        'inline-flex items-center gap-1 rounded-lg bg-muted p-1',
        className
      )}
    >
      {items.map((item) => {
        const itemValue = typeof item === 'object' ? item.value : item;
        const itemLabel = typeof item === 'object' ? item.label : item;
        const isSelected = value === itemValue;
        const isDisabled = typeof item === 'object' ? Boolean(item.disabled) : false;

        return (
          <button
            key={itemValue}
            type="button"
            role="tab"
            aria-selected={isSelected}
            disabled={isDisabled}
            onClick={() => onChange?.(itemValue)}
            className={cn(
              'relative inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50',
              isSelected ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {isSelected && active && (
              <motion.span
                layoutId={layoutId}
                transition={presetConfig.spring}
                className="absolute inset-0 rounded-md bg-background shadow-sm"
              />
            )}
            {isSelected && !active && (
              <span className="absolute inset-0 rounded-md bg-background shadow-sm" />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {typeof item === 'object' && item.icon ? item.icon : null}
              {itemLabel}
              {typeof item === 'object' && item.badge !== undefined ? item.badge : null}
            </span>
          </button>
        );
      })}
    </div>
  );
};
