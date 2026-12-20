// Parses incoming Web Push event payload into notification options
const parsePushPayload = (event) => {
  if (!event.data) {
    return {
      title: 'Surokkha Admin',
      body: 'You have a new notification.',
      url: '/dashboard',
    };
  }
  try {
    return event.data.json();
  } catch {
    return {
      title: 'Surokkha Admin',
      body: event.data.text(),
      url: '/dashboard',
    };
  }
};

// Displays a system notification when a Web Push message arrives
const handlePushEvent = (event) => {
  const payload = parsePushPayload(event);
  const title = payload.title || 'Surokkha Admin';
  const options = {
    body: payload.body || '',
    icon: payload.icon || '/pwa-192.png?v=3',
    badge: '/pwa-192.png?v=3',
    tag: payload.tag,
    data: { url: payload.url || '/dashboard' },
  };
  event.waitUntil(self.registration.showNotification(title, options));
};

// Focuses an existing dashboard tab or opens the target URL on notification click
const handleNotificationClick = (event) => {
  event.notification.close();
  const targetUrl = event.notification?.data?.url || '/dashboard';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url && 'focus' in client) {
          if (targetUrl && 'navigate' in client) {
            client.navigate(targetUrl).catch(() => {});
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
};

self.addEventListener('push', handlePushEvent);
self.addEventListener('notificationclick', handleNotificationClick);
