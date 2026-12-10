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
// Satu penanda per subtes untuk tombol "Lanjutkan" di ringkasan: hanya subbab terakhir yang dibuka di
// perangkat ini. Centang "sudah dibaca" per subbab terpisah, di lib/dibaca.js.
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

// ---------- Riwayat Mini Tryout (tersimpan di akun) ----------
// Tiap latihan menyimpan paling banyak MAKS_RIWAYAT pengerjaan terakhir yang SUDAH selesai, terbaru
// dulu; pengerjaan yang lebih lama terbuang sendiri. Tiap entri menyimpan ringkasannya (waktu, skor)
// dan jawaban lengkapnya beserta sidik tiap soal (sidikSoal di shared/latihan.js), jadi halaman hasil
// dan pembahasan tiap pengerjaan bisa dibuka lagi selama soalnya masih sama (cocokkanJawaban).
// Jawaban yang sedang dikerjakan sengaja tidak disimpan (memuat ulang = mulai lagi, seperti
// diperingatkan sebelum ujian).
//
// Riwayat disimpan di server (server/riwayat.js), jadi ikut ke perangkat mana pun dan bisa dilihat
// lewat mode pantau. Aplikasi memegang salinannya di memori (isinya datang bersama /data/awal), supaya
// halaman tetap bisa membacanya seketika. Pengerjaan yang baru selesai masuk antrean kirim di
// localStorage lebih dulu, lalu dikirim ke server; antrean baru dikosongkan setelah server menjawab
// tersimpan, jadi hasil yang diselesaikan saat offline tidak hilang dan terkirim begitu online lagi.
// Antrean memakai kunci yang sama dengan riwayat lama yang dulu hanya disimpan di perangkat, jadi
// riwayat lama itu ikut terkirim (sekali) saat akun itu membuka aplikasi. Antrean dipisah per akun:
// bagian akun lain yang pernah masuk di perangkat yang sama tidak disentuh.
const KUNCI_ANTREAN = 'cpns2026.riwayatLatihan'; // { [akun]: { "<subtes>/<no>": [entri terbaru, …] } }

/** Jumlah pengerjaan terakhir yang disimpan untuk tiap latihan. */
export const MAKS_RIWAYAT = 5;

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
    // Susunan opsi tiap soal saat dikerjakan (huruf asli dalam urutan tampil); [] = tidak diacak
    urutan: h.jawab.map((_, i) => (Array.isArray(h.urutan?.[i]) ? h.urutan[i].map(String) : [])),
  };
}

// Dipakai bila localStorage tidak bisa ditulis (mode privat, penyimpanan penuh): antrean tetap ada
// sampai halaman dimuat ulang.
let cadanganAntrean = null;
const bacaAntrean = () => cadanganAntrean || bacaLokal(KUNCI_ANTREAN);
function tulisAntrean(isi) {
  try {
    localStorage.setItem(KUNCI_ANTREAN, JSON.stringify(isi));
    cadanganAntrean = null;
  } catch {
    cadanganAntrean = isi;
  }
}

/** Antrean kirim milik `akun`: { "<subtes>/<no>": [entri] } (hanya bagian yang bentuknya benar). */
function antreanAkun(akun) {
  const m = bacaAntrean()[kunciAkun(akun)];
  return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
}

// Salinan di memori: akun yang tampil dan riwayatnya per latihan, gabungan dari server dan antrean.
let pemilik = '';
let dariServer = []; // [{subtes, no, …entri}] seperti jawaban server
let salinan = new Map(); // "<subtes>/<no>" → [entri terbaru dulu]
let pakaiAntrean = false;

function susunSalinan() {
  const peta = new Map();
  const tambah = (kunci, e) => {
    const r = rapikanEntri(e);
    if (!r) return;
    const daftar = peta.get(kunci) || [];
    if (!daftar.some((x) => x.id === r.id)) daftar.push(r);
    peta.set(kunci, daftar);
  };
  for (const e of dariServer) tambah(`${e.subtes}/${e.no}`, e);
  if (pakaiAntrean)
    for (const [kunci, daftar] of Object.entries(antreanAkun(pemilik))) if (Array.isArray(daftar)) for (const e of daftar) tambah(kunci, e);
  for (const daftar of peta.values()) daftar.sort((a, b) => b.selesai - a.selesai || (a.id < b.id ? 1 : -1)).splice(MAKS_RIWAYAT);
  salinan = peta;
}

/**
 * Pasang riwayat akun yang tampil (dari /data/awal). `antrean` = gabungkan juga antrean kirim akun ini
 * di perangkat ini (false saat mode pantau: yang tampil riwayat akun lain, hanya dari server).
 */
export function pasangRiwayat(akun, daftar, { antrean = true } = {}) {
  pemilik = kunciAkun(akun);
  dariServer = Array.isArray(daftar) ? daftar : [];
  pakaiAntrean = antrean;
  susunSalinan();
}

/**
 * Riwayat pengerjaan satu latihan milik akun yang tampil, terbaru dulu (paling banyak MAKS_RIWAYAT).
 * Ringkasan tiap entri (`selesai`, `durasi`, `pakai`, `habis`, `skor`, `maks`) berlaku apa adanya,
 * jadi daftar latihan bisa menampilkannya tanpa memuat soal. `jawab` dan `ragu` mengikuti urutan soal
 * SAAT dikerjakan (`sidik`): sebelum dipakai, cocokkan dulu dengan soal sekarang (cocokkanJawaban).
 * @returns {Array<{id: string, selesai: number, durasi: number, pakai: number, habis: boolean, skor: number, maks: number, sidik: string[], jawab: string[], ragu: boolean[]}>}
 *   `id` dipakai di alamat (?hasil=<id>), `selesai` = waktu selesai (ms)
 */
export function bacaRiwayatLatihan(idSubtes, no) {
  return salinan.get(`${idSubtes}/${no}`) || [];
}

/**
 * Catat satu pengerjaan yang baru selesai milik `akun` (akun yang masuk, bukan mode pantau): masuk
 * salinan di memori dan antrean kirim, lalu dikirim ke server.
 * @param {{durasi: number, pakai: number, habis: boolean, skor: number, maks: number, sidik: string[], jawab: string[], ragu: boolean[], urutan: string[][]}} hasil
 * @returns {string} id entri yang tersimpan
 */
export function tambahRiwayatLatihan(akun, idSubtes, no, hasil) {
  const selesai = Date.now();
  // id = waktu selesai (basis 36, pendek di alamat); dua pengerjaan satu latihan tidak mungkin selesai bersamaan
  const entri = { id: selesai.toString(36), selesai, ...hasil };
  const kunci = `${idSubtes}/${no}`;
  const semua = bacaAntrean();
  const milik = antreanAkun(akun);
  const lama = Array.isArray(milik[kunci]) ? milik[kunci] : [];
  tulisAntrean({ ...semua, [kunciAkun(akun)]: { ...milik, [kunci]: [entri, ...lama.filter((h) => h?.id !== entri.id)].slice(0, MAKS_RIWAYAT) } });
  if (pemilik !== kunciAkun(akun)) pasangRiwayat(akun, [], { antrean: true });
  susunSalinan();
  kirimTertunda(akun);
  return entri.id;
}

/** Satu kiriman paling banyak sekian entri (batas server: MAKS_KIRIM di server/riwayat.js). */
const MAKS_KIRIM = 500;
let sedangKirim = false;
let kirimLagi = false;

/**
 * Kirim antrean `akun` ke server. Entri yang sudah dijawab tersimpan dibuang dari antrean (termasuk
 * yang ditolak server karena tidak sah, mis. latihannya sudah dihapus); gagal (offline, sesi habis,
 * server bermasalah) → antrean dibiarkan dan dicoba lagi lain kali.
 */
export async function kirimTertunda(akun) {
  if (sedangKirim) {
    kirimLagi = true;
    return;
  }
  const kunci = kunciAkun(akun);
  const entri = Object.entries(antreanAkun(akun))
    .flatMap(([kode, daftar]) => {
      const [subtes, no] = kode.split('/');
      return Array.isArray(daftar) ? daftar.map(rapikanEntri).filter(Boolean).map((e) => ({ subtes, no: Number(no), ...e })) : [];
    })
    .slice(0, MAKS_KIRIM);
  if (!entri.length) return;
  sedangKirim = true;
  try {
    const res = await fetch('/data/riwayat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ entri }),
    });
    if (!res.ok) return;
    const isi = await res.json().catch(() => ({}));
    if (!isi.ok) return;
    // Buang yang terkirim saja: antrean bisa bertambah selama menunggu jawaban
    const terkirim = new Set(entri.map((e) => `${e.subtes}/${e.no}/${e.id}`));
    const semua = bacaAntrean();
    const sisa = {};
    for (const [kode, daftar] of Object.entries(antreanAkun(akun))) {
      const tinggal = Array.isArray(daftar) ? daftar.filter((e) => !terkirim.has(`${kode}/${e?.id}`)) : [];
      if (tinggal.length) sisa[kode] = tinggal;
    }
    const { [kunci]: _lama, ...lain } = semua;
    tulisAntrean(Object.keys(sisa).length ? { ...lain, [kunci]: sisa } : lain);
    if (pemilik === kunci && Array.isArray(isi.riwayat)) dariServer = isi.riwayat;
    if (pemilik === kunci) susunSalinan();
  } catch {
    // Offline atau jawaban rusak: dicoba lagi saat online / aplikasi dibuka lagi
  } finally {
    sedangKirim = false;
    if (kirimLagi) {
      kirimLagi = false;
      kirimTertunda(akun);
    }
  }
}

/** Gerak dikurangi (pengaturan aksesibilitas perangkat). */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
