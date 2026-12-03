// PWA: memasang service worker (/sw.js) dan tombol "Pasang aplikasi" di menu akun.
// Chrome/Edge (Android & laptop) memberi event beforeinstallprompt → tombol memanggil dialog pasang.
// iPhone/iPad tidak punya event itu → ditampilkan petunjuk Bagikan → Tambahkan ke Layar Utama.
if ('serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

const terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const tombol = document.querySelector('[data-aksi="pasang"]');
const petunjukIos = document.querySelector('[data-petunjuk="pasang-ios"]');
let tawaran = null;

addEventListener('beforeinstallprompt', (e) => {
  tawaran = e;
  if (tombol && !terpasang) tombol.hidden = false;
});

tombol?.addEventListener('click', async () => {
  if (!tawaran) return;
  tawaran.prompt();
  await tawaran.userChoice.catch(() => {});
  tawaran = null;
  tombol.hidden = true;
});

addEventListener('appinstalled', () => {
  tawaran = null;
  if (tombol) tombol.hidden = true;
});

// iPhone/iPad (termasuk iPad yang mengaku Mac): hanya Safari yang bisa menambah ke Layar Utama
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (petunjukIos && ios && !terpasang) petunjukIos.hidden = false;
