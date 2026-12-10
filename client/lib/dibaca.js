// Tanda "sudah dibaca" per subbab (dipilih pengguna 2026-12-10; sebelumnya pelacak progres sengaja
// tidak dibuat). Subbab ditandai otomatis begitu pembaca sampai di akhir rangkuman materinya
// (halaman/Subbab.jsx → PenandaBaca), dan bisa dibatalkan. Tandanya tampil di Daftar Materi
// (komponen/Toc.jsx) dan daftar subbab di ringkasan subtes.
//
// Disimpan di localStorage perangkat ini, dipisah per akun (beberapa akun bisa memakai perangkat yang
// sama), seperti penanda "Lanjutkan". Tidak ikut ke perangkat lain. Saat mode pantau tanda tidak
// tampil dan tidak ditulis: tanda akun yang dipantau ada di perangkatnya sendiri, jadi menampilkan
// isi perangkat ini (kosong) akan menyesatkan.
import { useSyncExternalStore } from 'react';

const KUNCI = 'cpns2026.dibaca'; // { [akun]: { [idSubtes]: { "<bab>/<subbab>": waktu ditandai (ms) } } }
const KOSONG = {};

let akun = '-';
let aktif = false;
let semua = baca();
const pendengar = new Set();

function baca() {
  try {
    const isi = JSON.parse(localStorage.getItem(KUNCI));
    return isi && typeof isi === 'object' && !Array.isArray(isi) ? isi : {};
  } catch {
    return {};
  }
}

const kabari = () => pendengar.forEach((f) => f());

/** Akun yang tampil (dari /data/awal). `pantau` = mode pantau: tanda tidak tampil dan tidak ditulis. */
export function pasangAkunDibaca(nama, { pantau = false } = {}) {
  akun = String(nama || '').trim().toLowerCase() || '-';
  aktif = !pantau;
  kabari();
}

/** Tanda subtes ini milik akun yang tampil: { "<bab>/<subbab>": ms }. Objeknya tetap sama selama tidak berubah. */
function tandaSubtes(idSubtes) {
  if (!aktif) return KOSONG;
  const m = semua[akun]?.[idSubtes];
  return m && typeof m === 'object' && !Array.isArray(m) ? m : KOSONG;
}

/**
 * Tandai (atau batalkan) satu subbab sudah dibaca. Diabaikan saat mode pantau.
 * @param {boolean} dibaca
 */
export function tandaiDibaca(idSubtes, bab, sub, dibaca = true) {
  if (!aktif) return;
  const k = `${bab}/${sub}`;
  const lama = tandaSubtes(idSubtes);
  if (Boolean(lama[k]) === dibaca) return;
  const { [k]: _hapus, ...sisa } = lama;
  const baru = dibaca ? { ...sisa, [k]: Date.now() } : sisa;
  semua = { ...semua, [akun]: { ...(semua[akun] || {}), [idSubtes]: baru } };
  try {
    localStorage.setItem(KUNCI, JSON.stringify(semua));
  } catch {
    // Penyimpanan penuh atau diblokir: tanda berlaku sampai halaman dimuat ulang
  }
  kabari();
}

// Ditandai di tab lain: tab ini ikut
addEventListener('storage', (e) => {
  if (e.key !== KUNCI && e.key !== null) return;
  semua = baca();
  kabari();
});

function langgan(f) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/**
 * Tanda sudah dibaca satu subtes. Komponen digambar ulang saat ada yang berubah.
 * @returns {{ada: (bab: string, sub: string) => boolean, jumlah: (bab: {id: string, subbab?: any[]}) => number, aktif: boolean}}
 *   `aktif` false = mode pantau (tanda tidak tampil)
 */
export function useDibaca(idSubtes) {
  const tanda = useSyncExternalStore(langgan, () => tandaSubtes(idSubtes));
  const ada = (bab, sub) => Boolean(tanda[`${bab}/${sub}`]);
  return {
    ada,
    /** Jumlah subbab bab ini yang sudah dibaca. */
    jumlah: (bab) => (bab.subbab || []).filter((s) => ada(bab.id, s.id)).length,
    aktif,
  };
}
