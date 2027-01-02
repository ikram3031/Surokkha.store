import { useContext } from 'react';
import { MotionContext, createDefaultMotionContext } from './motionContext';

const FALLBACK_CONTEXT = createDefaultMotionContext();

// Access motion settings and helpers with a safe fallback outside MotionProvider
export const useMotionSettings = () => {
  const ctx = useContext(MotionContext);
  return ctx || FALLBACK_CONTEXT;
};
