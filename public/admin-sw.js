/* Service worker del panel AMOLÍ: shell offline + caché de estáticos.
   Los datos viven en IndexedDB, así que el panel abre y se consulta sin conexión. */
const VERSION = "amoli-admin-v1";
const SHELL = ["/admin", "/admin/pedidos", "/admin/inventario", "/admin/productos", "/admin/clientas", "/admin/ajustes"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => Promise.allSettled(SHELL.map((u) => c.add(u))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  const isNav = req.mode === "navigate";
  const isStatic = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/brand/") || /\.(png|jpg|jpeg|svg|webp|woff2?)$/.test(url.pathname);

  if (isNav && url.pathname.startsWith("/admin")) {
    // Red primero, caché como respaldo sin conexión
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((m) => m || caches.match("/admin"))),
    );
    return;
  }
  if (isStatic) {
    event.respondWith(
      caches.match(req).then(
        (m) =>
          m ||
          fetch(req).then((res) => {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
            return res;
          }),
      ),
    );
  }
});
