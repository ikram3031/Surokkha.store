import { useCallback, useEffect, useMemo, useState } from 'react';
import { MotionConfig, useReducedMotion } from 'motion/react';
import { MotionContext } from './motionContext';
import {
  DEFAULT_MOTION_SETTINGS,
  MOTION_PRESETS,
  MOTION_STORAGE_KEY,
  MOTION_UPDATED_EVENT,
  getMotionPresetConfig,
} from './motionPresets';

// Safely read and merge persisted motion settings from localStorage
const readStoredSettings = () => {
  try {
    const raw = window.localStorage.getItem(MOTION_STORAGE_KEY);
    if (!raw) {
      return DEFAULT_MOTION_SETTINGS;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return DEFAULT_MOTION_SETTINGS;
    }
    const merged = { ...DEFAULT_MOTION_SETTINGS, ...parsed };
    if (!MOTION_PRESETS[merged.preset]) {
      merged.preset = DEFAULT_MOTION_SETTINGS.preset;
    }
    return merged;
  } catch {
    return DEFAULT_MOTION_SETTINGS;
  }
};

// Persist motion settings to localStorage and notify other listeners
const persistSettings = (nextSettings) => {
  try {
    window.localStorage.setItem(MOTION_STORAGE_KEY, JSON.stringify(nextSettings));
    window.dispatchEvent(new CustomEvent(MOTION_UPDATED_EVENT, { detail: nextSettings }));
  } catch {
    return;
  }
};

// Provide global motion configuration, settings state, and feature flags
export const MotionProvider = ({ children }) => {
  const [settings, setSettings] = useState(readStoredSettings);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    // Sync motion settings when updated externally via custom event or storage
    const handleSync = (event) => {
      if (event.type === 'storage' && event.key !== MOTION_STORAGE_KEY) {
        return;
      }
      const next = event.detail && typeof event.detail === 'object'
        ? { ...DEFAULT_MOTION_SETTINGS, ...event.detail }
        : readStoredSettings();
      setSettings((prev) => {
        if (JSON.stringify(prev) === JSON.stringify(next)) {
          return prev;
        }
        return next;
      });
    };

    window.addEventListener(MOTION_UPDATED_EVENT, handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener(MOTION_UPDATED_EVENT, handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // Merge partial updates into current motion settings and persist
  const updateSettings = useCallback((partial) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      if (!MOTION_PRESETS[next.preset]) {
        next.preset = DEFAULT_MOTION_SETTINGS.preset;
      }
      persistSettings(next);
      return next;
    });
  }, []);

  // Reset all motion settings back to their default values
  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_MOTION_SETTINGS);
    persistSettings(DEFAULT_MOTION_SETTINGS);
  }, []);

  // Check whether motion is globally active and a specific feature flag is enabled
  const isEnabled = useCallback(
    (featureKey) => {
      if (!settings.enabled || settings.preset === 'off') {
        return false;
      }
      if (!featureKey) {
        return true;
      }
      return settings[featureKey] !== false;
    },
    [settings]
  );

  const presetConfig = useMemo(() => {
    const activeKey = settings.enabled ? settings.preset : 'off';
    return getMotionPresetConfig(activeKey);
  }, [settings.enabled, settings.preset]);

  const shouldAnimate = useMemo(() => {
    if (!settings.enabled || settings.preset === 'off') {
      return false;
    }
    if (settings.respectReducedMotion && prefersReducedMotion) {
      return false;
    }
    return true;
  }, [settings.enabled, settings.preset, settings.respectReducedMotion, prefersReducedMotion]);

  const contextValue = useMemo(
    () => ({
      settings,
      presetConfig,
      updateSettings,
      resetSettings,
      isEnabled,
      shouldAnimate,
    }),
    [settings, presetConfig, updateSettings, resetSettings, isEnabled, shouldAnimate]
  );

  return (
    <MotionContext.Provider value={contextValue}>
      <MotionConfig reducedMotion={settings.respectReducedMotion ? 'user' : 'never'}>
        {children}
      </MotionConfig>
    </MotionContext.Provider>
  );
};
