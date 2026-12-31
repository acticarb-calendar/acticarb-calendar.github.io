var CACHE = "acticarb-v24";
var FILES = ["./", "./index.html", "./manifest.json"];

self.addEventListener("install", function(e) {
  e.waitUntil(caches.open(CACHE).then(function(c) {
    return c.addAll(FILES.map(function(f) { return new Request(f, { cache: "reload" }); }));
  }).then(function() { return self.skipWaiting(); }));
});

self.addEventListener("activate", function(e) {
  e.waitUntil(caches.keys().then(function(keys) {
    return Promise.all(keys.filter(function(k) { return k.indexOf("acticarb-") === 0 && k !== CACHE; })
      .map(function(k) { return caches.delete(k); }));
  }).then(function() { return self.clients.claim(); }));
});

// Network first, so updates arrive; cached copy when offline. Other sites are left alone.
self.addEventListener("fetch", function(e) {
  var req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(fetch(req).then(function(res) {
    if (res.ok) {
      var copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(function(c) { return c.put(req, copy); }));
    }
    return res;
  }).catch(function() {
    return caches.match(req, { ignoreSearch: true }).then(function(hit) {
      return hit || (req.mode === "navigate" ? caches.match("./index.html") : Response.error());
    });
  }));
});
