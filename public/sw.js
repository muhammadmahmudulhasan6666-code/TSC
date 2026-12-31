// TSC service worker: hashed assets and fonts cache-first; pages network-first with an offline fallback.
// API calls (/api/*) are never cached. A push only wakes this up; the text comes from our own API with the visitor's cookie.
const VERSION = "tsc-v3";
const STATIC = `${VERSION}-static`;
const PAGES = `${VERSION}-pages`;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => c.addAll(["/", "/__spa-fallback"])).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  if (/^\/(assets|fonts|brand)\//.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) caches.open(STATIC).then((c) => c.put(req, res.clone()));
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) caches.open(PAGES).then((c) => c.put(req, res.clone()));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || caches.match("/__spa-fallback"))),
    );
  }
});

self.addEventListener("push", (e) => {
  e.waitUntil(
    fetch("/api/rpc/my_notifications", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((d) => {
        const n = d?.items?.find((x) => !x.is_read);
        self.navigator.setAppBadge?.(d?.unread || 1).catch(() => {}); // the number on the app's icon
        return self.registration.showNotification(n?.title || "TSC", { body: n?.message || "নতুন একটা খবর আছে।", icon: "/brand/icon-192.png", badge: "/brand/badge-96.png", tag: n?.id || "tsc", vibrate: [120, 60, 120], timestamp: Date.parse(n?.created_at) || Date.now(), data: n?.link || "/dashboard" });
      }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((all) => {
      const open = all.find((c) => new URL(c.url).origin === self.location.origin);
      return open ? open.focus().then((c) => c.navigate(e.notification.data)) : self.clients.openWindow(e.notification.data);
    }),
  );
});
