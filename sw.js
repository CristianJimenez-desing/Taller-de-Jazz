/* Taller de jazz: permite instalar el taller como aplicación.
   Siempre pide la versión nueva a internet; solo si no hay conexión usa la última copia guardada.
   Nunca guarda las respuestas de la función de cuentas (/.netlify/). */
const C = 'taller-jazz-v1';
self.addEventListener('install', e => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/.netlify/')) return;
  e.respondWith(fetch(r).then(res => {
    if (res.ok && res.status === 200) { const c = res.clone(); caches.open(C).then(x => x.put(r, c)).catch(() => {}) }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('/'))));
});
