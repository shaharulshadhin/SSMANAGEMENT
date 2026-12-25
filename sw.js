/* School Management System — service worker
   App shell cache kore offline khola jabe.
   Apps Script / Firebase API response KOKHONO cache hobe na. */
var CACHE = "school-app-v2";
var SHELL = ["./", "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png"];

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

self.addEventListener("fetch", function (e) {
  var url = new URL(e.request.url);
  /* API / data request: sobsomoy network, cache na */
  if (e.request.method !== "GET" ||
      url.hostname.indexOf("script.google.com") !== -1 ||
      url.hostname.indexOf("googleusercontent.com") !== -1 ||
      url.hostname.indexOf("firebaseio.com") !== -1 ||
      url.hostname.indexOf("firebasedatabase.app") !== -1) {
    return;
  }
  /* Page navigation: network first, offline hole cached index */
  if (e.request.mode === "navigate") {
    e.respondWith(
      fetch(e.request).then(function (r) {
        var copy = r.clone();
        caches.open(CACHE).then(function (c) { c.put("./index.html", copy); });
        return r;
      }).catch(function () {
        return caches.match("./index.html");
      })
    );
    return;
  }
  /* Nijer file (icon/manifest): cache first, pichone update */
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.match(e.request).then(function (cached) {
        var network = fetch(e.request).then(function (r) {
          if (r && r.ok) {
            var copy = r.clone();
            caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
          }
          return r;
        }).catch(function () { return cached; });
        return cached || network;
      })
    );
  }
  /* CDN library: network theke, cache na */
});
