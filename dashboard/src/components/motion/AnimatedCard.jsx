import { useContext } from 'react';
import { motion } from 'motion/react';
import { StaggerContext } from './motionContext';
import { useMotionSettings } from './useMotionSettings';

// Render a card container with fade and upward slide-in animation
export const AnimatedCard = ({ children, className, delay = 0 }) => {
  const isInsideContainer = useContext(StaggerContext);
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const active = isEnabled('cardStagger') && shouldAnimate;

  if (!active) {
    return <div className={className}>{children}</div>;
  }

  const variants = {
    hidden: { opacity: 0, y: presetConfig.pageSlideY },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: presetConfig.cardDuration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  };

  if (isInsideContainer) {
    return (
      <motion.div variants={variants} className={className}>
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={variants}
      className={className}
    >
      {children}
    </motion.div>
  );
};
