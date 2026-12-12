/* Hors connexion : garde l'app et le lecteur de texte (OCR) en cache sur l'appareil.
   Les données des patients ne passent jamais par ici : elles restent dans le stockage local du navigateur. */
const VERSION = "chir-v1";
const SHELL = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // fichiers du lecteur de texte (jsDelivr) : servis depuis le cache une fois téléchargés
  if (url.hostname === "cdn.jsdelivr.net") {
    e.respondWith(
      caches.open(VERSION).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); c.put(req, copy); }
        return res;
      })))
    );
    return;
  }
  // l'app elle-même : réseau d'abord (pour recevoir les mises à jour), cache si hors connexion
  if (url.origin === self.location.origin) {
    e.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match("index.html")))
    );
  }
});
