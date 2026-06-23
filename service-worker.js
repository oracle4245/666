const CACHE_NAME = "space666-v6";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/base.css",
  "./css/theme.css",
  "./css/components.css",
  "./css/diary.css",
  "./css/responsive.css",
  "./js/utils.js",
  "./js/storage.js",
  "./js/lock.js",
  "./js/router.js",
  "./js/cover.js",
  "./js/prompt-library.js",
  "./js/html-studio.js",
  "./js/html-generator.js",
  "./js/style-studio.js",
  "./js/prompt-inspector.js",
  "./js/backup.js",
  "./js/app.js",
  "./assets/icon.svg",
  "./assets/default-main.svg",
  "./assets/default-side.svg",
  "./assets/sticker-sheet.svg"
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
