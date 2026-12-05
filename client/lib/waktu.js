// Waktu riwayat masuk dalam jam perangkat pengguna (mis. WITA), bukan jam server.
const FORMAT_JAM = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const FORMAT_TGL = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
const FORMAT_TGL_TAHUN = new Intl.DateTimeFormat('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const RELATIF = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });
const awalHari = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

function teksTanggal(ms) {
  const d = new Date(ms);
  const kini = new Date();
  const selisih = Math.round((awalHari(kini) - awalHari(d)) / 86400000);
  if (selisih === 0) return 'Hari ini';
  if (selisih === 1) return 'Kemarin';
  if (selisih === -1) return 'Besok';
  return (d.getFullYear() === kini.getFullYear() ? FORMAT_TGL : FORMAT_TGL_TAHUN).format(d);
}

function teksRelatif(ms) {
  const detik = Math.round((ms - Date.now()) / 1000);
  for (const [satuan, n] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
    if (Math.abs(detik) >= n) return RELATIF.format(Math.round(detik / n), satuan);
  }
  return 'baru saja';
}

/** Teks waktu per format: jam ("14.15"), tanggal ("Hari ini", "Kam, 3 Des"), waktu (keduanya), relatif. */
export const TEKS_WAKTU = {
  jam: (ms) => FORMAT_JAM.format(ms),
  tanggal: teksTanggal,
  waktu: (ms) => `${teksTanggal(ms)}, ${FORMAT_JAM.format(ms)}`,
  relatif: teksRelatif,
};
