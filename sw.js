// VidyaPlay offline helper. Pages: fresh from the internet, saved copy when offline. Pictures, sounds, worksheets: saved after first use.
const V = "v2-2026-12-12";
const CORE = ["/", "/play/", "/play/stickers/", "/offline.html", "/style.css?v=11", "/vidyaplay-icon-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").includes("text/html")) {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("/offline.html"))));
    return;
  }
  if (/\.(webp|png|jpg|svg|ico|mp3|woff2?|css|js|pdf)$/i.test(u.pathname)) {
    e.respondWith(caches.match(r).then(m => {
      const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }).catch(() => m);
      return m || net;
    }));
  }
});
