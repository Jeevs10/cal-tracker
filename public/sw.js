// Minimal service worker: exists only so the browser considers this app
// installable. No offline caching or runtime interception by design.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
