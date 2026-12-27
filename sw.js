const CACHE = "tutela-v3";
const FILES = ["./", "index.html", "style.css", "app.js", "data.js", "textos.js", "registro.js", "manifest.webmanifest",
  "leaflet.js", "leaflet.css", "marker-icon.png", "marker-icon-2x.png", "marker-shadow.png", "layers.png", "layers-2x.png",
  "icon-192.png", "icon-512.png", "apple-touch-icon.png", "fluxograma.png", "qrcode.png"];
self.addEventListener("install", e => {
  // cada arquivo separadamente: um arquivo ausente não impede a instalação
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // rede primeiro (conteúdo sempre atualizado), cache quando offline
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match("index.html"))));
});
