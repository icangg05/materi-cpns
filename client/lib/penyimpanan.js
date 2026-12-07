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

// ---------- Hasil latihan berwaktu (sessionStorage) ----------
// Hanya pengerjaan yang SUDAH selesai, satu per latihan, supaya halaman hasil dan pembahasan tetap
// ada saat dimuat ulang atau lewat tombol Kembali. Jawaban yang sedang dikerjakan sengaja tidak
// disimpan (memuat ulang = mulai lagi, seperti diperingatkan sebelum ujian). Bukan pelacak progres:
// hilang saat tab ditutup, dan ditimpa saat latihan yang sama dikerjakan lagi.
const KUNCI_LATIHAN = 'cpns2026.latihan'; // { "<subtes>/<no>": { durasi, jawab, ragu, pakai, habis, skor, maks } }

/**
 * Hasil tersimpan satu latihan, atau null. `nSoal` = jumlah soal sekarang: hasil dari versi latihan
 * yang jumlah soalnya berbeda dianggap tidak ada. `skor` dan `maks` ikut disimpan supaya daftar
 * latihan bisa menampilkannya tanpa memuat soal.
 * @returns {{durasi: number, jawab: string[], ragu: boolean[], pakai: number, habis: boolean, skor: number, maks: number} | null}
 */
export function bacaHasilLatihan(idSubtes, no, nSoal) {
  const h = bacaSesi(KUNCI_LATIHAN)[`${idSubtes}/${no}`];
  if (!h || !Array.isArray(h.jawab) || h.jawab.length !== nSoal) return null;
  return {
    durasi: Number(h.durasi) || 0,
    jawab: h.jawab.map((x) => (typeof x === 'string' ? x : '')),
    ragu: Array.from({ length: nSoal }, (_, i) => Boolean(h.ragu?.[i])),
    pakai: Number(h.pakai) || 0,
    habis: Boolean(h.habis),
    skor: Number(h.skor) || 0,
    maks: Number(h.maks) || 0,
  };
}

export function tulisHasilLatihan(idSubtes, no, hasil) {
  tulisSesi(KUNCI_LATIHAN, { ...bacaSesi(KUNCI_LATIHAN), [`${idSubtes}/${no}`]: hasil });
}

export function hapusHasilLatihan(idSubtes, no) {
  const semua = bacaSesi(KUNCI_LATIHAN);
  delete semua[`${idSubtes}/${no}`];
  tulisSesi(KUNCI_LATIHAN, semua);
}

/** Gerak dikurangi (pengaturan aksesibilitas perangkat). */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
