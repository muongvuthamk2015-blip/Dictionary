/**
 * Service Worker for English-Khmer Dictionary PWA
 * Provides 100% offline functionality for all 11,346+ words, verb forms, and thesaurus.
 */

const CACHE_NAME = 'khmer-dic-v2.5.0';

// All alphabet shards A-Z and _
const SHARD_FILES = [
  'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm',
  'n', 'o', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w', 'x', 'y', 'z', '_'
].map(key => `./src/data/shards/${key}.js`);

// Core assets to pre-cache
const PRECACHE_URLS = [
  './',
  './index.html',
  './src/styles.css',
  './src/app.js',
  './src/data/dictionary.js',
  './src/data/thesaurus.js',
  './src/data/verbForms.js',
  './src/data/shards/manifest.js',
  './src/services/search.js',
  './src/services/loader.js',
  './src/services/storage.js',
  './src/services/speech.js',
  './src/services/onlineDict.js',
  './src/services/pwa.js',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  ...SHARD_FILES
];

// Install Event: pre-cache all app shell and data shards
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Pre-caching offline dictionary shell & shards...');
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activate Event: clean up any legacy caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => {
      return Promise.all(
        keys.map(key => {
          if (key !== CACHE_NAME) {
            console.log('[SW] Removing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event: Network-First for App Shell (instant updates on mobile), Cache-First for offline data shards
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);

  // App shell files that change when code updates: HTML, CSS, app JS, services
  const isAppShell = url.pathname.endsWith('index.html') ||
                     url.pathname.endsWith('/') ||
                     url.pathname.includes('/src/styles.css') ||
                     url.pathname.includes('/src/app.js') ||
                     url.pathname.includes('/src/services/') ||
                     url.pathname.includes('/src/data/thesaurus.js') ||
                     url.pathname.includes('/src/data/verbForms.js') ||
                     url.pathname.includes('/src/data/shards/manifest.js');

  if (isAppShell) {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response && response.status === 200) {
            const responseToCache = response.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, responseToCache);
            });
          }
          return response;
        })
        .catch(() => {
          return caches.match(event.request, { ignoreSearch: true }).then(cached => {
            if (cached) return cached;
            if (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html')) {
              return caches.match('./index.html');
            }
          });
        })
    );
    return;
  }

  // Shards, icons, fonts: Cache-First, Network Fallback
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(cachedResponse => {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request)
        .then(response => {
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then(cache => {
            cache.put(event.request, responseToCache);
          });

          return response;
        })
        .catch(() => {
          if (event.request.headers.get('accept') && event.request.headers.get('accept').includes('text/html')) {
            return caches.match('./index.html');
          }
        });
    })
  );
});
