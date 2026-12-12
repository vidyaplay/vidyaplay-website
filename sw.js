// VidyaPlay offline helper. Pages: fresh from the internet, saved copy when offline. Pictures, sounds, worksheets: saved after first use.
const V = "v3-2026-12-12";
const CORE = ["/", "/play/", "/play/stickers/", "/offline", "/vidyaplay-icon-192.png"];
// the host moves /x.html to /x; a moved (redirected) answer cannot be shown for a page visit, so re-wrap it
const clean = res => (res && res.redirected) ? res.blob().then(b => new Response(b, { status: 200, headers: res.headers })) : res;
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE).catch(() => {})).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate" || (r.headers.get("accept") || "").includes("text/html")) {
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("/offline")).then(clean)));
    return;
  }
  if (/\.(webp|png|jpg|svg|ico|mp3|woff2?|css|js|pdf)$/i.test(u.pathname)) {
    e.respondWith(caches.match(r).then(m => {
      const net = fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; }).catch(() => m);
      return m || net;
    }));
  }
});
