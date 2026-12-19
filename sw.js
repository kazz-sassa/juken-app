// ネットワーク優先：つながれば最新、つながらなければ保存しておいた版を出す
const CACHE = "juken-v6";
const FILES = ["./", "words.js", "other.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

function cacheKey(req) {
  const u = new URL(req.url);
  if (u.pathname.endsWith("/index.html")) u.pathname = u.pathname.slice(0, -"index.html".length);
  u.search = "";
  return u.toString();
}

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  e.respondWith((async () => {
    try {
      let res = await fetch(e.request, { cache: "no-store" });
      // リダイレクトを経た応答はSafariでエラーになるので作り直す
      if (res.redirected) res = new Response(await res.blob(), { status: res.status, headers: res.headers });
      if (res.ok) (await caches.open(CACHE)).put(cacheKey(e.request), res.clone());
      return res;
    } catch (_) {
      const hit = await caches.match(cacheKey(e.request));
      return hit || Response.error();
    }
  })());
});
