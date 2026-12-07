// Ukuran teks pilihan pengguna (menu akun → "Ukuran teks"), disimpan per perangkat di localStorage.
// 100% = ukuran bawaan situs. Nilainya dipasang ke --ukuran-teks di <html>, dan src/css/app.css
// mengalikannya ke seluruh skala huruf (--skala-teks).
// Saat halaman dimuat, nilai tersimpan dipasang oleh public/assets/js/ukuran-teks.js (skrip kecil di
// <head>, sebelum halaman digambar). File ini mengurus perubahannya. Kunci dan batas keduanya harus sama.
import { useSyncExternalStore } from 'react';

/** Batas dan langkah, dalam persen. */
export const UKURAN_TEKS = { min: 50, maks: 150, langkah: 5, bawaan: 100 };
const KUNCI = 'cpns2026.ukuranTeks';

const rapikan = (n) =>
  Number.isFinite(n) ? Math.min(UKURAN_TEKS.maks, Math.max(UKURAN_TEKS.min, Math.round(n / UKURAN_TEKS.langkah) * UKURAN_TEKS.langkah)) : UKURAN_TEKS.bawaan;

function baca() {
  try {
    const s = localStorage.getItem(KUNCI);
    return s === null ? UKURAN_TEKS.bawaan : rapikan(Number(s));
  } catch {
    return UKURAN_TEKS.bawaan;
  }
}

let kini = baca();
const pendengar = new Set();

function pakai(persen) {
  kini = persen;
  const akar = document.documentElement;
  if (persen === UKURAN_TEKS.bawaan) akar.style.removeProperty('--ukuran-teks');
  else akar.style.setProperty('--ukuran-teks', String(persen / 100));
  pendengar.forEach((f) => f());
}

/** Ubah ukuran teks seluruh situs (persen, dibulatkan ke langkah dan dibatasi 50–150) lalu simpan. */
export function aturUkuranTeks(persen) {
  const p = rapikan(persen);
  if (p === kini) return;
  pakai(p);
  try {
    if (p === UKURAN_TEKS.bawaan) localStorage.removeItem(KUNCI);
    else localStorage.setItem(KUNCI, String(p));
  } catch {
    // Penyimpanan penuh atau diblokir: berlaku sampai halaman dimuat ulang
  }
}

// Diubah di tab lain: tab ini ikut
addEventListener('storage', (e) => {
  if (e.key !== KUNCI && e.key !== null) return;
  const p = baca();
  if (p !== kini) pakai(p);
});

function langgan(f) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/** Ukuran teks sekarang (persen). Komponen digambar ulang saat nilainya berubah. */
export function useUkuranTeks() {
  return useSyncExternalStore(langgan, () => kini);
}
