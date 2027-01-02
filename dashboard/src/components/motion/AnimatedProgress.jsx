import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { useMotionSettings } from './useMotionSettings';

// Render a progress bar whose fill width animates smoothly to the target percentage
export const AnimatedProgress = ({
  value = 0,
  max = 100,
  className,
  barClassName,
}) => {
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const ratio = max > 0 ? (Number(value) || 0) / max : 0;
  const percentage = Math.min(100, Math.max(0, ratio * 100));
  const active = isEnabled('microInteractions') && shouldAnimate;

  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.min(max, Math.max(0, Number(value) || 0))}
      className={cn(
        'h-2 w-full overflow-hidden rounded-full bg-muted',
        className
      )}
    >
      {active ? (
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{
            duration: presetConfig.cardDuration,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={cn('h-full rounded-full bg-primary', barClassName)}
        />
      ) : (
        <div
          style={{ width: `${percentage}%` }}
          className={cn('h-full rounded-full bg-primary', barClassName)}
        />
      )}
    </div>
  );
};
