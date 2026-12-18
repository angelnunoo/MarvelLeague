const cacheName = 'marvelleague-offline-v2'
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(['/offline.html', '/mark.svg'])))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('marvelleague-offline-') && key !== cacheName).map(key => caches.delete(key)))))
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('/offline.html')))
  } else if (url.pathname === '/mark.svg') {
    event.respondWith(caches.match('/mark.svg').then(response => response || fetch(event.request)))
  }
})
