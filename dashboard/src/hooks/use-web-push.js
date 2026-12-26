import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';

// Converts a URL-safe base64 VAPID public key string into a Uint8Array
const urlBase64ToUint8Array = (base64String) => {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
};

// Detects whether the browser is iOS Safari running outside standalone PWA mode
const detectIosNonStandalone = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isStandalone = window.matchMedia?.('(display-mode: standalone)')?.matches || window.navigator.standalone === true;
  return isIos && !isStandalone;
};

// Detects whether the current browser supports Service Workers, PushManager, and Notifications
const detectPushSupport = () => {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
};

// Resolves an active Service Worker registration without hanging when none is registered
const resolveSwRegistration = async (registerIfMissing = false) => {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg && registerIfMissing) {
    reg = await navigator.serviceWorker.register('/sw-push.js');
  }
  if (!reg) return null;
  if (reg.active) return reg;
  const worker = reg.installing || reg.waiting;
  if (!worker) return navigator.serviceWorker.ready;
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(reg), 4000);
    worker.addEventListener('statechange', () => {
      if (worker.state === 'activated') {
        clearTimeout(timer);
        resolve(reg);
      }
    });
  });
};

// Manages PWA Web Push subscription state, VAPID key discovery, and test notifications
export const useWebPush = () => {
  const isSupported = detectPushSupport();
  const isIosNonStandalone = detectIosNonStandalone();
  const [permission, setPermission] = useState(() => (isSupported ? Notification.permission : 'unsupported'));
  const [configured, setConfigured] = useState(false);
  const [publicKey, setPublicKey] = useState('');
  const [subscription, setSubscription] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  // Loads server VAPID configuration and current browser push subscription
  const refreshStatus = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/api/v1/push/vapid-public-key');
      const data = res.data?.data ?? res.data ?? {};
      setConfigured(Boolean(data.configured && data.publicKey));
      setPublicKey(data.publicKey || '');

      if (isSupported) {
        setPermission(Notification.permission);
        const reg = await resolveSwRegistration(false);
        const existing = reg ? await reg.pushManager.getSubscription() : null;
        setSubscription(existing || null);
      }
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to check push notification status');
    } finally {
      setIsLoading(false);
    }
  }, [isSupported]);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Requests notification permission and registers a Web Push subscription with the server
  const subscribe = useCallback(async () => {
    if (!isSupported || !configured || !publicKey) return false;
    setIsBusy(true);
    setError('');
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== 'granted') {
        setError('Notification permission was denied in your browser.');
        return false;
      }

      const reg = await resolveSwRegistration(true);
      if (!reg) {
        setError('Service Worker registration failed.');
        return false;
      }
      const existing = await reg.pushManager.getSubscription();
      const activeSub =
        existing ||
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      await apiClient.post('/api/v1/push/subscribe', {
        subscription: activeSub.toJSON(),
        userAgent: navigator.userAgent,
      });
      setSubscription(activeSub);
      return true;
    } catch (err) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to enable push notifications';
      if (/push service not available/i.test(msg)) {
        setError('This browser/webview has no FCM push service. Open the live dashboard in Chrome, Edge, or mobile PWA to enable.');
      } else {
        setError(msg);
      }
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [configured, isSupported, publicKey]);

  // Unsubscribes the current device from Web Push and notifies the server
  const unsubscribe = useCallback(async () => {
    if (!isSupported) return false;
    setIsBusy(true);
    setError('');
    try {
      const reg = await resolveSwRegistration(false);
      const existing = (reg ? await reg.pushManager.getSubscription() : null) || subscription;
      if (existing) {
        const endpoint = existing.endpoint;
        await existing.unsubscribe();
        await apiClient.post('/api/v1/push/unsubscribe', { endpoint });
      }
      setSubscription(null);
      return true;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to disable push notifications');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [isSupported, subscription]);

  // Sends a test Web Push notification to the currently subscribed device
  const sendTest = useCallback(async () => {
    setIsBusy(true);
    setError('');
    try {
      await apiClient.post('/api/v1/push/test');
      return true;
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Failed to send test push notification');
      return false;
    } finally {
      setIsBusy(false);
    }
  }, []);

  return {
    isSupported,
    isIosNonStandalone,
    permission,
    configured,
    publicKey,
    subscription,
    isSubscribed: Boolean(subscription),
    isLoading,
    isBusy,
    error,
    subscribe,
    unsubscribe,
    sendTest,
    refreshStatus,
  };
};
