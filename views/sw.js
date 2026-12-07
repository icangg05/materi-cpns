// Service worker PWA. Disajikan server/app.js di /sw.js dengan __VERSI__ diganti versi aset (commit),
// jadi tiap deploy memasang cache baru dan membuang yang lama.
//
// Halaman (HTML) TIDAK disimpan: isinya privat dan butuh sesi masuk, jadi selalu diambil dari server.
// Bila jaringan putus, ditampilkan halaman /offline. Yang disimpan hanya aset statis /assets/...
// (CSS & JS berversi, font, gambar situs) serta manifest & favicon (dari jaringan dulu, cache saat
// offline). Gambar materi (/materi/gambar) dan permintaan lain lewat langsung ke server.
const VERSI = '__VERSI__';
const CACHE = `materi-skd-${VERSI}`;
const HALAMAN_OFFLINE = '/offline';
const SIAPKAN = [
  HALAMAN_OFFLINE,
  `/assets/css/app.css?v=${VERSI}`,
  `/assets/js/ukuran-teks.js?v=${VERSI}`,
  '/assets/img/logo-pns.webp',
  '/assets/fonts/inter-latin.woff2',
  '/assets/fonts/jakarta-latin.woff2',
  '/site.webmanifest',
  '/favicon.ico',
];
const JARINGAN_DULU = new Set(['/site.webmanifest', '/favicon.ico']);

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SIAPKAN)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const nama = await caches.keys();
    await Promise.all(nama.filter((n) => n.startsWith('materi-skd-') && n !== CACHE).map((n) => caches.delete(n)));
    // Permintaan halaman dimulai paralel dengan menyalakan service worker (tidak menunggu)
    if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Halaman: selalu dari jaringan; offline → halaman offline
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        return (await e.preloadResponse) || (await fetch(req));
      } catch {
        return (await caches.match(HALAMAN_OFFLINE)) || Response.error();
      }
    })());
    return;
  }

  // Manifest & favicon: versi terbaru dari jaringan (perubahan ikon/warna cepat sampai), cache saat offline
  if (JARINGAN_DULU.has(url.pathname)) {
    e.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) {
          const salinan = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname, salinan));
        }
        return res;
      } catch {
        return (await caches.match(url.pathname)) || Response.error();
      }
    })());
    return;
  }

  // Aset statis: dari cache bila ada (nama CSS/JS berversi, jadi tidak basi), selain itu ambil lalu simpan
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith((async () => {
      const ada = await caches.match(req);
      if (ada) return ada;
      const res = await fetch(req);
      if (res.ok && res.type === 'basic') {
        const salinan = res.clone();
        caches.open(CACHE).then((c) => c.put(req, salinan));
      }
      return res;
    })());
  }
});
