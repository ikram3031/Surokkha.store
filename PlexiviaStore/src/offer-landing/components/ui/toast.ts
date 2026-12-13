import { useStore } from '../../../store/useStore';

const notify = (msg: string) => {
  if (msg) useStore.getState().showNotification(msg);
};

// Lightweight sonner-compatible toast shim backed by PlexiviaStore's notification banner
export const toast = Object.assign((msg: string) => notify(msg), {
  success: (msg: string) => notify(msg),
  error: (msg: string) => notify(msg),
  info: (msg: string) => notify(msg),
  warning: (msg: string) => notify(msg),
});
