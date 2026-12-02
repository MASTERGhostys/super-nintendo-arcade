const CACHE_NAME = 'snes-arcade-github-v1';

const INITIAL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.emulatorjs.org/stable/data/loader.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(INITIAL_ASSETS);
    }).catch((err) => {
      console.warn('[SW] Falha ao pré-cachear algum item inicial:', err);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkResponse) => {
          if (!networkResponse || networkResponse.status !== 200) {
            return networkResponse;
          }

          // Evita guardar resposta opaca de CDN caso o EmulatorJS exija CORS
          if (networkResponse.type === 'basic' || networkResponse.type === 'cors') {
            const copia = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(event.request, copia);
            });
          }

          return networkResponse;
        })
        .catch(() => {
          // Quando está offline e o recurso não está no cache, evita quebrar a promessa sem retorno
          return caches.match('./index.html');
        });
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
