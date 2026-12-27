/* School Management System — service worker v4
   Page NETWORK-FIRST: notun update sathe sathe, purono cache design na. App shell + CDN library cache kore speed barano hobe.
   Apps Script / Firebase API response KOKHONO cache hobe na. */
var CACHE = "school-app-v4";
var SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];
var CDN_HOSTS = [
  "cdnjs.cloudflare.com",
  "unpkg.com",
  "cdn.jsdelivr.net",
  "fonts.googleapis.com",
  "fonts.gstatic.com"
];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

function staleWhileRevalidate(e, cacheKey) {
  return caches.open(CACHE).then(function (c) {
    return c.match(cacheKey || e.request).then(function (cached) {
      var network = fetch(e.request).then(function (r) {
        if (r && (r.ok || r.type === "opaque")) {
          c.put(cacheKey || e.request, r.clone());
        }
        return r;
      }).catch(function () { return cached; });
      return cached || network;
    });
  });
}

function networkFirst(e, cacheKey) {
  return caches.open(CACHE).then(function (c) {
    return fetch(e.request).then(function (r) {
      if (r && r.ok) c.put(cacheKey || e.request, r.clone());
      return r;
    }).catch(function () {
      return c.match(cacheKey || e.request).then(function (cached) {
        return cached || c.match("./index.html");
      });
    });
  });
}

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== "GET" ||
      url.hostname.indexOf("script.google.com") !== -1 ||
      url.hostname.indexOf("googleusercontent.com") !== -1 ||
      url.hostname.indexOf("firebaseio.com") !== -1 ||
      url.hostname.indexOf("firebasedatabase.app") !== -1) {
    return;
  }
  if (e.request.mode === "navigate" ||
      url.pathname.slice(-10) === "index.html" ||
      url.pathname.slice(-1) === "/") {
    e.respondWith(networkFirst(e, "./index.html"));
    return;
  }
  if (url.origin === self.location.origin) {
    e.respondWith(staleWhileRevalidate(e));
    return;
  }
  if (CDN_HOSTS.indexOf(url.hostname) !== -1) {
    e.respondWith(staleWhileRevalidate(e));
  }
});
