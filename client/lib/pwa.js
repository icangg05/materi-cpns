// PWA: memasang service worker (/sw.js), tombol "Pasang aplikasi" di menu akun, dan saran pasang
// setelah masuk (komponen/SaranPasang.jsx).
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
    // Bilah pasang bawaan Chrome (Android) ditahan: ajakannya sudah diwakili saran pasang sendiri,
    // dan dua ajakan sekaligus akan bertumpuk di bawah layar.
    e.preventDefault();
    tawaran = e;
    kabari();
  });
  addEventListener('appinstalled', () => {
    tawaran = null;
    kabari();
  });
  // Saran ditutup di tab lain: tutup juga di sini. (Tanda yang baru ditaruh tab lain tidak dipakai:
  // tab ini baru membacanya saat dimuat lagi, yaitu setelah masuk.)
  addEventListener('storage', (e) => {
    if ((e.key === KUNCI_SARAN || e.key === null) && perluSaran && !bacaTanda()) {
      perluSaran = false;
      kabari();
    }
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

// ---------- Saran pasang setelah masuk ----------
// Saran muncul setiap kali masuk (login), langsung di halaman mana pun yang terbuka, tetap ada saat
// pindah halaman atau memuat ulang, dan baru hilang setelah tombolnya ditekan (Nanti saja, Mengerti,
// atau Pasang). Semua ini pilihan pengguna (2026-12-08), menggantikan dua aturan sebelumnya: paling
// banyak tiga kali per perangkat, lalu sekali per masuk dan hanya di beranda.
// Halaman masuk (public/assets/js/masuk.js) menaruh tanda saat form masuk dikirim; tanda itu dihapus
// saat saran ditutup, jadi saran baru muncul lagi setelah masuk berikutnya. Kunci dan nilainya harus
// sama dengan di masuk.js. Tombol di menu akun tetap ada kapan saja.
const KUNCI_SARAN = 'cpns2026.saranPasang';
const TANDA_MASUK = 'masuk'; // sudah masuk dan sarannya belum ditutup

function bacaTanda() {
  try {
    return localStorage.getItem(KUNCI_SARAN) === TANDA_MASUK;
  } catch {
    return false; // penyimpanan diblokir: tanda tidak terbaca, saran tidak ditampilkan
  }
}

let perluSaran = bacaTanda();

/** Apakah saran pasang masih perlu ditampilkan: sudah masuk dan sarannya belum ditutup. */
export function usePerluSaranPasang() {
  return useSyncExternalStore(langganan, () => perluSaran);
}

/** Tutup saran pasang sampai masuk berikutnya. */
export function tutupSaranPasang() {
  try {
    localStorage.removeItem(KUNCI_SARAN);
  } catch {
    // Tanda tidak bisa dihapus: saran tetap tertutup di tab ini
  }
  perluSaran = false;
  kabari();
}
