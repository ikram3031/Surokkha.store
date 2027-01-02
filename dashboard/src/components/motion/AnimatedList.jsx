import { Children } from 'react';
import { motion } from 'motion/react';
import { useMotionSettings } from './useMotionSettings';

// Stagger entrance of list items up to maxAnimated to keep large tables fast
export const AnimatedList = ({ children, className, maxAnimated = 20 }) => {
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const active = isEnabled('cardStagger') && shouldAnimate;

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  const items = Children.toArray(children);

  return (
    <div className={className}>
      {items.map((child, index) => {
        if (index >= maxAnimated) {
          return child;
        }
        const key = child?.key ?? index;
        return (
          <motion.div
            key={key}
            initial={{ opacity: 0, y: presetConfig.pageSlideY }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: presetConfig.cardDuration,
              delay: index * presetConfig.staggerDelay,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {child}
          </motion.div>
        );
      })}
    </div>
  );
};
