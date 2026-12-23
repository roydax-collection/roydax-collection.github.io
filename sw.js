// Network first, so the store and admin always load the newest files. Cached copy is only used offline.
const CACHE = "rudra-admin-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(
    fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)).catch(() => {}); return res; })
      .catch(() => caches.match(r).then(hit => hit || caches.match(/admin|orders/.test(r.url) ? "admin.html" : "./")))
  );
});

// Push alerts: the push has no text, so we ask the server what the latest alert is.
self.addEventListener("push", e => {
  e.waitUntil((async () => {
    let n = { title: "ROYDAX COLLECTION", body: "See what is new.", url: "./" };
    try {
      const s = await (await fetch("settings.json?t=" + Date.now())).json();
      const r = await fetch(String(s.api).replace(/\/+$/, "") + "/push/latest");
      if (r.ok) n = Object.assign(n, await r.json());
    } catch (err) {}
    await self.registration.showNotification(n.title, { body: n.body, icon: "icons/icon-v6-192.png", badge: "icons/icon-v6-192.png", data: { url: n.url || "./" } });
  })());
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const u = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
    for (const c of list) { if ("focus" in c) { c.navigate && c.navigate(u); return c.focus(); } }
    return clients.openWindow(u);
  }));
});
