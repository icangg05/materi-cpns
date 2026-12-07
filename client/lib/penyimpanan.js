// sessionStorage: diingat selama tab terbuka (termasuk saat dimuat ulang), hilang saat tab ditutup.
export function bacaSesi(kunci) {
  try {
    return JSON.parse(sessionStorage.getItem(kunci)) || {};
  } catch {
    return {};
  }
}

export function tulisSesi(kunci, nilai) {
  try {
    sessionStorage.setItem(kunci, JSON.stringify(nilai));
  } catch {
    // Penyimpanan penuh atau diblokir: cukup tidak diingat
  }
}

// ---------- Subbab terakhir dibuka (localStorage, per perangkat) ----------
// Satu penanda per subtes untuk tombol "Lanjutkan" di ringkasan. Bukan pelacak progres: tidak ada
// centang, persentase, atau riwayat, hanya subbab terakhir yang dibuka di perangkat ini.
const KUNCI_TERAKHIR = 'cpns2026.terakhir'; // { [idSubtes]: { bab, sub } }

function bacaLokal(kunci) {
  try {
    return JSON.parse(localStorage.getItem(kunci)) || {};
  } catch {
    return {};
  }
}

/** Subbab terakhir yang dibuka di subtes ini: {bab, sub} (id), atau null. */
export function bacaTerakhir(idSubtes) {
  const t = bacaLokal(KUNCI_TERAKHIR)[idSubtes];
  return t && typeof t.bab === 'string' && typeof t.sub === 'string' ? t : null;
}

export function tulisTerakhir(idSubtes, bab, sub) {
  try {
    localStorage.setItem(KUNCI_TERAKHIR, JSON.stringify({ ...bacaLokal(KUNCI_TERAKHIR), [idSubtes]: { bab, sub } }));
  } catch {
    // Penyimpanan penuh atau diblokir: tombol tetap "Mulai"
  }
}

// ---------- Riwayat Mini Tryout (localStorage, per perangkat dan per akun) ----------
// Tiap latihan menyimpan paling banyak MAKS_RIWAYAT pengerjaan terakhir yang SUDAH selesai, terbaru
// dulu; pengerjaan yang lebih lama terbuang sendiri. Tiap entri menyimpan ringkasannya (waktu, skor)
// dan jawaban lengkapnya beserta sidik tiap soal (sidikSoal di shared/latihan.js), jadi halaman hasil
// dan pembahasan tiap pengerjaan bisa dibuka lagi selama soalnya masih sama (cocokkanJawaban).
// Jawaban yang sedang dikerjakan sengaja tidak disimpan (memuat ulang = mulai lagi, seperti
// diperingatkan sebelum ujian). Riwayat ada di perangkat ini saja, tidak di server: tidak ikut ke
// perangkat lain dan hilang bila data situs di browser dihapus. Dipisah per akun (nama pengguna),
// supaya dua akun yang memakai satu perangkat tidak saling melihat riwayat.
const KUNCI_RIWAYAT = 'cpns2026.riwayatLatihan'; // { [akun]: { "<subtes>/<no>": [entri terbaru, …] } }

/** Jumlah pengerjaan terakhir yang disimpan untuk tiap latihan. */
export const MAKS_RIWAYAT = 5;

// Dipakai bila localStorage tidak bisa ditulis (mode privat, penyimpanan penuh): riwayat tetap ada
// sampai halaman dimuat ulang, supaya hasil yang baru selesai tetap bisa dibuka.
let salinanRiwayat = null;

const semuaRiwayat = () => salinanRiwayat || bacaLokal(KUNCI_RIWAYAT);
const kunciAkun = (akun) => String(akun || '').trim().toLowerCase() || '-';

function rapikanEntri(h) {
  if (!h || typeof h.id !== 'string' || !h.id || !Array.isArray(h.jawab)) return null;
  return {
    id: h.id,
    selesai: Number(h.selesai) || 0,
    durasi: Number(h.durasi) || 0,
    pakai: Number(h.pakai) || 0,
    habis: Boolean(h.habis),
    skor: Number(h.skor) || 0,
    maks: Number(h.maks) || 0,
    sidik: Array.isArray(h.sidik) ? h.sidik.map(String) : [],
    jawab: h.jawab.map((x) => (typeof x === 'string' ? x : '')),
    ragu: h.jawab.map((_, i) => Boolean(h.ragu?.[i])),
  };
}

/**
 * Riwayat pengerjaan satu latihan milik `akun`, terbaru dulu (paling banyak MAKS_RIWAYAT). Ringkasan
 * tiap entri (`selesai`, `durasi`, `pakai`, `habis`, `skor`, `maks`) berlaku apa adanya, jadi daftar
 * latihan bisa menampilkannya tanpa memuat soal. `jawab` dan `ragu` mengikuti urutan soal SAAT
 * dikerjakan (`sidik`): sebelum dipakai, cocokkan dulu dengan soal sekarang (cocokkanJawaban).
 * @returns {Array<{id: string, selesai: number, durasi: number, pakai: number, habis: boolean, skor: number, maks: number, sidik: string[], jawab: string[], ragu: boolean[]}>}
 *   `id` dipakai di alamat (?hasil=<id>), `selesai` = waktu selesai (ms)
 */
export function bacaRiwayatLatihan(akun, idSubtes, no) {
  const daftar = semuaRiwayat()[kunciAkun(akun)]?.[`${idSubtes}/${no}`];
  if (!Array.isArray(daftar)) return [];
  return daftar.map(rapikanEntri).filter(Boolean).slice(0, MAKS_RIWAYAT);
}

/**
 * Catat satu pengerjaan yang baru selesai di urutan teratas dan buang yang melebihi MAKS_RIWAYAT.
 * @param {{durasi: number, pakai: number, habis: boolean, skor: number, maks: number, sidik: string[], jawab: string[], ragu: boolean[]}} hasil
 * @returns {string} id entri yang tersimpan
 */
export function tambahRiwayatLatihan(akun, idSubtes, no, hasil) {
  const selesai = Date.now();
  const semua = semuaRiwayat();
  const milik = semua[kunciAkun(akun)] && typeof semua[kunciAkun(akun)] === 'object' ? semua[kunciAkun(akun)] : {};
  const lama = Array.isArray(milik[`${idSubtes}/${no}`]) ? milik[`${idSubtes}/${no}`] : [];
  // id = waktu selesai (basis 36, pendek di alamat); dua pengerjaan satu latihan tidak mungkin selesai bersamaan
  const entri = { id: selesai.toString(36), selesai, ...hasil };
  const lanjut = { ...semua, [kunciAkun(akun)]: { ...milik, [`${idSubtes}/${no}`]: [entri, ...lama.filter((h) => h?.id !== entri.id)].slice(0, MAKS_RIWAYAT) } };
  try {
    localStorage.setItem(KUNCI_RIWAYAT, JSON.stringify(lanjut));
    salinanRiwayat = null;
  } catch {
    salinanRiwayat = lanjut;
  }
  return entri.id;
}

/** Gerak dikurangi (pengaturan aksesibilitas perangkat). */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
