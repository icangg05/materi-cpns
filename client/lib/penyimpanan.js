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

/** Gerak dikurangi (pengaturan aksesibilitas perangkat). */
export const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
