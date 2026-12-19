// Service Worker MediTech Dispatch - PWA Installable
// CACHE_NAME v3 pour forcer le rechargement
const CACHE_NAME = 'meditech-v4';

// Assets critiques à mettre en cache pour le mode hors-ligne
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon.svg',
  '/sw.js'
];

// ============================================================
// INSTALL : Mise en cache des ressources essentielles
// ============================================================
self.addEventListener('install', (event) => {
  console.log('[SW] Installing MediTech Service Worker v3...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching core assets...');
        // addAll peut échouer si un fichier manque, on fait ça proprement
        return Promise.all(
          CORE_ASSETS.map(url =>
            cache.add(url).catch(err => console.warn(`[SW] Skipped caching ${url}:`, err))
          )
        );
      })
      .then(() => {
        console.log('[SW] Core assets cached. Activating immediately...');
        return self.skipWaiting();
      })
  );
});

// ============================================================
// ACTIVATE : Nettoyage des anciens caches
// ============================================================
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating MediTech Service Worker v3...');
  event.waitUntil(
    Promise.all([
      // Supprimer tous les anciens caches
      caches.keys().then((keys) =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => {
              console.log('[SW] Deleting old cache:', key);
              return caches.delete(key);
            })
        )
      ),
      // Prendre le contrôle immédiat de tous les clients
      self.clients.claim()
    ])
  );
  console.log('[SW] Service Worker is now controlling all pages!');
});

// ============================================================
// FETCH : Stratégie Network First + fallback Cache
// ============================================================
self.addEventListener('fetch', (event) => {
  // Ignorer les requêtes non-GET et non-HTTP
  if (event.request.method !== 'GET') return;
  if (!event.request.url.startsWith('http')) return;
  
  // Seulement les fichiers du site lui-même : jamais les appels au serveur (API),
  // qui doivent toujours être frais et ne doivent pas rester en cache sur l'appareil
  if (new URL(event.request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        // Mettre en cache uniquement les réponses valides (pas les erreurs 4xx/5xx)
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        // Réseau indisponible → fallback sur le cache
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            console.log('[SW] Serving from cache (offline mode):', event.request.url);
            return cachedResponse;
          }
          // Pas en cache non plus → page offline par défaut
          if (event.request.destination === 'document') {
            return caches.match('/index.html');
          }
        });
      })
  );
});
