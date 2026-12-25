// Maorif Portal — PWA service worker (Phase 2: fresh-content routing,
// Phase 9: /apps/ + /media/ coverage).
//
// Pages and /static/ assets are always fetched straight from the network
// (cache: 'no-cache' revalidates past stale HTTP-cache entries — the fix
// for the stale-HTML/stale-CSS incident, kept intact), with a small
// CacheStorage fallback so a flaky connection still renders.
//
// /apps/ and /media/ assets are fetched normally — nginx already sets
// their freshness policy (expires 15m for /apps/, default for /media/),
// so honoring the HTTP cache is correct and avoids a forced conditional
// revalidation on every micro-app file. CacheStorage is kept as an
// offline fallback only.
//
// Dynamic pages are never written to the cache — the site always talks
// to the live Django backend.

var CACHE = 'maorif-assets-v3';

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

function networkFirst(req, forceFresh) {
    var go = forceFresh ? freshFetch(req) : fetch(req);
    return go.then(function (res) {
        if (res.ok) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
    }).catch(function () {
        return caches.match(req);
    });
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

    // /static/: network-first, always revalidated (stale-CSS fix kept).
    if (url.pathname.indexOf('/static/') === 0) {
        event.respondWith(networkFirst(req, true));
        return;
    }

    // /apps/ + /media/: network-first honoring nginx TTLs, offline fallback.
    if (url.pathname.indexOf('/apps/') === 0 ||
        url.pathname.indexOf('/media/') === 0) {
        event.respondWith(networkFirst(req, false));
    }
});
