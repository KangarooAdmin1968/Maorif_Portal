// Maorif Portal — PWA service worker (Phase 2: fresh-content routing).
//
// Pages and static assets are always fetched straight from the network
// (cache: 'no-cache' revalidates past stale HTTP-cache entries), with a
// small CacheStorage fallback for /static/ files so a flaky connection
// still renders the last-seen styles. Dynamic pages are never written
// to the cache — the site always talks to the live Django backend.

var CACHE = 'maorif-assets-v2';

self.addEventListener('install', function (event) {
    self.skipWaiting();
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches.keys().then(function (keys) {
            return Promise.all(keys.map(function (k) {
                if (k !== CACHE) return caches.delete(k);
            }));
        }).then(function () {
            return self.clients.claim();
        })
    );
});

function freshFetch(req) {
    // Rebuild the request with cache:'no-cache' so a stale HTTP-cache
    // entry (e.g. an old style.css inside its 24h max-age) is bypassed.
    return fetch(new Request(req, { cache: 'no-cache' }));
}

self.addEventListener('fetch', function (event) {
    var req = event.request;
    if (req.method !== 'GET') return;
    var url = new URL(req.url);
    if (url.origin !== self.location.origin) return;

    // Page navigations: always network — users get the newest markup.
    if (req.mode === 'navigate') {
        event.respondWith(freshFetch(req));
        return;
    }

    // Static assets: network-first, CacheStorage as offline fallback.
    if (url.pathname.indexOf('/static/') === 0) {
        event.respondWith(
            freshFetch(req).then(function (res) {
                if (res.ok) {
                    var copy = res.clone();
                    caches.open(CACHE).then(function (c) { c.put(req, copy); });
                }
                return res;
            }).catch(function () {
                return caches.match(req);
            })
        );
    }
});
