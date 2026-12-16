// Lista service worker: makes the app installable and delivers push alerts (also when the app is closed).
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
// Pass-through: the app always needs live data, so nothing is cached.
self.addEventListener('fetch', () => {})

self.addEventListener('push', (e) => {
  let d = {}
  try {
    d = e.data ? e.data.json() : {}
  } catch {
    d = { body: e.data ? e.data.text() : '' }
  }
  e.waitUntil(
    self.registration.showNotification(d.title || 'لسته', {
      body: d.body || '',
      tag: d.tag || 'lista',
      renotify: true, // sound + vibration again even when it replaces an older alert
      requireInteraction: true, // stays on screen until tapped
      vibrate: [500, 200, 500, 200, 500],
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      lang: 'ar',
      dir: 'rtl',
      data: { url: d.url || '/' },
    }),
  )
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const url = (e.notification.data && e.notification.data.url) || '/'
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
      for (const c of list) {
        if ('focus' in c) {
          if ('navigate' in c && !c.url.endsWith(url)) c.navigate(url)
          return c.focus()
        }
      }
      return self.clients.openWindow(url)
    }),
  )
})

// The browser renewed the subscription: the page re-registers it on the next visit.
self.addEventListener('pushsubscriptionchange', () => {})
