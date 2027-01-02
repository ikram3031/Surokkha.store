export const MOTION_STORAGE_KEY = 'surokkha_motion_settings';

export const MOTION_UPDATED_EVENT = 'motion-settings-updated';

export const DEFAULT_MOTION_SETTINGS = {
  enabled: true,
  preset: 'smooth',
  pageTransition: 'fade-up',
  sidebarAnimation: true,
  cardStagger: true,
  animatedCounters: true,
  chartAnimation: true,
  microInteractions: true,
  respectReducedMotion: true,
};

export const MOTION_PRESETS = {
  off: {
    label: 'Off',
    description: 'Disable all dashboard animations',
    pageExitDuration: 0,
    pageEnterDuration: 0,
    pageSlideY: 0,
    staggerDelay: 0,
    cardDuration: 0,
    counterDuration: 0,
    sidebarDuration: 0,
    spring: { type: 'tween', duration: 0 },
  },
  minimal: {
    label: 'Minimal',
    description: 'Subtle, fast transitions with minimal motion',
    pageExitDuration: 0.06,
    pageEnterDuration: 0.14,
    pageSlideY: 6,
    staggerDelay: 0.025,
    cardDuration: 0.15,
    counterDuration: 0.45,
    sidebarDuration: 0.12,
    spring: { type: 'spring', stiffness: 500, damping: 38 },
  },
  smooth: {
    label: 'Smooth',
    description: 'Balanced, fluid motion for everyday use',
    pageExitDuration: 0.1,
    pageEnterDuration: 0.22,
    pageSlideY: 12,
    staggerDelay: 0.045,
    cardDuration: 0.24,
    counterDuration: 0.85,
    sidebarDuration: 0.2,
    spring: { type: 'spring', stiffness: 380, damping: 32 },
  },
  expressive: {
    label: 'Expressive',
    description: 'Rich, springy animations with deeper travel',
    pageExitDuration: 0.14,
    pageEnterDuration: 0.32,
    pageSlideY: 20,
    staggerDelay: 0.065,
    cardDuration: 0.34,
    counterDuration: 1.2,
    sidebarDuration: 0.28,
    spring: { type: 'spring', stiffness: 300, damping: 24 },
  },
};

// Resolve the preset configuration object for a given preset key
export const getMotionPresetConfig = (presetKey) => {
  return MOTION_PRESETS[presetKey] || MOTION_PRESETS[DEFAULT_MOTION_SETTINGS.preset];
};
