/* Teacher's Compass: offline use, kept small.
   - Pages, styles and scripts: always from the network first, so a new version of the site replaces the old one at once.
     The copy kept here is only used when there is no connection.
   - Pictures of the site and its own small PDF copies: kept once the teacher has opened them (with a limit).
   - Nothing large is fetched in advance, and Drive files are never stored: they need a connection.
   To switch offline use off: remove the offline.js line from index.html and publish an sw.js that only unregisters itself. */
var V = "tc-2027-01-01", SHELL = V + "-shell", SEEN = "tc-seen";
var FIRST = ["./", "index.html", "manifest.webmanifest", "assets/icons/icon-192.png", "assets/icons/favicon.svg"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(SHELL).then(function (c) {
    return c.addAll(FIRST).then(function () {
      /* the styles and scripts the home page names, read from the page itself so the list never goes stale */
      return c.match("index.html").then(function (r) { return r.text(); }).then(function (html) {
        var list = (html.match(/(?:href|src)="(assets\/(?:css|js|home)\/[^"]+)"/g) || []).map(function (m) { return m.replace(/^(?:href|src)="|"$/g, ""); });
        return Promise.all(list.map(function (u) { return c.add(u).catch(function () {}); }));
      });
    });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== SHELL && k !== SEEN; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

function trim(name, max) { caches.open(name).then(function (c) { c.keys().then(function (k) { if (k.length > max) c.delete(k[0]).then(function () { trim(name, max); }); }); }); }
function fresh(req) {           /* network first; the kept copy only when the network fails */
  return fetch(req).then(function (res) {
    if (res && res.ok) { var copy = res.clone(); caches.open(SHELL).then(function (c) { c.put(req, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()); });
  });
}
function kept(req, max) {       /* the kept copy first; otherwise fetch it and keep it */
  return caches.match(req).then(function (hit) {
    return hit || fetch(req).then(function (res) {
      if (res && res.ok && res.status === 200) { var copy = res.clone(); caches.open(SEEN).then(function (c) { c.put(req, copy); trim(SEEN, max); }); }
      return res;
    });
  });
}
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || req.headers.has("range")) return;
  var path = url.pathname;
  if (/\/portfolio\//.test(path) && !/\.(html|css|js)$|\/$/.test(path)) return;             /* the portfolio maker's artwork is large: left to the network */
  if (req.mode === "navigate" || /\.(html|css|js|webmanifest)$/.test(path) || /\/$/.test(path)) { e.respondWith(fresh(req)); return; }
  if (/\/assets\/(icons|home|img|thumbs|plannings)\/|\/exam\/thumbs\//.test(path) || /\/assets\/pdf\/[^/]+\.pdf$/.test(path)) { e.respondWith(kept(req, 400)); return; }
});
