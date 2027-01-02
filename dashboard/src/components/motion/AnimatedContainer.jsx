import { motion } from 'motion/react';
import { StaggerContext } from './motionContext';
import { useMotionSettings } from './useMotionSettings';

// Orchestrate staggered entrance animations for child AnimatedCard elements
export const AnimatedContainer = ({ children, className, staggerDelay }) => {
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const active = isEnabled('cardStagger') && shouldAnimate;

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  const variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: staggerDelay ?? presetConfig.staggerDelay,
      },
    },
  };

  return (
    <StaggerContext.Provider value={true}>
      <motion.div
        initial="hidden"
        animate="visible"
        variants={variants}
        className={className}
      >
        {children}
      </motion.div>
    </StaggerContext.Provider>
  );
};
