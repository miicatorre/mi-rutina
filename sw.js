// Guarda la app para usarla sin conexión. Los vídeos siempre vienen de YouTube; los muñecos animados funcionan sin conexión.
const CACHE = 'rutina-9';
const ARCHIVOS = ['./', 'index.html', 'css/app.css', 'js/app.js', 'js/ejercicios.js', 'js/plan.js', 'js/hiit.js', 'js/semana.js', 'js/monigotes.js', 'js/progreso.js', 'js/datos.js', 'manifest.webmanifest', 'icons/icono.svg', 'icons/icono-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('rutina-') && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Primero la red, para recibir mejoras; si no hay conexión, lo guardado.
  e.respondWith(fetch(e.request.url, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
    return r;
  }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('index.html') : Response.error())));
});
