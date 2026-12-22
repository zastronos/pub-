// Shows notifications while the app is closed. It keeps no copy of the app, so updates show at once.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  // iPhones stop delivering to an app that gets a push and shows nothing, so always show something.
  const message = event.data?.json() ?? { title: 'Wishaw pubs' };
  event.waitUntil(
    self.registration.showNotification(message.title, {
      body: message.body,
      icon: './icon-192.png',
      data: { pubId: message.pubId },
    }),
  );
});

async function openPub(pubId) {
  const address = new URL(pubId ? `./#/pub/${pubId}` : './', self.registration.scope).href;
  const windows = await self.clients.matchAll({ type: 'window' });
  const app = windows.find(({ url }) => url.startsWith(self.registration.scope));
  if (!app) return self.clients.openWindow(address);
  await app.focus();
  return app.navigate(address);
}

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(openPub(event.notification.data?.pubId));
});
