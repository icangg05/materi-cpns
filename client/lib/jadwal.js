// Jadwal seleksi (materi/jadwal.json): status tiap tahap dan hitung mundur SKD menurut tanggal di
// perangkat pengguna. Tanggal disimpan sebagai Date UTC tengah malam ("2027-02-02" → 2027-02-02T00:00Z),
// jadi selisih hari dan format tanggal tidak bergeser oleh zona waktu.
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_MS = 86400000;

const tanggal = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

/** Tanggal hari ini (YYYY-MM-DD) menurut jam perangkat. */
export function hariIniISO() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

const dd = (d) => String(d.getUTCDate()).padStart(2, '0');
export const tgl = (d, tahun = true) => `${dd(d)} ${BULAN[d.getUTCMonth()]}${tahun ? ` ${d.getUTCFullYear()}` : ''}`;

/** Untuk ubin tanggal dan judul kelompok bulan di modal jadwal: "02", "Feb", "Februari 2027". */
export const tglAngka = dd;
export const bulanPendek = (d) => BULAN[d.getUTCMonth()].slice(0, 3);
export const bulanTahun = (d) => `${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;

/** Lama tahap dalam hari, termasuk hari pertama dan terakhir. */
export const lamaHari = (a, b) => Math.round((b - a) / HARI_MS) + 1;

/**
 * Rentang tanggal gaya pengumuman: "05 s.d. 08 Januari 2027", "27 November 2026 s.d. 04 Januari 2027".
 * Hasilnya potongan berurutan; potongan berbentuk {utuh} tidak boleh terpotong baris (sel tabel sempit).
 * @returns {Array<string | {utuh: string}>}
 */
export function rentang(a, b) {
  if (+a === +b) return [{ utuh: tgl(a) }];
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return [{ utuh: tgl(a) }, ' s.d. ', { utuh: tgl(b) }];
  if (a.getUTCMonth() !== b.getUTCMonth()) return [{ utuh: tgl(a, false) }, ' s.d. ', { utuh: tgl(b) }];
  return [{ utuh: `${dd(a)} s.d.` }, ' ', { utuh: tgl(b) }];
}

/** Kegiatan dengan tanggal & status (selesai | berlangsung | nanti) per hari ini. */
export function siapkanJadwal(data, kiniISO = hariIniISO()) {
  const kini = tanggal(kiniISO);
  const kegiatan = (data?.kegiatan || []).map((k) => {
    const awal = tanggal(k.mulai);
    const akhir = tanggal(k.selesai);
    const status = kini > akhir ? 'selesai' : kini >= awal ? 'berlangsung' : 'nanti';
    return { ...k, awal, akhir, status };
  });
  const skd = kegiatan.find((k) => k.no === data?.skd) || null;
  const info = skd ? { ...skd, hari: Math.round((skd.awal - kini) / HARI_MS) } : null;
  return { kegiatan, skd, info, kini };
}

/**
 * Isi kartu hitung mundur SKD. `tanggal` dipisah dari `ket` supaya bisa ditampilkan tanpa terpotong
 * di tengah ("02 / Februari 2027").
 */
export function teksHitungMundur(info) {
  if (info.status === 'nanti' && info.hari > 0) {
    return { angka: String(info.hari), judul: 'hari menuju SKD', ket: 'Pelaksanaan SKD mulai', tanggal: tgl(info.awal) };
  }
  if (info.status !== 'selesai') {
    return { angka: null, judul: 'SKD sedang berlangsung', ket: 'Pelaksanaan SKD s.d.', tanggal: tgl(info.akhir) };
  }
  return { angka: null, judul: 'SKD sudah selesai', ket: 'Lihat tahap seleksi berikutnya', tanggal: '' };
}

/** Jadwal siap tampil (beranda), atau null bila jadwal kosong/tanpa SKD. */
export function jadwalBeranda(data) {
  if (!data) return null;
  const siap = siapkanJadwal(data);
  if (!siap.info) return null;
  return { judul: data.judul || 'Jadwal Seleksi CPNS', catatan: data.catatan, ...siap, ringkas: teksHitungMundur(siap.info) };
}
