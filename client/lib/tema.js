// Tema tampilan pilihan pengguna (menu akun → "Tema"; diminta pengguna 2026-12-10), disimpan per
// perangkat di localStorage: terang (bawaan, tidak disimpan), gelap, atau otomatis (ikut pengaturan
// perangkat, berganti sendiri saat perangkat berganti mode). Tema gelap = data-tema="gelap" di <html>;
// warnanya diatur src/css/app.css (bagian "Tema gelap").
// Saat halaman dimuat, tema tersimpan dipasang oleh public/assets/js/tampilan.js (skrip kecil di
// <head>, sebelum halaman digambar). File ini mengurus perubahannya. Kunci dan nilainya harus sama.
import { useSyncExternalStore } from 'react';

const KUNCI = 'cpns2026.tema';
/** Pilihan yang tersedia, urut seperti di menu. */
export const PILIHAN_TEMA = ['terang', 'gelap', 'otomatis'];

const gelapPerangkat = matchMedia('(prefers-color-scheme: dark)');

function baca() {
  try {
    const t = localStorage.getItem(KUNCI);
    return PILIHAN_TEMA.includes(t) ? t : 'terang';
  } catch {
    return 'terang';
  }
}

let kini = baca();
let mencetak = false;
const pendengar = new Set();

/** Pasang atau lepas data-tema sesuai pilihan sekarang (dan pengaturan perangkat bila otomatis). */
function terapkan() {
  const gelap = !mencetak && (kini === 'gelap' || (kini === 'otomatis' && gelapPerangkat.matches));
  if (gelap) document.documentElement.setAttribute('data-tema', 'gelap');
  else document.documentElement.removeAttribute('data-tema');
}

function pakai(t) {
  kini = t;
  terapkan();
  pendengar.forEach((f) => f());
}

/** Ganti tema seluruh situs lalu simpan di perangkat ini. */
export function aturTema(t) {
  if (!PILIHAN_TEMA.includes(t) || t === kini) return;
  pakai(t);
  try {
    if (t === 'terang') localStorage.removeItem(KUNCI);
    else localStorage.setItem(KUNCI, t);
  } catch {
    // Penyimpanan penuh atau diblokir: berlaku sampai halaman dimuat ulang
  }
}

// Perangkat berganti mode terang/gelap: ikut bila pilihannya otomatis
gelapPerangkat.addEventListener('change', terapkan);

// Diubah di tab lain: tab ini ikut
addEventListener('storage', (e) => {
  if (e.key !== KUNCI && e.key !== null) return;
  const t = baca();
  if (t !== kini) pakai(t);
});

// Dicetak: selalu tema terang (kertas putih, teks gelap)
addEventListener('beforeprint', () => {
  mencetak = true;
  terapkan();
});
addEventListener('afterprint', () => {
  mencetak = false;
  terapkan();
});

function langgan(f) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/** Pilihan tema sekarang ('terang' | 'gelap' | 'otomatis'). Komponen digambar ulang saat berubah. */
export function useTema() {
  return useSyncExternalStore(langgan, () => kini);
}
