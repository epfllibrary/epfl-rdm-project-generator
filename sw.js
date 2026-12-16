// sw.js — Service worker: offline support with a network-first strategy.
// The app shell is precached; any other same-origin GET (including the
// institutional resources) is cached after its first successful fetch.

const CACHE = "rdm-app-v1";

const SHELL = [
  "./",
  "./index.html",
  "./style.css",
  "./manifest.webmanifest",
  "./assets/fonts/fonts.css",
  "./app.js",
  "./form.js",
  "./i18n.js",
  "./rules.js",
  "./state.js",
  "./templates.js",
  "./ui.js",
  "./validation.js",
  "./zipgen.js",
  "./checklists.js",
  "./config.js",
  "./assets/logo-epfl-wordmark.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  // Local webfonts
  "./assets/fonts/dm-mono-400-normal-latin-ext.woff2",
  "./assets/fonts/dm-mono-400-normal-latin.woff2",
  "./assets/fonts/dm-mono-500-normal-latin-ext.woff2",
  "./assets/fonts/dm-mono-500-normal-latin.woff2",
  "./assets/fonts/dm-sans-300-italic-latin-ext.woff2",
  "./assets/fonts/dm-sans-300-italic-latin.woff2",
  "./assets/fonts/dm-sans-300-normal-latin-ext.woff2",
  "./assets/fonts/dm-sans-300-normal-latin.woff2",
  "./assets/fonts/source-serif-4-300-italic-latin-ext.woff2",
  "./assets/fonts/source-serif-4-300-italic-latin.woff2",
  "./assets/fonts/source-serif-4-300-normal-latin-ext.woff2",
  "./assets/fonts/source-serif-4-300-normal-latin.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy));
        }
        return res;
      })
      .catch(() =>
        caches.match(req).then(hit =>
          hit || (req.mode === "navigate" ? caches.match("./index.html") : undefined)
        )
      )
  );
});
