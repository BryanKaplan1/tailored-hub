/* Project hub push file (Bryan, Dec 8 2026). Lives at the root of each hub's own address (/pm-push-sw.js).
   Shows the notification the pm-push function sends, with Reply, Open and Done; Open and Reply go to the exact record. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Project Hub', {
    body: d.body || '',
    tag: d.key || undefined,
    requireInteraction: true,
    data: d,
    icon: new URL('apple-touch-icon.png', self.registration.scope).href,
    actions: [{ action: 'reply', title: 'Reply' }, { action: 'open', title: 'Open' }, { action: 'done', title: 'Done' }]
  }));
});

self.addEventListener('notificationclick', e => {
  const d = e.notification.data || {};
  e.notification.close();
  if (e.action === 'done') {
    e.waitUntil(self.registration.pushManager.getSubscription().then(s => s && d.done && fetch(d.done, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ done: true, endpoint: s.endpoint, key: d.key })
    })).catch(() => { }));
    return;
  }
  const reply = e.action === 'reply';
  const url = new URL(d.url || self.registration.scope);
  if (reply) url.searchParams.set('pmreply', '1');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => new URL(c.url).origin === self.location.origin);
    if (open) {
      return open.focus().catch(() => open).then(c => (c || open).postMessage({ pmgo: url.searchParams.get('pmgo'), pmk: url.searchParams.get('pmk'), reply }));
    }
    return self.clients.openWindow(url.href);
  }));
});
