/* EnseignPro : service worker (fonctionne aussi hors connexion) */
var CACHE = 'enseignpro-v28';
var FICHIERS = ['./', './index.html', './manifest.json', './offline.html', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FICHIERS); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (cles) {
    return Promise.all(cles.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  // Pages : réseau d'abord (pour avoir la dernière version), cache si hors connexion
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, { cache: 'reload' }).then(function (r) {
      var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put('./index.html', copie); });
      return r;
    }).catch(function () { return caches.match('./index.html').then(function (r) { return r || caches.match('./offline.html'); }); }));
    return;
  }
  // Autres fichiers (icônes, polices) : cache d'abord
  if (url.origin === location.origin || url.hostname.indexOf('fonts.g') === 0) {
    e.respondWith(caches.match(e.request).then(function (enCache) {
      return enCache || fetch(e.request).then(function (r) {
        if (r.ok || r.type === 'opaque') { var copie = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copie); }); }
        return r;
      });
    }));
  }
});
