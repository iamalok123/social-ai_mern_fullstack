// Minimal pass-through service worker for PWA installability.
// Does NOT cache API calls or assets, so everything behaves exactly like normal browsing.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Intentionally empty: let the browser handle all requests normally.
});
