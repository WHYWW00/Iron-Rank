'use strict';
const CACHE_NAME = 'iron-rank-shell-dynamic-glass-v2.1';
const APP_SHELL = [
  './', './index.html', './styles.css', './app.js', './manifest.webmanifest',
  './icon.svg', './icon-192.png', './icon-512.png', './healthBridge.js'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  // Keep caches for other apps that may share the same GitHub Pages origin.
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME && /iron[-_]?rank/i.test(key)).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});
// Capacitor Local Notifications hook: native builds can post this message to schedule reminders.
self.addEventListener('message', event => {
  if (event.data?.type === 'IRON_RANK_SCHEDULE_CREATINE') {
    // Web Service Workers cannot guarantee future timed notifications; native Capacitor builds
    // should forward this payload to @capacitor/local-notifications.
    event.ports?.[0]?.postMessage({ scheduled: false, requiresNative: true, time: event.data.time });
  }
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request).then(cached => {
    if (cached) return cached;
    return fetch(event.request).then(response => {
      if (response && response.ok && event.request.destination !== 'document') {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => {
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      throw new Error('Offline resource unavailable');
    });
  }));
});
