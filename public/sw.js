// Shows alerts even when the TokenTap page is closed.
self.addEventListener("push", (event) => {
  const { title, body } = event.data.json();
  event.waitUntil(self.registration.showNotification(title, {
    body, icon: "/icon.svg", tag: "tokentap", renotify: true, vibrate: [300, 150, 300],
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    // The page saved its own private link here; the server never sends it.
    const saved = await (await caches.open("tokentap")).match("/my-token");
    const url = saved ? await saved.text() : "/";
    const open = (await clients.matchAll({ type: "window", includeUncontrolled: true })).find((c) => c.url.includes(url));
    return open ? open.focus() : clients.openWindow(url);
  })());
});
