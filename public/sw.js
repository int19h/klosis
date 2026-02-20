const CACHE_NAME = "klosis-cache-v2";
const BASE_PATH = getBasePath();
const APP_SHELL = [
  BASE_PATH,
  resolvePath("index.html"),
  resolvePath("manifest.webmanifest"),
  resolvePath("icons/icon.svg"),
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name !== CACHE_NAME)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (isDictionaryExport(url) || isModelAsset(url)) {
    event.respondWith(networkFirst(request));
  }
});

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const network = fetch(request)
    .then((response) => {
      if (response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => cached);

  return cached || network;
}

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response.ok) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    throw new Error(`Network request failed for ${request.url}`);
  }
}

function isDictionaryExport(url) {
  return (
    url.hostname === "lensisku.lojban.org" &&
    url.pathname === "/api/export/cached/en/json"
  );
}

function isModelAsset(url) {
  return (
    url.hostname.endsWith("huggingface.co") ||
    url.hostname.endsWith("cdn-lfs.huggingface.co")
  );
}

function getBasePath() {
  const pathname = new URL(self.registration.scope).pathname;
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

function resolvePath(relativePath) {
  return `${BASE_PATH}${relativePath}`;
}
