// public/sw.js — Service Worker for push notifications

self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  const {
    title = "FreeGameAlert",
    body = "A new free game is available!",
    icon = "/icons/icon-192.png",
    url = "/",
  } = data;

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon,
      badge: "/icons/icon-72.png",
      data: { url },
      vibrate: [200, 100, 200],
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        for (const client of clientList) {
          if (client.url === url && "focus" in client) return client.focus();
        }
        return clients.openWindow(url);
      }),
  );
});
self.addEventListener("install", (e) =>
  e.waitUntil(caches.open("fga-v1").then((c) => c.add("/offline.html"))),
);
self.addEventListener("fetch", (e) => {
  if (
    e.request.mode === "navigate" &&
    !/^\/(go|api)\//.test(new URL(e.request.url).pathname)
  )
    e.respondWith(fetch(e.request).catch(() => caches.match("/offline.html")));
});
