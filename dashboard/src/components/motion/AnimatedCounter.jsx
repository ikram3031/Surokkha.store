import { useEffect, useRef, useState } from 'react';
import { animate } from 'motion/react';
import { useMotionSettings } from './useMotionSettings';

// Format a numeric value with fixed decimals and optional locale grouping
const formatCounterValue = (num, decimals, formatLocale) => {
  const safeNum = Number.isFinite(num) ? num : 0;
  const fixed = Number(safeNum.toFixed(decimals));
  if (formatLocale) {
    return fixed.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }
  return fixed.toFixed(decimals);
};

// Smoothly interpolate displayed numbers from zero on mount or from previous value on update
export const AnimatedCounter = ({
  value,
  duration,
  decimals = 0,
  prefix = '',
  suffix = '',
  formatLocale = true,
  className,
}) => {
  const { presetConfig, isEnabled, shouldAnimate } = useMotionSettings();
  const targetValue = Number.isFinite(Number(value)) ? Number(value) : 0;
  const active = isEnabled('animatedCounters') && shouldAnimate;
  const [displayValue, setDisplayValue] = useState(active ? 0 : targetValue);
  const currentValueRef = useRef(active ? 0 : targetValue);

  useEffect(() => {
    if (!active) {
      currentValueRef.current = targetValue;
      setDisplayValue(targetValue);
      return;
    }

    const fromValue = currentValueRef.current;
    if (fromValue === targetValue) {
      return;
    }

    const controls = animate(fromValue, targetValue, {
      duration: duration ?? presetConfig.counterDuration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        currentValueRef.current = latest;
        setDisplayValue(latest);
      },
      onComplete: () => {
        currentValueRef.current = targetValue;
        setDisplayValue(targetValue);
      },
    });

    return () => {
      controls.stop();
    };
  }, [targetValue, duration, presetConfig.counterDuration, active]);

  const formatted = formatCounterValue(displayValue, decimals, formatLocale);

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
