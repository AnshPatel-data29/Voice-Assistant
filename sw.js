// Network first, saved copy when offline
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open('jarvis').then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request)));
});
