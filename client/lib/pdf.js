// Halaman terakhir yang dibaca di tiap PDF (localStorage, per perangkat), dipakai penampil PDF dan kartu referensi.
const KUNCI = 'cpns2026.pdf'; // { [id file]: { h: halaman, n: jumlah halaman, w: waktu tulis (ms) } }
const MAKS = 50;

function bacaSemua() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI)) || {};
  } catch {
    return {};
  }
}

/** Halaman terakhir satu PDF {h, n}, atau null bila belum pernah dibuka di perangkat ini. */
export function bacaHalaman(id) {
  const p = bacaSemua()[id];
  return p && p.h > 0 && p.n > 0 ? { h: Math.min(p.h, p.n), n: p.n } : null;
}

/** Halaman untuk melanjutkan membaca: yang terakhir, atau 1 bila baru mulai atau sudah sampai akhir. */
export function halamanLanjut(id) {
  const p = bacaHalaman(id);
  return p && p.h < p.n ? p.h : 1;
}

export function tulisHalaman(id, h, n) {
  const semua = { ...bacaSemua(), [id]: { h, n, w: Date.now() } };
  const terbaru = Object.entries(semua).sort((a, b) => (b[1]?.w || 0) - (a[1]?.w || 0)).slice(0, MAKS);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(Object.fromEntries(terbaru)));
  } catch {
    // Penyimpanan penuh atau diblokir: PDF berikutnya dibuka dari halaman 1
  }
}
