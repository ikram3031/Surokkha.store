import { createContext } from 'react';
import { DEFAULT_MOTION_SETTINGS, getMotionPresetConfig } from './motionPresets';

// Build the default fallback context value for consumers outside MotionProvider
export const createDefaultMotionContext = () => ({
  settings: DEFAULT_MOTION_SETTINGS,
  presetConfig: getMotionPresetConfig(DEFAULT_MOTION_SETTINGS.preset),
  updateSettings: () => {},
  resetSettings: () => {},
  isEnabled: (featureKey) => {
    if (!DEFAULT_MOTION_SETTINGS.enabled || DEFAULT_MOTION_SETTINGS.preset === 'off') {
      return false;
    }
    return featureKey ? DEFAULT_MOTION_SETTINGS[featureKey] !== false : true;
  },
  shouldAnimate: true,
});

export const MotionContext = createContext(null);

export const StaggerContext = createContext(false);
