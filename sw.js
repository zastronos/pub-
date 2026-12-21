self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));
self.addEventListener('push', (event) => {
  let note = { title: 'Wishaw pubs', body: '' };
  try { note = event.data.json(); } catch { /* show the default */ }
  event.waitUntil(self.registration.showNotification(note.title, { body: note.body, icon: './icon-192.png' }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((open) => open[0] ? open[0].focus() : self.clients.openWindow('./')));
});
