// İnternet yokken de açılması için uygulama dosyalarını telefonda saklar.
const SURUM = 'matbu-ifade-7e8f75cabb';
const DOSYALAR = ["./", "index.html", "manifest.webmanifest", "simge-180.png", "simge-192.png", "simge-512.png", "simge-maskable-512.png"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== SURUM).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const ayni = new URL(r.url).origin === location.origin;
  if (r.mode === 'navigate') {
    // Önce saklanan sayfa; arkada yenisi indirilip saklanır (bir sonraki açılışta güncel olur).
    e.respondWith(caches.open(SURUM).then(async c => {
      const eski = await c.match('index.html');
      const yeni = fetch(r).then(y => { if (y.ok) c.put('index.html', y.clone()); return y; }).catch(() => eski);
      return eski || yeni;
    }));
    return;
  }
  // Diğer dosyalar ve yazı tipleri: varsa saklanandan, yoksa internetten (ve sakla).
  e.respondWith(caches.open(SURUM).then(async c => {
    const eski = await c.match(r, { ignoreSearch: ayni });
    if (eski) return eski;
    try {
      const y = await fetch(r);
      if (y.ok || y.type === 'opaque') c.put(r, y.clone());
      return y;
    } catch (err) {
      return Response.error();
    }
  }));
});
