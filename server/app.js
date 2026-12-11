// Aplikasi Express. Dipakai server lokal (server/index.js) dan Vercel (api/index.js).
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { ROOT, HTTPS, SITUS, VERSI_ASET } from './config.js';
import * as auth from './auth.js';
import { kenali, MINTA_HINT } from './perangkat.js';
import * as api from './api.js';
import { render } from './views.js';
import { url } from '../shared/materi.js';
import { DOKUMEN } from '../shared/dokumen.js';

const app = express();
app.disable('x-powered-by');
// Di Vercel, alamat IP pengunjung datang lewat X-Forwarded-For (ditimpa Vercel, tidak bisa dipalsukan)
if (HTTPS) app.set('trust proxy', true);

// ---------- Header keamanan ----------
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'self'"],
        // YouTube: skrip IFrame API untuk pemutar video (client/lib/mesinVideo.js), hanya dua alamat ini
        scriptSrc: ["'self'", 'https://www.youtube.com/iframe_api', 'https://www.youtube.com/s/player/'],
        styleSrc: ["'self'"],
        // Gambar mini video YouTube dan Drive
        imgSrc: ["'self'", 'data:', 'https://i.ytimg.com', 'https://lh3.googleusercontent.com'],
        // Pemutar video: iframe YouTube dan Drive, <video> dari server ini atau Drive API
        frameSrc: ['https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://drive.google.com'],
        mediaSrc: ["'self'", 'https://www.googleapis.com'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        manifestSrc: ["'self'"],
        formAction: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        ...(HTTPS ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    hsts: HTTPS ? { maxAge: 31536000 } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);
app.use((req, res, next) => {
  // Situs privat: jangan diindeks (pratinjau tautan WhatsApp tetap membaca halaman masuk)
  res.set('X-Robots-Tag', 'noindex, nofollow');
  next();
});

// File statis untuk server lokal. Di Vercel, public/ disajikan CDN sebelum permintaan sampai ke sini.
app.use(express.static(path.join(ROOT, 'public'), { index: false, redirect: false }));

// ---------- Alamat lama (situs statis) ----------
app.get('/index.html', (req, res) => res.redirect(301, '/'));
app.get('/subtes.html', (req, res) => {
  // Hash (#bab/subbab) ikut terbawa browser; halaman ringkasan (client/) memindahkannya ke alamat baru
  const id = String(req.query.id || '').toLowerCase();
  res.redirect(301, /^[a-z0-9-]+$/.test(id) ? url.subtes(id) : '/');
});

// ---------- PWA (tanpa sesi: dipakai browser sebelum/terlepas dari masuk) ----------
// Service worker di akar situs agar mencakup semua halaman. Versi aset disisipkan supaya tiap deploy
// memasang cache baru; no-cache agar browser selalu mengecek versi terbaru.
const sumberSw = fs.readFileSync(path.join(ROOT, 'views', 'sw.js'), 'utf8').replaceAll('__VERSI__', VERSI_ASET);
app.get('/sw.js', (req, res) => {
  res.set('Cache-Control', 'no-cache').type('application/javascript').send(sumberSw);
});
// Halaman saat tanpa jaringan; disimpan service worker ketika dipasang
app.get('/offline', (req, res) => {
  render(res, 'offline', { judul: `Offline | ${SITUS.nama}`, deskripsi: 'Tidak ada koneksi internet.' });
});

// ---------- Masuk & keluar ----------
/** Tujuan setelah masuk: hanya alamat di situs ini (cegah open redirect). */
function amanLanjut(nilai) {
  const s = String(nilai || '');
  if (!s.startsWith('/') || s.startsWith('//') || s.startsWith('/\\')) return '/';
  try {
    const u = new URL(s, 'http://situs.lokal');
    return u.origin === 'http://situs.lokal' && !u.pathname.startsWith('/masuk') ? u.pathname + u.search + u.hash : '/';
  } catch {
    return '/';
  }
}

/** Tolak POST dari situs lain (CSRF): Origin, bila ada, harus sama dengan host situs ini. */
function asalSama(req, res, next) {
  const asal = req.get('origin');
  if (req.get('sec-fetch-site') === 'cross-site') return res.status(403).send('Permintaan ditolak.');
  if (asal && asal !== 'null') {
    try {
      if (new URL(asal).host !== req.get('host')) return res.status(403).send('Permintaan ditolak.');
    } catch {
      return res.status(403).send('Permintaan ditolak.');
    }
  }
  next();
}

/** Isi mentah permintaan (maks. `batas` byte). */
async function bacaIsi(req, batas) {
  const potongan = [];
  let ukuran = 0;
  for await (const p of req) {
    ukuran += p.length;
    if (ukuran > batas) throw Object.assign(new Error('Isi permintaan terlalu besar.'), { status: 413 });
    potongan.push(p);
  }
  return Buffer.concat(potongan).toString('utf8');
}

/** Isi form (application/x-www-form-urlencoded). Vercel kadang sudah mengurainya ke req.body. */
async function bacaForm(req) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  if (typeof b === 'string' || Buffer.isBuffer(b)) return Object.fromEntries(new URLSearchParams(String(b)));
  return Object.fromEntries(new URLSearchParams(await bacaIsi(req, 8192)));
}

/** Isi JSON (maks. `batas` byte), atau null bila bukan JSON yang sah. */
async function bacaJson(req, batas) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  try {
    return JSON.parse(typeof b === 'string' || Buffer.isBuffer(b) ? String(b) : await bacaIsi(req, batas));
  } catch (err) {
    if (err.status) throw err;
    return null;
  }
}

function halamanMasuk(res, { status = 200, ...isi } = {}) {
  render(res, 'masuk', {
    judul: `${SITUS.nama} | Kisi-Kisi & Latihan Soal`,
    deskripsi: 'Rangkuman materi, latihan soal dengan pembahasan, dan jadwal SKD CPNS 2026 untuk TWK, TIU, dan TKP sesuai kisi-kisi.',
    og: true,
    nama: '',
    ingat: false,
    lanjut: '/',
    ...isi,
  }, status);
}

app.get('/masuk', async (req, res) => {
  const lanjut = amanLanjut(req.query.lanjut);
  if ((await auth.cekSesi(req)).pengguna) return res.redirect(303, lanjut);
  res.set('Cache-Control', 'no-store');
  // Minta model HP & versi OS asli (Chrome/Edge) untuk nama perangkat di riwayat masuk
  res.set('Accept-CH', MINTA_HINT);
  const kunci = auth.statusKunci(req.ip);
  halamanMasuk(res, { lanjut, sampai: kunci.sampai || 0 });
});

app.post('/masuk', asalSama, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const form = await bacaForm(req);
  const nama = auth.normalNama(form.nama).slice(0, 64);
  const sandi = String(form.sandi || '');
  const ingat = form.ingat === 'on' || form.ingat === '1';
  const lanjut = amanLanjut(form.lanjut);
  const isi = { nama, ingat, lanjut };

  const kunci = auth.statusKunci(req.ip);
  if (kunci.sampai) return halamanMasuk(res, { ...isi, status: 429, sampai: kunci.sampai });
  if (!nama || !sandi) {
    return halamanMasuk(res, { ...isi, status: 400, pesan: { jenis: 'error', teks: 'Nama pengguna dan kata sandi wajib diisi.' } });
  }

  const gangguan = () => halamanMasuk(res, { ...isi, status: 503, pesan: { jenis: 'error', teks: 'Server sedang bermasalah, jadi belum bisa masuk. Coba lagi sebentar lagi.' } });
  let hasil;
  try {
    hasil = await auth.periksaSandi(nama, sandi);
  } catch (err) {
    console.error('[masuk] Gagal membaca akun:', err.message);
    return gangguan();
  }
  if (!hasil) {
    const g = auth.catatGagal(req.ip);
    if (g.sampai) return halamanMasuk(res, { ...isi, status: 429, sampai: g.sampai });
    return halamanMasuk(res, {
      ...isi,
      status: 401,
      pesan: { jenis: 'error', teks: `Nama atau kata sandi belum cocok. Cek lagi lalu coba (sisa ${g.sisa} percobaan).` },
    });
  }

  auth.bersihkanGagal(req.ip);
  const alat = auth.alatDari(req);
  let sesiBaru;
  try {
    sesiBaru = await auth.mulaiSesi(hasil.id, hasil.token, ingat, { ...kenali(req), alat });
  } catch (err) {
    console.error('[masuk] Gagal menyimpan sesi:', err.message);
    return gangguan();
  }
  const { nilai, opsi } = sesiBaru;
  res.cookie(auth.NAMA_KUKI, nilai, opsi);
  res.cookie(auth.NAMA_KUKI_ALAT, alat, auth.opsiKukiAlat);
  res.clearCookie(auth.NAMA_KUKI_PANTAU, auth.opsiKukiPantau);
  res.redirect(303, lanjut);
});

app.post('/keluar', asalSama, async (req, res) => {
  const { pengguna } = await auth.cekSesi(req);
  if (pengguna) await auth.akhiriSesi(pengguna);
  res.clearCookie(auth.NAMA_KUKI, auth.opsiHapusKuki);
  res.clearCookie(auth.NAMA_KUKI_PANTAU, auth.opsiKukiPantau);
  res.redirect(303, '/masuk');
});

/** Alamat halaman masuk, membawa tujuan setelah masuk lagi. */
function alamatMasuk(lanjut) {
  return lanjut && lanjut !== '/' ? `/masuk?${new URLSearchParams({ lanjut })}` : '/masuk';
}

// Dicek berkala oleh aplikasi (client/lib/sesi.js): halaman yang masih terbuka di perangkat yang
// digantikan langsung pindah ke halaman masuk, tanpa menunggu pengguna berpindah halaman.
// ?hal=<path> = halaman yang sedang dibuka, dicatat sebagai akses terakhir (lihat /info-login).
app.get('/sesi', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const { pengguna } = await auth.cekSesi(req);
  if (pengguna && typeof req.query.hal === 'string') await auth.catatAkses(pengguna, req.query.hal);
  res.json({ ok: Boolean(pengguna) });
});

// SEMENTARA: memeriksa DRIVE_API_KEY dari server. Hanya melaporkan jawaban Google, tanpa isi key; satu kali per proses.
let cekDrive;
app.get('/cek-drive', async (req, res) => {
  res.set('Cache-Control', 'no-store').json(await (cekDrive ??= periksaDrive()));
});
async function periksaDrive() {
  const mentah = process.env.DRIVE_API_KEY || '';
  const kunci = mentah.trim();
  const bentuk = !kunci ? 'kosong' : kunci.startsWith('GOCSPX-') ? 'client secret' : /^AIza[\w-]{35}$/.test(kunci) ? 'API key' : kunci.startsWith('AQ.') ? 'API key (AQ.)' : 'lain';
  if (!bentuk.startsWith('API key')) return { bentuk };
  const minta = async (id, akhir, header = {}) => {
    try {
      const r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?${akhir}&key=${encodeURIComponent(kunci)}`, { headers: header, signal: AbortSignal.timeout(15000) });
      const json = (r.headers.get('content-type') || '').includes('json');
      const isi = json ? await r.json() : (await r.body?.cancel(), null);
      return {
        status: r.status, host: new URL(r.url).host, tipe: r.headers.get('content-type'), rentang: r.headers.get('content-range'), corp: r.headers.get('cross-origin-resource-policy'),
        alasan: isi?.error ? [isi.error.errors?.[0]?.reason, isi.error.details?.map((d) => d.reason).filter(Boolean)[0]] : undefined,
        ukuran: isi?.size, unduh: isi?.capabilities?.canDownload,
      };
    } catch (err) {
      return { galat: err.name };
    }
  };
  const asal = { Referer: `${SITUS.url}/` };
  const video = ['1El5AJtoQ7ZSMnHaXoYwbeInnAycfCP25', '1ZwjfqgnD1W6bu7mssB9G7reQ3AT1HS6j', '1rMxSYC5Vung_pLDEAD2kru90Q5CQ9Pe3', '1DZtAyibbL-v7M2gudiBljYxOU8ghInPR', '1XxTSFqa95aDKZGCZPBObo6ArYx372Xos', '1zI6KZJD0Oo6nUFJ8wsKaGhocdCNgGOck', '1ioyhPRzGRyWwOSto3a1DNNw0zsiwAgkJ'];
  return {
    bentuk,
    tanpaReferer: await minta(video[0], 'fields=id'),
    refererLain: await minta(video[0], 'fields=id', { Referer: 'https://example.com/' }),
    video: await Promise.all(video.map(async (id) => ({ id: id.slice(0, 6), info: await minta(id, 'fields=size,capabilities/canDownload', asal), putar: await minta(id, 'alt=media', { ...asal, Range: 'bytes=0-1023' }) }))),
  };
}

// ---------- Gerbang: semua halaman di bawah ini hanya untuk pengguna yang sudah masuk ----------
app.use(async (req, res, next) => {
  const { pengguna } = await auth.cekSesi(req);
  if (pengguna) {
    res.locals.pengguna = pengguna;
    // Isi berbeda per pengguna & butuh sesi: jangan disimpan cache bersama, cek ulang ke server
    res.set('Cache-Control', 'private, no-cache');
    return next();
  }
  // Permintaan data dari aplikasi: jawab 401, aplikasi sendiri yang pindah ke halaman masuk
  if (req.path.startsWith('/data/')) return res.status(401).json({ ok: false });
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(401).send('Silakan masuk dulu.');
  res.redirect(302, alamatMasuk(req.originalUrl));
});

// ---------- Mode pantau (hanya akun pemantau, lihat server/auth.js) ----------
// Lewat form biasa seperti Keluar: server memasang/menghapus cookie lalu aplikasi dimuat ulang.
app.post('/pantau', asalSama, async (req, res) => {
  const form = await bacaForm(req);
  const target = (await auth.targetPantau(res.locals.pengguna)).find((t) => t.id === String(form.sebagai || ''));
  if (!target) return res.status(403).send('Mode pantau tidak tersedia untuk akun ini.');
  res.cookie(auth.NAMA_KUKI_PANTAU, target.id, auth.opsiKukiPantau);
  res.redirect(303, '/');
});
app.post('/pantau/selesai', asalSama, (req, res) => {
  res.clearCookie(auth.NAMA_KUKI_PANTAU, auth.opsiKukiPantau);
  res.redirect(303, '/');
});

// ---------- Riwayat masuk (/info-login) ----------
// Butuh masuk. Akun pemantau melihat semua akun; akun lain hanya riwayat dan aktivitasnya sendiri,
// tanpa catatan mode pantau (server/api.js → infoLogin). Halamannya bagian dari aplikasi React.
app.get('/info-login', (req, res) => api.kerangka(res, { latar: 'batik' }));
app.get('/data/info-login', api.infoLogin);

// ---------- Data untuk aplikasi React ----------
app.get('/data/awal', api.awal);
app.get('/data/subbab/:id/:bab/:sub', api.subbab);
app.get('/data/referensi/:id', api.referensi);
app.get('/data/cari', api.cari);
app.get('/data/latihan/:id/:no', api.latihan);
// Riwayat Mini Tryout: pengerjaan yang selesai dan riwayat lama dari perangkat (maks. 2 MB)
app.post('/data/riwayat', asalSama, async (req, res) => api.simpanRiwayat(req, res, await bacaJson(req, 2 * 1024 * 1024)));
// Tanda sudah dibaca: perubahan dari antrean perangkat (maks. 256 KB)
app.post('/data/dibaca', asalSama, async (req, res) => api.simpanDibaca(req, res, await bacaJson(req, 256 * 1024)));
app.use('/data', (req, res) => res.status(404).json({ pesan: 'Data tidak ditemukan.' }));

// ---------- Halaman (kerangka SPA; isinya dirender client/main.jsx) ----------
const kecil = (req, res, next) => {
  // /subtes/TWK → /subtes/twk
  if (req.params.id !== req.params.id.toLowerCase()) return res.redirect(301, req.originalUrl.replace(req.params.id, req.params.id.toLowerCase()));
  next();
};
const halaman = (req, res) => api.kerangka(res);

app.get('/', halaman);
// Mini Tryout: semua latihan berwaktu per subtes (menu di bar bawah)
app.get('/tryout', halaman);
app.get('/subtes/:id', kecil, halaman);
app.get('/subtes/:id/:bab', kecil, halaman);
app.get('/subtes/:id/:bab/:sub', kecil, halaman);
// Pembahasan latihan berwaktu (daftar & pengerjaannya sudah tercakup dua rute di atas)
app.get('/subtes/:id/latihan/:no/pembahasan', kecil, halaman);

// Gambar materi: ikut dilindungi sesi, di-cache di browser saja
app.get('/materi/gambar/*jalur', (req, res, next) => {
  res.sendFile(req.params.jalur.join('/'), {
    root: path.join(ROOT, 'materi', 'gambar'),
    dotfiles: 'deny',
    headers: { 'Cache-Control': 'private, max-age=86400' },
  }, (err) => err && next(err.status === 404 || err.code === 'ENOENT' ? undefined : err));
});

// File video di proyek (materi/video/), ikut dilindungi sesi. Browser meminta video sepotong-sepotong
// (Range); tiap jawaban dibatasi 4 MB karena jawaban fungsi Vercel ada batasnya (sekitar 4,5 MB), dan
// browser meminta potongan berikutnya sendiri.
const POTONGAN_VIDEO = 4 * 1024 * 1024;
app.get('/materi/video/*jalur', (req, res, next) => {
  const [, awal, akhir] = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '') || [];
  if (awal) req.headers.range = `bytes=${awal}-${Math.min(akhir ? Number(akhir) : Infinity, Number(awal) + POTONGAN_VIDEO - 1)}`;
  res.sendFile(req.params.jalur.join('/'), {
    root: path.join(ROOT, 'materi', 'video'),
    dotfiles: 'deny',
    headers: { 'Cache-Control': 'private, max-age=86400' },
  }, (err) => err && next(err.status === 404 || err.code === 'ENOENT' ? undefined : err));
});

// Dokumen PDF (shared/dokumen.js): ikut dilindungi sesi. "inline" agar browser menampilkannya di
// tab, bukan mengunduh. CSP halaman dilepas karena penampil PDF bawaan browser bisa terblokir olehnya
// (file sendiri, tanpa JavaScript).
app.get('/dokumen/:file', (req, res, next) => {
  const d = DOKUMEN.find((x) => x.file === req.params.file);
  if (!d) return next();
  res.removeHeader('Content-Security-Policy');
  res.sendFile(d.file, {
    root: path.join(ROOT, 'materi', 'dokumen'),
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${d.file}"`,
      'Cache-Control': 'private, no-cache',
    },
  }, (err) => err && next(err.status === 404 || err.code === 'ENOENT' ? undefined : err));
});

// Alamat lain: kerangka dengan status 404; aplikasi menampilkan "Halaman tidak ditemukan"
app.use((req, res) => {
  if (req.method === 'GET' && req.accepts('html')) return api.kerangka(res, { status: 404 });
  res.status(404).type('text').send('Tidak ditemukan.');
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.status === 413 || err.status === 400) return res.status(err.status).send(err.message);
  console.error(err);
  try {
    api.galat(err, req, res);
  } catch (e) {
    console.error(e);
    res.status(500).type('text').send('Terjadi kesalahan.');
  }
});

export default app;
