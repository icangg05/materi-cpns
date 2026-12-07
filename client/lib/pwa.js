// PWA: memasang service worker (/sw.js), tombol "Pasang aplikasi" di menu akun, dan saran pasang di
// beranda (komponen/SaranPasang.jsx).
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
    // Bilah pasang bawaan Chrome (Android) ditahan: ajakannya sudah diwakili saran di beranda yang
    // kemunculannya dibatasi, dan dua ajakan sekaligus akan bertumpuk di bawah layar.
    e.preventDefault();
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

// ---------- Saran pasang di beranda ----------
// Saran muncul sekali setiap kali masuk (login). Diminta pengguna 2026-12-08, menggantikan aturan
// pertama (paling banyak tiga kali per perangkat, berjarak 7 lalu 30 hari).
// Halaman masuk (public/assets/js/masuk.js) menaruh tanda saat form masuk dikirim. Beranda menampilkan
// saran bila tanda itu ada dan menghapusnya begitu saran tampil, jadi sampai masuk berikutnya saran
// tidak muncul lagi, baik ditutup, diabaikan, maupun dipakai. Tombol di menu akun tetap ada kapan saja.
// Kunci dan nilainya harus sama dengan di masuk.js.
const KUNCI_SARAN = 'cpns2026.saranPasang';
const TANDA_MASUK = 'masuk'; // baru masuk dan belum diberi saran

/** Apakah saran pasang boleh muncul sekarang: sudah masuk lagi sejak saran terakhir tampil. */
export function bolehSaranPasang() {
  try {
    return localStorage.getItem(KUNCI_SARAN) === TANDA_MASUK;
  } catch {
    return false; // penyimpanan diblokir: tanda tidak terbaca, saran tidak ditampilkan
  }
}

/**
 * Catat bahwa saran sudah tampil untuk masuk kali ini. Mengembalikan false bila tandanya tidak bisa
 * dihapus: saran lalu tidak ditampilkan, karena kalau tidak ia akan muncul di setiap kunjungan.
 */
export function catatSaranPasang() {
  try {
    localStorage.removeItem(KUNCI_SARAN);
    return localStorage.getItem(KUNCI_SARAN) === null;
  } catch {
    return false;
  }
}
