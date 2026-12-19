// Mini Tryout (latihan berwaktu): penilaian, ambang batas, pilihan durasi, dan ringkasan, dipakai
// bersama server (server/api.js) dan klien React. Satu latihan = satu file
// materi/latihan/<subtes>-<nomor>.json (lihat README).
import { totalSoal, namaPoin } from './materi.js';

/**
 * Penanda asal satu soal subbab, dari `sumber` di materi/*.json. Mengikuti label pengajar di video
 * kelas, bukan rilis resmi BKN: {jenis: 'asli', tahun: 2025} → "Soal asli SKD 2025";
 * {jenis: 'model', tahun: 2024} → "Model soal TIU SKD 2024"; {jenis: 'model'} → "Model soal TIU".
 * `subtes` (bawaan "TIU") hanya untuk model soal subtes lain.
 */
export function teksSumber(s) {
  if (!s?.jenis) return '';
  if (s.jenis === 'asli') return `Soal asli SKD ${s.tahun}`;
  return `Model soal ${s.subtes || 'TIU'}${s.tahun ? ` SKD ${s.tahun}` : ''}`;
}

/**
 * Aspek satu soal TKP, mis. "Jejaring Kerja": nama poin kisi-kisi dari `topik` soal itu, seperti label
 * aspek di soal asli (diminta pengguna 2026-12-19). Soal tanpa `skor` (TWK, TIU) tidak berlabel.
 * @param {object} subtes subtes dari kisi-kisi.json (berisi `topik`)
 */
export function aspekSoal(q, subtes) {
  if (!q?.skor || !q.topik) return '';
  const t = subtes?.topik?.find((x) => x.id === q.topik);
  return t ? namaPoin(t) : '';
}

/** TWK & TIU: jawaban benar 5, salah atau kosong 0. TKP memakai `skor` per opsi (1–5), kosong 0. */
export const NILAI_BENAR = 5;

/**
 * Pilihan durasi (menit) satu subtes dari `waktu` di kisi-kisi.json: tiap menit dari waktu ideal
 * sampai batas longgar, mis. TWK {ideal: 20, maks: 25} → [20, 21, 22, 23, 24, 25].
 */
export function pilihanDurasi(waktu) {
  const ideal = Math.round(Number(waktu?.ideal)) || 0;
  const maks = Math.max(ideal, Math.round(Number(waktu?.maks)) || 0);
  if (ideal <= 0) return [];
  return Array.from({ length: maks - ideal + 1 }, (_, i) => ideal + i);
}

/** Rentang durasi untuk teks, mis. "20–25 menit" ("20 menit" bila hanya satu pilihan). */
export function rentangDurasi(waktu) {
  const p = pilihanDurasi(waktu);
  if (!p.length) return '';
  return p.length > 1 ? `${p[0]}–${p.at(-1)} menit` : `${p[0]} menit`;
}

/** Nilai tertinggi yang bisa didapat dari satu soal. */
export function nilaiMaks(q) {
  return q?.skor ? Math.max(0, ...Object.values(q.skor).map(Number)) : NILAI_BENAR;
}

/** Nilai satu soal untuk pilihan `pilih` ('' = tidak dijawab). */
export function nilaiSoal(q, pilih) {
  if (!pilih) return 0;
  if (q?.skor) return Number(q.skor[pilih]) || 0;
  return pilih === q?.jawaban ? NILAI_BENAR : 0;
}

/** Opsi dengan nilai tertinggi: kunci jawaban, atau opsi berskor terbesar pada soal TKP. */
export function opsiTerbaik(q) {
  if (!q?.skor) return q?.jawaban || '';
  const maks = nilaiMaks(q);
  return Object.keys(q.skor).find((k) => Number(q.skor[k]) === maks) || '';
}

/** Hasil satu soal: 'benar' (nilai penuh), 'salah' (dijawab, tidak penuh), atau 'kosong'. */
export function hasilSoal(q, pilih) {
  if (!pilih) return 'kosong';
  return nilaiSoal(q, pilih) === nilaiMaks(q) ? 'benar' : 'salah';
}

/**
 * Rekap satu pengerjaan.
 * @param {Array} soal    soal latihan (urutannya = nomor soal)
 * @param {string[]} jawab pilihan per soal ('' = tidak dijawab)
 * @returns {{skor: number, maks: number, benar: number, salah: number, kosong: number, hasil: string[],
 *   perTopik: Array<{id: string, total: number, benar: number, skor: number, maks: number}>}}
 */
export function rekapHasil(soal, jawab) {
  const r = { skor: 0, maks: 0, benar: 0, salah: 0, kosong: 0, hasil: [], perTopik: [] };
  const topik = new Map();
  soal.forEach((q, i) => {
    const pilih = jawab?.[i] || '';
    const h = hasilSoal(q, pilih);
    const n = nilaiSoal(q, pilih);
    const m = nilaiMaks(q);
    r.hasil.push(h);
    r[h] += 1;
    r.skor += n;
    r.maks += m;
    const id = q.topik || '';
    if (!topik.has(id)) topik.set(id, { id, total: 0, benar: 0, skor: 0, maks: 0 });
    const t = topik.get(id);
    t.total += 1;
    t.benar += h === 'benar' ? 1 : 0;
    t.skor += n;
    t.maks += m;
  });
  r.perTopik = [...topik.values()];
  return r;
}

/**
 * Urutan opsi satu soal untuk satu pengerjaan: huruf opsi aslinya dalam urutan acak (diacak tiap kali
 * ujian dimulai, seperti CAT; diminta pengguna 2026-12-10). Soal ber-`"acakOpsi": false` tetap
 * berurutan, untuk opsi yang merujuk opsi lain ("A dan B benar", "Semua jawaban di atas").
 * Jawaban tetap disimpan dengan huruf aslinya (penilaian dan sidik soal tidak berubah); urutannya ikut
 * disimpan di riwayat, jadi pembahasan tampil dengan susunan yang sama (lihat hurufTampil).
 * @param {() => number} [acak] sumber angka acak 0–1 (bawaan Math.random)
 * @returns {string[]} mis. ['C', 'A', 'E', 'B', 'D']
 */
export function acakOpsi(q, acak = Math.random) {
  const huruf = Object.keys(q?.opsi || {});
  if (q?.acakOpsi === false) return huruf;
  for (let i = huruf.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [huruf[i], huruf[j]] = [huruf[j], huruf[i]];
  }
  return huruf;
}

/**
 * Susunan opsi yang dipakai untuk menampilkan soal: `urutan` bila berisi tepat semua huruf opsi soal
 * itu, selain itu urutan asli (pengerjaan lama sebelum opsi diacak, atau soal yang opsinya berubah).
 */
export function susunanOpsi(q, urutan) {
  const asli = Object.keys(q?.opsi || {});
  const sah = Array.isArray(urutan) && urutan.length === asli.length && asli.every((k) => urutan.includes(k));
  return sah ? urutan : asli;
}

/**
 * Peta huruf asli → huruf yang tampil untuk satu susunan: opsi di posisi ke-n berhuruf ke-n (A, B, C
 * dari atas). Mis. susunan ['C', 'A', 'B'] → { C: 'A', A: 'B', B: 'C' }.
 */
export function hurufTampil(q, susunan) {
  const asli = Object.keys(q?.opsi || {});
  return Object.fromEntries(susunan.map((k, i) => [k, asli[i]]));
}

/** Satu huruf opsi di teks pembahasan, mis. "Opsi C" / "opsi E". */
const RUJUKAN_OPSI = /\b([Oo]psi)(\s+)([A-Z])\b/g;

/**
 * Pembahasan dengan huruf opsi disesuaikan ke susunan yang tampil (`peta` dari hurufTampil): rujukan
 * "Opsi X" di teks dan label daftar alasan per opsi (A, B, D, E) diganti, lalu daftar yang semua
 * butirnya berlabel opsi diurutkan ulang menurut huruf barunya. Pembahasan di file tetap ditulis dengan
 * huruf asli. Peta kosong/identitas → pembahasan dikembalikan apa adanya.
 */
export function sesuaikanHurufPembahasan(blok, peta) {
  if (!peta || Object.entries(peta).every(([k, v]) => k === v)) return blok;
  const ganti = (teks) => teks.replace(RUJUKAN_OPSI, (m, kata, spasi, h) => (peta[h] ? kata + spasi + peta[h] : m));
  const jalan = (x) => {
    if (typeof x === 'string') return ganti(x);
    if (Array.isArray(x)) return x.map(jalan);
    if (!x || typeof x !== 'object') return x;
    const baru = {};
    for (const [k, v] of Object.entries(x)) baru[k] = k === 'label' && typeof v === 'string' && peta[v] ? peta[v] : k === 'type' ? v : jalan(v);
    // Daftar alasan per opsi: urutkan menurut huruf baru (butir lain, mis. berlabel "Usul", dibiarkan)
    if (baru.type === 'list' && Array.isArray(x.items) && x.items.length > 1 && x.items.every((it) => typeof it?.label === 'string' && peta[it.label])) {
      baru.items = [...baru.items].sort((a, b) => a.label.localeCompare(b.label));
    }
    return baru;
  };
  return jalan(blok);
}

/**
 * Sidik isi satu soal (pertanyaan, opsi, dan kunci/skor; tanpa pembahasan): teks pendek yang sama
 * selama isi soalnya sama. Riwayat pengerjaan menyimpan sidik tiap soal, karena nomor urut dan `id`
 * soal bukan pengenal yang tetap: soal bisa dipindah ke nomor lain dan id-nya ikut dinomori ulang.
 */
export function sidikSoal(q) {
  const teks = JSON.stringify([q?.pertanyaan ?? '', q?.opsi ?? {}, q?.skor ?? q?.jawaban ?? '']);
  // FNV-1a 32-bit: cukup untuk membedakan puluhan soal dalam satu latihan
  let h = 0x811c9dc5;
  for (let i = 0; i < teks.length; i++) {
    h ^= teks.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Cocokkan satu pengerjaan lama dengan soal sekarang lewat sidiknya, supaya jawaban tetap menempel
 * pada soalnya walaupun urutan soal berubah.
 * @param {{sidik: string[], jawab: string[], ragu: boolean[], urutan?: string[][]}} entri pengerjaan tersimpan
 * @param {string[]} sidikKini sidik soal sekarang, menurut urutan soal
 * @returns {{jawab: string[], ragu: boolean[], urutan: string[][]}} menurut urutan soal sekarang
 *   (`urutan` = susunan opsi saat dikerjakan, [] bila tidak tersimpan); null bila soalnya
 *   sudah tidak sama (ada yang diubah, ditambah, atau dihapus), jadi rinciannya tidak bisa dipercaya
 */
export function cocokkanJawaban(entri, sidikKini) {
  const lama = entri?.sidik;
  if (!Array.isArray(lama) || lama.length !== sidikKini.length || entri.jawab?.length !== lama.length) return null;
  const letak = new Map();
  lama.forEach((s, i) => letak.set(s, [...(letak.get(s) || []), i]));
  const jawab = [];
  const ragu = [];
  const urutan = [];
  for (const s of sidikKini) {
    const i = letak.get(s)?.shift();
    if (i === undefined) return null;
    jawab.push(entri.jawab[i] || '');
    ragu.push(Boolean(entri.ragu?.[i]));
    urutan.push(Array.isArray(entri.urutan?.[i]) ? entri.urutan[i] : []);
  }
  return { jawab, ragu, urutan };
}

/**
 * Nilai ambang batas (passing grade) untuk latihan bernilai maksimal `maks`. `ambang` subtes di
 * kisi-kisi.json berlaku untuk subtes penuh (mis. TWK 65 dari 150); latihan yang jumlah soalnya berbeda
 * memakai perbandingan yang sama, dibulatkan ke atas. 0 = subtes tanpa ambang.
 */
export function ambangLatihan(subtes, maks) {
  const ambang = Number(subtes?.ambang) || 0;
  const penuh = totalSoal(subtes) * NILAI_BENAR;
  if (!ambang || !penuh || !(maks > 0)) return 0;
  return Math.ceil((ambang * maks) / penuh);
}

/** Skor terhadap ambang batas: 'lulus' (mencapai ambang), 'kurang' (di bawahnya), atau '' (tanpa ambang). */
export function statusAmbang(skor, ambang) {
  if (!(ambang > 0)) return '';
  return skor >= ambang ? 'lulus' : 'kurang';
}

/**
 * Ringkasan satu latihan untuk daftar (tanpa soal): dikirim bersama /data/awal. `deskripsi` di file
 * latihan adalah catatan penyusun dan tidak ikut dikirim atau ditampilkan.
 */
export function ringkasLatihan(l) {
  return {
    no: l.nomor,
    judul: l.judul || `Latihan ${l.nomor}`,
    nSoal: (l.soal || []).length,
  };
}

/** Detik → "mm:ss" (atau "j:mm:ss" bila satu jam ke atas). Nilai negatif dianggap 0. */
export function formatWaktu(detik) {
  const d = Math.max(0, Math.round(detik));
  const j = Math.floor(d / 3600);
  const m = Math.floor((d % 3600) / 60);
  const s = String(d % 60).padStart(2, '0');
  return j ? `${j}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`;
}

/** Detik → teks untuk pembaca layar dan keterangan, mis. "18 menit 42 detik". */
export function waktuTerbaca(detik) {
  const d = Math.max(0, Math.round(detik));
  const m = Math.floor(d / 60);
  const s = d % 60;
  return [m ? `${m} menit` : '', s || !m ? `${s} detik` : ''].filter(Boolean).join(' ');
}
