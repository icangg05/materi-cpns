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
// Saran muncul sendiri, tetapi jarang (diminta pengguna 2026-12-08: "jangan terlalu sering muncul"):
// paling banyak tiga kali per perangkat, berjarak 7 lalu 30 hari dari kemunculan sebelumnya. Jeda
// dihitung sejak saran TAMPIL, bukan sejak ditutup, supaya saran yang diabaikan pun tidak muncul lagi
// di kunjungan berikutnya. Tombol di menu akun tetap ada kapan saja.
const KUNCI_SARAN = 'cpns2026.saranPasang'; // { kali: jumlah tampil, terakhir: cap waktu tampil terakhir }
const HARI = 24 * 60 * 60 * 1000;
/** Jeda (hari) sebelum kemunculan ke-1, ke-2, dan ke-3. Sesudah itu saran tidak muncul lagi. */
export const JEDA_SARAN = [0, 7, 30];

/** Catatan kemunculan. Yang tidak terbaca atau rusak dianggap belum ada; catatSaranPasang yang menjaga. */
function bacaSaran() {
  let c = null;
  try {
    c = JSON.parse(localStorage.getItem(KUNCI_SARAN));
  } catch {
    /* dianggap belum pernah tampil */
  }
  return { kali: Math.max(0, Math.floor(Number(c?.kali)) || 0), terakhir: Number(c?.terakhir) || 0 };
}

/** Apakah saran pasang boleh muncul sekarang menurut catatan kemunculannya. */
export function bolehSaranPasang(kini = Date.now()) {
  const c = bacaSaran();
  if (c.kali >= JEDA_SARAN.length) return false;
  return kini - c.terakhir >= JEDA_SARAN[c.kali] * HARI;
}

/**
 * Catat satu kemunculan. Mengembalikan false bila tidak bisa disimpan (penyimpanan diblokir atau
 * penuh): saran lalu tidak ditampilkan, karena tanpa catatan ia akan muncul di setiap kunjungan.
 */
export function catatSaranPasang(kini = Date.now()) {
  const c = bacaSaran();
  try {
    localStorage.setItem(KUNCI_SARAN, JSON.stringify({ kali: c.kali + 1, terakhir: kini }));
    return true;
  } catch {
    return false;
  }
}
