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

/** Gerak dikurangi (pengaturan aksesibilitas perangkat). */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
