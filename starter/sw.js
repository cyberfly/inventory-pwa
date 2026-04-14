// sw.js — Service Worker (Starter)
// ============================================================
// This file runs in the background, separate from your app.
// It handles: offline caching, push notifications, and
// bringing the app into focus when a notification is clicked.
//
// HOW TO TEST:
//   Open DevTools → Application → Service Workers
//   You will see this file listed when it is registered.
// ============================================================

// Change this string every time you update any cached file.
// The browser detects the change and installs a fresh service worker.
const CACHE_VERSION = 'v1.0';
const CACHE_NAME    = `inventory-${CACHE_VERSION}`;

// Every file the app needs to run offline must be listed here.
const FILES_TO_CACHE = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './manifest.json',
    './icons/icon-192.png',
    './icons/icon-512.png'
];

// ============================================================
// INSTALL EVENT
// Fires once when the browser downloads this service worker
// for the first time (or when CACHE_VERSION changes).
//
// YOUR TASK:
//   1. Open a cache with the name CACHE_NAME
//      caches.open(CACHE_NAME)  returns a Promise<Cache>
//   2. Add all FILES_TO_CACHE to that cache
//      cache.addAll(FILES_TO_CACHE)
//   3. Call self.skipWaiting() to activate immediately
//      instead of waiting for old tabs to close
//
// HINT — wrap it all in event.waitUntil() to keep the SW alive:
//   event.waitUntil(
//       caches.open(CACHE_NAME).then((cache) => {
//           return cache.addAll(FILES_TO_CACHE);
//       }).then(() => self.skipWaiting())
//   );
// ============================================================
self.addEventListener('install', (event) => {
    console.log('[SW] Installing...');

    // YOUR CODE HERE

});

// ============================================================
// ACTIVATE EVENT
// Fires after install, once the old service worker is gone.
// Use it to delete outdated caches so they don't waste storage.
//
// YOUR TASK:
//   1. Get all existing cache names → caches.keys()
//   2. For each name that is NOT equal to CACHE_NAME, delete it
//      caches.delete(name)
//   3. Call self.clients.claim() so this SW takes control of
//      all open tabs immediately (without needing a refresh)
//
// HINT:
//   event.waitUntil(
//       caches.keys().then((names) => {
//           return Promise.all(
//               names
//                   .filter((name) => name !== CACHE_NAME)
//                   .map((name) => caches.delete(name))
//           );
//       }).then(() => self.clients.claim())
//   );
// ============================================================
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating...');

    // YOUR CODE HERE

});

// ============================================================
// FETCH EVENT
// Fires every time the app requests ANY resource
// (HTML pages, CSS files, images, etc.)
// This is the core of offline support — "Cache First" strategy:
//   1. Return the cached copy if we have one  → works offline!
//   2. Otherwise fetch from the internet
//
// YOUR TASK:
//   1. Ignore requests that are NOT GET:
//      if (event.request.method !== 'GET') return;
//   2. Ignore requests that don't start with 'http':
//      if (!event.request.url.startsWith('http')) return;
//   3. Intercept the request using event.respondWith()
//      Inside it: try the cache first, then the network
//
// HINT:
//   event.respondWith(
//       caches.match(event.request).then((cached) => {
//           if (cached) return cached;       // serve from cache
//           return fetch(event.request);     // fetch from internet
//       })
//   );
// ============================================================
self.addEventListener('fetch', (event) => {

    // YOUR CODE HERE

});

// ============================================================
// PUSH EVENT
// Fires when the server sends a push notification to this device.
// (In this project we trigger notifications locally from app.js,
//  but a real backend push also arrives through this event.)
//
// YOUR TASK:
//   1. Parse the push payload as JSON:
//      let data = event.data ? event.data.json() : {};
//   2. Show a notification:
//      self.registration.showNotification(data.title || 'Alert', {
//          body:  data.body  || 'Check your inventory!',
//          icon:  './icons/icon-192.png',
//          tag:   data.tag   || 'inventory-alert',
//      })
//   3. Wrap in event.waitUntil()
// ============================================================
self.addEventListener('push', (event) => {
    console.log('[SW] Push received');

    // YOUR CODE HERE

});

// ============================================================
// NOTIFICATION CLICK EVENT
// Fires when the user taps a notification (even if app is closed).
//
// YOUR TASK:
//   1. Close the notification:  event.notification.close()
//   2. If the user clicked "dismiss" (event.action === 'dismiss'), return
//   3. Otherwise find an already-open app window and focus it,
//      OR open a new one:
//
//   event.waitUntil(
//       clients.matchAll({ type: 'window' }).then((clientList) => {
//           for (const client of clientList) {
//               if (client.url.includes('index.html') && 'focus' in client) {
//                   return client.focus();
//               }
//           }
//           return clients.openWindow('./index.html');
//       })
//   );
// ============================================================
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked');

    // YOUR CODE HERE

});
