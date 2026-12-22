/* Service worker notification handlers for 야자메이트 (YAJA MATE) */

self.addEventListener('push', (event) => {
  let payload = {
    title: '야자메이트 알림',
    body: '새로운 학급 쪽지 또는 공지가 도착했습니다.',
    url: '/',
    tag: 'yajamate-push',
    targetTab: 0,
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = { ...payload, ...parsed };
    } catch {
      const txt = event.data.text();
      if (txt) payload.body = txt;
    }
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/pwa-192x192.png',
      badge: '/pwa-192x192.png',
      tag: payload.tag,
      renotify: true,
      vibrate: [200, 100, 200],
      data: {
        url: payload.url || '/',
        targetTab: payload.targetTab ?? 0,
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const targetUrl = data.url || '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            client.postMessage({
              type: 'YAJA_NOTIFICATION_CLICK',
              targetTab: data.targetTab,
              targetRole: data.targetRole,
            });
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
        return undefined;
      })
  );
});
