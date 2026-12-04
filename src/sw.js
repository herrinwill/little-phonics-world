/* Little Phonics World service worker (generated into deploy/sw.js by build.mjs: BUILD + FILES filled in).
   - install: precache EVERY file the game needs (index.html, manifest, icons, all audio) into a versioned cache.
     It does not skipWaiting on its own: an update waits until the page says SKIP_WAITING (the "tap to update" toast).
   - activate: delete older lpw- caches, then claim clients.
   - fetch (same-origin GET only): cache first; navigations fall back to the cached index.html; Range requests
     (audio/video) are answered with a 206 sliced from the cached full file (cache.put cannot store 206s). */
'use strict';
var BUILD = '@@BUILD@@';
var CACHE = 'lpw-' + BUILD;
var FILES = /*@@FILES@@*/[];

/* Cloudflare Pages answers /index.html with a 308 redirect to /. fetch() follows it, and the cached copy is
   flagged "redirected". Browsers refuse a redirected response for a page navigation, so offline reloads failed
   on the live site. Store and serve a clean copy instead. */
function cleanResponse(res) {
  if (!res || !res.redirected) return Promise.resolve(res);
  return res.blob().then(function (body) {
    return new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
  });
}

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    /* In chunks, skipping files already cached by an interrupted earlier attempt. */
    var i = 0;
    function next() {
      if (i >= FILES.length) return Promise.resolve();
      var chunk = FILES.slice(i, i + 40); i += 40;
      return Promise.all(chunk.map(function (f) {
        return cache.match(f).then(function (hit) {
          if (hit) return null;
          return fetch(new Request(f, { cache: 'reload' })).then(function (res) {
            if (!res.ok || res.status !== 200) throw new Error('precache ' + f + ' ' + res.status);
            return cleanResponse(res).then(function (c) { return cache.put(f, c); });
          });
        });
      })).then(next);
    }
    return next();
  }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('lpw-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (event) {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

function rangeResponse(res, header) {
  return res.arrayBuffer().then(function (buf) {
    var m = /bytes=(\d*)-(\d*)/.exec(header || ''), size = buf.byteLength;
    var start = m && m[1] ? parseInt(m[1], 10) : 0;
    var end = m && m[2] ? Math.min(parseInt(m[2], 10), size - 1) : size - 1;
    if (m && !m[1] && m[2]) { start = Math.max(0, size - parseInt(m[2], 10)); end = size - 1; } /* suffix range */
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
    return new Response(buf.slice(start, end + 1), { status: 206, statusText: 'Partial Content', headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': 'bytes ' + start + '-' + end + '/' + size, 'Content-Length': String(end - start + 1), 'Accept-Ranges': 'bytes' } });
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; /* the game makes no external requests; let the browser handle any */
  event.respondWith(caches.open(CACHE).then(function (cache) {
    var key = req.mode === 'navigate' ? null : url.pathname.replace(self.registration.scope.replace(self.location.origin, ''), './');
    if (req.mode === 'navigate') {
      return cache.match('./index.html').then(function (hit) {
        return hit ? cleanResponse(hit) : fetch(req);
      }).catch(function () { return cache.match('./index.html'); });
    }
    return cache.match(key || req, { ignoreSearch: true }).then(function (hit) {
      var range = req.headers.get('range');
      if (hit) return range ? rangeResponse(hit, range) : hit;
      return fetch(req);
    });
  }));
});
