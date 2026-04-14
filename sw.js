// sw.js — Service Worker
// ============================================================
// This file runs in the BACKGROUND, completely separate from
// your normal app code. Think of it as a "middleman" that sits
// between your app and the internet.
//
// Responsibilities:
//   1. Cache files so the app works offline
//   2. Show push notifications (even when app is closed)
//   3. Handle what happens when a notification is clicked
// ============================================================

// Change this version string whenever you update any cached file.
// The browser will detect the new string and install a fresh service worker.
const CACHE_VERSION = 'v1.0';
const CACHE_NAME    = `inventory-${CACHE_VERSION}`;

// Every file the app needs to work offline must be listed here.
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
// Fires once when the browser downloads the service worker for
// the first time (or when CACHE_VERSION changes).
// ============================================================
self.addEventListener('install', (event) => {
    console.log('[SW] Installing — caching app shell...');

    // event.waitUntil() keeps the service worker alive until the
    // Promise inside resolves. Without it, caching might be cut short.
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(FILES_TO_CACHE);
        }).then(() => {
            console.log('[SW] All files cached successfully');
            // skipWaiting() forces this new SW to become active
            // immediately instead of waiting for the old one to stop.
            return self.skipWaiting();
        })
    );
});

// ============================================================
// ACTIVATE EVENT
// Fires after install, once the old service worker is gone.
// Good place to delete outdated caches.
// ============================================================
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating — cleaning old caches...');

    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    // Keep only the current cache; delete the rest
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => {
                        console.log('[SW] Deleting old cache:', name);
                        return caches.delete(name);
                    })
            );
        }).then(() => {
            // clients.claim() makes the SW take control of all open
            // tabs immediately, without waiting for a page refresh.
            return self.clients.claim();
        })
    );
});

// ============================================================
// FETCH EVENT
// Fires every time the app requests ANY resource (HTML, CSS,
// images, API calls, etc.).
// Strategy used: "Cache First"
//   → Return cached copy if it exists (fast + works offline)
//   → Otherwise fetch from the network
// ============================================================
self.addEventListener('fetch', (event) => {
    // Ignore non-GET requests (POST, PUT, DELETE) — don't cache those
    if (event.request.method !== 'GET') return;

    // Ignore requests that aren't http/https (e.g. chrome-extension://)
    if (!event.request.url.startsWith('http')) return;

    event.respondWith(
        caches.match(event.request).then((cachedResponse) => {
            // We have a cached copy → return it immediately
            if (cachedResponse) {
                return cachedResponse;
            }

            // Not in cache → try the network
            return fetch(event.request).catch(() => {
                // Network failed AND not in cache.
                // For HTML page requests, fall back to index.html
                const acceptHeader = event.request.headers.get('accept') || '';
                if (acceptHeader.includes('text/html')) {
                    return caches.match('./index.html');
                }
                // For other resources (images, etc.) just fail silently
            });
        })
    );
});

// ============================================================
// PUSH EVENT
// Fires when the server sends a push notification to this device.
// (In this project we trigger notifications locally, but a real
// server-side push would also arrive here.)
// ============================================================
self.addEventListener('push', (event) => {
    console.log('[SW] Push notification received');

    // Parse the JSON payload sent by the server (or use defaults)
    let data = { title: 'Inventory Alert', body: 'Check your stock levels!' };
    if (event.data) {
        try { data = event.data.json(); } catch (e) { /* ignore bad JSON */ }
    }

    const options = {
        body:              data.body,
        icon:              './icons/icon-192.png',
        badge:             './icons/icon-192.png',
        tag:               data.tag || 'inventory-alert', // Prevents duplicate popups
        requireInteraction: false,                         // Auto-dismiss after a few seconds
        vibrate:           [200, 100, 200],                // Phone vibration: buzz–pause–buzz
        data:              { url: './index.html' }          // Passed to notificationclick below
    };

    // event.waitUntil keeps the SW alive until notification is shown
    event.waitUntil(
        self.registration.showNotification(data.title, options)
    );
});

// ============================================================
// NOTIFICATION CLICK EVENT
// Fires when the user taps a notification (even if app is closed)
// ============================================================
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked:', event.action);

    // Dismiss the notification from the system tray
    event.notification.close();

    // If user clicked "Dismiss" action, do nothing more
    if (event.action === 'dismiss') return;

    // Otherwise, bring the app to the foreground (or open it)
    event.waitUntil(
        clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
            // Find an already-open app window and focus it
            for (const client of clientList) {
                if (client.url.includes('index.html') && 'focus' in client) {
                    return client.focus();
                }
            }
            // No open window found — open a new one
            return clients.openWindow('./index.html');
        })
    );
});
