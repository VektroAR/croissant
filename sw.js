/* La carta queda guardada en el teléfono: la segunda vez abre aunque no haya señal.
   Las páginas se piden siempre primero a internet, para que los precios sean los últimos; si en 3 segundos no llega, se muestra la guardada */
var CAJA = "croissant-8fe637da4b";
var BASE = ["carta.html", "letras/alegreya-400.woff2", "letras/alegreya-700.woff2", "letras/rufina-700.woff2"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CAJA).then(function (c) { return c.addAll(BASE.map(function (u) { return new Request(u, { cache: "no-cache" }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.map(function (n) { return n.indexOf("croissant-") === 0 && n !== CAJA ? caches.delete(n) : 0; })); }).then(function () { return self.clients.claim(); }));
});
function guardar(pedido, r) { if (r && r.ok && r.type === "basic") { var copia = r.clone(); return caches.open(CAJA).then(function (c) { return c.put(pedido, copia); }).then(function () { return r; }, function () { return r; }); } return r; }
self.addEventListener("fetch", function (e) {
  var p = e.request, u = new URL(p.url);
  if (p.method !== "GET" || u.origin !== location.origin || p.headers.has("range") || /mesa\.html$|^\/(panel|api)(\/|$)/.test(u.pathname)) return;
  if (p.mode === "navigate") {
    var clave = u.origin + u.pathname;
    var red = fetch(p.url, { cache: "no-cache", credentials: "same-origin" }).then(function (r) { return guardar(clave, r); });
    var guardada = caches.match(clave);
    var tarde = new Promise(function (si) { setTimeout(function () { guardada.then(function (g) { if (g) si(g); }); }, 3000); });
    e.waitUntil(red.catch(function () {}));
    e.respondWith(Promise.race([red, tarde]).catch(function () { return guardada.then(function (g) { return g || Response.error(); }); }));
  } else e.respondWith(caches.match(p).then(function (g) { return g || fetch(p).then(function (r) { return guardar(p, r); }); }));
});
