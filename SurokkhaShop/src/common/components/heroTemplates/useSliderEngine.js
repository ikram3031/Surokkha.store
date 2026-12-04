import { useEffect, useRef, useState } from 'react';

const SWIPE_THRESHOLD_PX = 50;

// Shared autoplay / navigation / swipe engine for the hero slider templates
export const useSliderEngine = (count, settings) => {
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const goTo = (next) => setIndex(((next % count) + count) % count);
  const next = () => goTo(index + 1);
  const prev = () => goTo(index - 1);

  useEffect(() => {
    if (count <= 1 || !settings.autoplay || (settings.pauseOnHover && isPaused)) return;
    const id = setInterval(() => setIndex((p) => (p + 1) % count), settings.speedMs);
    return () => clearInterval(id);
  }, [count, isPaused, settings.autoplay, settings.pauseOnHover, settings.speedMs]);

  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  const handlers = {
    onMouseEnter: () => setIsPaused(true),
    onMouseLeave: () => setIsPaused(false),
    onTouchStart: (e) => {
      touchStartX.current = e.touches[0].clientX;
      setIsPaused(true);
    },
    onTouchEnd: (e) => {
      const startX = touchStartX.current;
      touchStartX.current = null;
      setIsPaused(false);
      if (startX == null) return;
      const deltaX = e.changedTouches[0].clientX - startX;
      if (Math.abs(deltaX) < SWIPE_THRESHOLD_PX) return;
      if (deltaX < 0) next();
      else prev();
    },
  };

  return { index, isPaused, goTo, next, prev, handlers };
};
