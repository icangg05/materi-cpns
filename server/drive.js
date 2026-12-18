// Isi video dan PDF referensi dari Google Drive: GET /materi/drive/<id file>. Google kadang memblokir jaringan
// rumah atau HP untuk sementara ("automated queries", 403); permintaan dari sini memakai jaringan server, jadi
// tidak ikut terblokir. Bila server yang ditolak, browser mencoba langsung ke Drive API (client/lib/drive.js).
//
// Di Vercel lalu lintas server dijatah (paket Hobby: Fast Origin Transfer 10 GB per bulan), dan situsnya bisa
// dihentikan bila lewat. Karena itu di sana pemakaian tiap bulan dicatat (tabel lalu_lintas) dan ada batasnya.
import https from 'node:https';
import { pipeline } from 'node:stream';
import { KUNCI_DRIVE, SITUS, VERCEL } from './config.js';
import * as data from './data.js';
import { sql, tersedia } from './db.js';
import { denganSkema } from './skema.js';
import { kumpulkanReferensi } from '../shared/materi.js';

// Per jawaban; browser meminta potongan berikutnya sendiri. Jawaban fungsi Vercel maksimal sekitar 4,5 MB
const POTONG = (VERCEL ? 4 : 16) * 1024 * 1024;
const BATAS_BULAN = 8 * 1024 ** 3;
const TUNGGU = 6000; // ms menunggu Google mulai menjawab
const JEDA_DITOLAK = 10 * 60 * 1000; // ms

/** Tautan referensi file ini; hanya file yang ditautkan di materi. */
function referensiFile(id) {
  for (const s of data.kisiKisi().subtes) {
    const r = kumpulkanReferensi(data.materiSubtes(s.id)).find((x) => String(x.url).includes(`/d/${id}/`));
    if (r) return r;
  }
  return null;
}
const terdaftar = (id) => Boolean(referensiFile(id));

/** Tambah pemakaian bulan ini. @returns {Promise<boolean>} masih di bawah batas */
async function catatPemakaian(byte) {
  if (!VERCEL || !tersedia) return true;
  const bulan = new Date().toISOString().slice(0, 7);
  try {
    const [baris] = await denganSkema(() => sql`
      insert into lalu_lintas (bulan, byte) values (${bulan}, ${byte})
      on conflict (bulan) do update set byte = lalu_lintas.byte + excluded.byte
      returning byte`);
    return Number(baris.byte) <= BATAS_BULAN;
  } catch (e) {
    console.error('Pemakaian lalu lintas gagal dicatat:', e);
    return true;
  }
}

// Drive API (Referer: key-nya dibatasi ke alamat situs ini), lalu tautan unduh file yang dibagikan. Yang baru saja
// menolak dicoba belakangan.
const ALAMAT = [
  KUNCI_DRIVE && { buat: (id) => `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${encodeURIComponent(KUNCI_DRIVE)}`, headers: { Referer: `${SITUS.url}/` }, ditolak: 0 },
  { buat: (id) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`, headers: {}, ditolak: 0 },
].filter(Boolean);

const sambungan = new https.Agent({ keepAlive: true });

function minta(alamat, headers) {
  return new Promise((selesai, gagal) => {
    const req = https.get(alamat, { headers, agent: sambungan }, (jawab) => {
      req.setTimeout(0); // isinya boleh tersendat: browser berhenti mengambil saat videonya dijeda
      selesai(jawab);
    });
    req.setTimeout(TUNGGU, () => req.destroy(new Error('Google Drive tidak menjawab.')));
    req.on('error', gagal);
  });
}

/** Jawaban Google untuk sepotong isi file, dari alamat pertama yang berhasil. `akhir` kosong = sampai akhir file. */
async function ambil(id, awal, akhir = '') {
  let kode = 0;
  const baruDitolak = (a) => Date.now() - a.ditolak < JEDA_DITOLAK;
  for (const a of [...ALAMAT].sort((x, y) => baruDitolak(x) - baruDitolak(y))) {
    try {
      const jawab = await minta(a.buat(id), { ...a.headers, Range: `bytes=${awal}-${akhir}` });
      if (jawab.statusCode === 206 || jawab.statusCode === 416) return jawab;
      kode ||= jawab.statusCode;
      jawab.destroy();
    } catch (e) {
      console.warn(`Google Drive: ${e.message}`);
    }
    a.ditolak = Date.now();
  }
  throw Object.assign(new Error('Google Drive menolak.'), { kode });
}

export async function isiFile(req, res) {
  const { id } = req.params;
  if (!/^[\w-]{20,}$/.test(id) || !terdaftar(id)) return res.status(404).json({ pesan: 'File tidak ditemukan.' });
  const [, dari, sampai] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '') || [];
  if (!dari) return res.status(416).json({ pesan: 'Isi file hanya dikirim sepotong-sepotong (Range).' });
  const awal = Number(dari);
  const akhir = Math.min(sampai ? Number(sampai) : Infinity, awal + POTONG - 1);

  res.set('Cache-Control', 'no-store');
  if (!(await catatPemakaian(akhir - awal + 1))) {
    return res.status(503).json({ pesan: 'Jatah data server bulan ini sudah habis, dan Google sedang menolak jaringan ini. Coba lagi nanti, atau pakai jaringan lain.' });
  }
  let jawab;
  try {
    jawab = await ambil(id, awal, akhir);
  } catch (e) {
    return res.status(502).json({ pesan: `Google Drive sedang menolak permintaan${e.kode ? ` (kode ${e.kode})` : ''}. Tunggu beberapa menit, lalu coba lagi.` });
  }
  if (jawab.statusCode === 416) {
    jawab.destroy();
    return res.status(416).end(); // melewati akhir file
  }
  res.status(206);
  for (const h of ['content-type', 'content-range', 'content-length']) if (jawab.headers[h]) res.set(h, jawab.headers[h]);
  res.set('Accept-Ranges', 'bytes');
  // Boleh disimpan browser, jadi mengulang bagian yang sama tidak memakai jatah lagi
  res.set('Cache-Control', 'private, max-age=86400');
  // Browser memutus sambungan (mis. garis waktu digeser): unduhan dari Google ikut dihentikan
  pipeline(jawab, res, () => {});
}

const EKSTENSI = { 'video/mp4': 'mp4', 'application/pdf': 'pdf', 'video/webm': 'webm', 'video/x-matroska': 'mkv', 'video/quicktime': 'mov' };

/**
 * Unduh seluruh video Drive ke perangkat: GET /materi/drive/<id file>/unduh (diminta pengguna 2026-12-18). Isinya
 * dialirkan langsung ke pengelola unduhan browser, tidak ditampung di memori seperti PDF (videonya ratusan MB). Unduhan
 * yang terputus bisa dilanjutkan browser (Range). HEAD hanya memeriksa apakah Google mau melayani server ini, dipakai
 * tombol unduh sebelum mulai (client/lib/unduhVideo.js); bila tidak, tombolnya menawarkan unduhan langsung dari Drive.
 * Di Vercel tidak tersedia: jawaban fungsinya maksimal sekitar 4,5 MB, dan lalu lintasnya dijatah.
 */
export async function unduhFile(req, res) {
  const { id } = req.params;
  const r = /^[\w-]{20,}$/.test(id) ? referensiFile(id) : null;
  if (!r) return res.status(404).json({ pesan: 'File tidak ditemukan.' });
  res.set('Cache-Control', 'no-store');
  if (VERCEL) return res.status(501).json({ pesan: 'Unduhan lewat server tidak tersedia di sini.' });
  const [, dari, sampai] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '') || [];
  const awal = Number(dari) || 0;
  const cek = req.method === 'HEAD';
  let jawab;
  try {
    jawab = await ambil(id, cek ? 0 : awal, cek ? 0 : sampai);
  } catch (e) {
    return res.status(502).json({ pesan: `Google Drive sedang menolak permintaan${e.kode ? ` (kode ${e.kode})` : ''}.` });
  }
  if (jawab.statusCode === 416) {
    jawab.destroy();
    return res.status(416).end();
  }
  const [, potong, total] = /^bytes (\d+-\d+)\/(\d+)$/.exec(jawab.headers['content-range'] || '') || [];
  const tipe = String(jawab.headers['content-type'] || '').split(';')[0];
  const nama = String(r.judul || 'Video').replace(/[\\/:*?"<>|]+/g, ' - ').replace(/\s+/g, ' ').trim();
  res.attachment(`${nama}.${EKSTENSI[tipe] || 'mp4'}`);
  if (tipe) res.type(tipe);
  res.set('Accept-Ranges', 'bytes');
  if (cek) {
    jawab.destroy();
    if (total) res.set('Content-Length', total);
    return res.status(200).end();
  }
  if (dari && potong) {
    res.status(206).set('Content-Range', `bytes ${potong}/${total}`);
  } else res.status(200);
  if (jawab.headers['content-length']) res.set('Content-Length', jawab.headers['content-length']);
  pipeline(jawab, res, () => {});
}
