import { AnimatePresence, motion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useMotionSettings } from './useMotionSettings';

// Animate route transitions keyed by pathname so query changes do not re-trigger
export const PageTransition = ({ children, className }) => {
  const { pathname } = useLocation();
  const { settings, presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const active = isEnabled('pageTransition') && settings.pageTransition !== 'none' && shouldAnimate;

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={pathname}
        initial={{ opacity: 0, y: presetConfig.pageSlideY }}
        animate={{
          opacity: 1,
          y: 0,
          transition: {
            duration: presetConfig.pageEnterDuration,
            ease: [0.22, 1, 0.36, 1],
          },
        }}
        exit={{
          opacity: 0,
          transition: {
            duration: presetConfig.pageExitDuration,
            ease: 'easeOut',
          },
        }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};
