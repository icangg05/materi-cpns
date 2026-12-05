// PWA: memasang service worker (/sw.js) dan tombol "Pasang aplikasi" di menu akun.
// Chrome/Edge (Android & laptop) memberi event beforeinstallprompt → tombol memanggil dialog pasang.
// iPhone/iPad tidak punya event itu → ditampilkan petunjuk Bagikan → Tambahkan ke Layar Utama.
import { useSyncExternalStore } from 'react';

const terpasang = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
// iPhone/iPad (termasuk iPad yang mengaku Mac): hanya Safari yang bisa menambah ke Layar Utama
const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

let tawaran = null;
const pendengar = new Set();
const kabari = () => pendengar.forEach((f) => f());

/** Dipanggil sekali saat aplikasi mulai (client/main.jsx), sebelum event dari browser datang. */
export function mulaiPwa() {
  if ('serviceWorker' in navigator) {
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
  addEventListener('beforeinstallprompt', (e) => {
    tawaran = e;
    kabari();
  });
  addEventListener('appinstalled', () => {
    tawaran = null;
    kabari();
  });
}

const langganan = (f) => {
  pendengar.add(f);
  return () => pendengar.delete(f);
};

export function usePwa() {
  const bisaPasang = useSyncExternalStore(langganan, () => Boolean(tawaran) && !terpasang);
  return {
    bisaPasang,
    petunjukIos: ios && !terpasang,
    async pasang() {
      if (!tawaran) return;
      const t = tawaran;
      t.prompt();
      await t.userChoice.catch(() => {});
      tawaran = null;
      kabari();
    },
  };
}
