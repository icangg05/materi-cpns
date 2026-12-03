// Aplikasi Express. Dipakai server lokal (server/index.js) dan Vercel (api/index.js).
import path from 'node:path';
import express from 'express';
import helmet from 'helmet';
import { ROOT, HTTPS, SITUS } from './config.js';
import * as auth from './auth.js';
import * as halaman from './halaman.js';
import { render } from './views.js';
import { url } from './helpers.js';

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
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https://i.ytimg.com'],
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
  // Hash (#bab/subbab) ikut terbawa browser; public/assets/js/app.js memindahkannya ke alamat baru
  const id = String(req.query.id || '').toLowerCase();
  res.redirect(301, /^[a-z0-9-]+$/.test(id) ? url.subtes(id) : '/');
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

/** Isi form (application/x-www-form-urlencoded). Vercel kadang sudah mengurainya ke req.body. */
async function bacaForm(req) {
  const b = req.body;
  if (b && typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  if (typeof b === 'string' || Buffer.isBuffer(b)) return Object.fromEntries(new URLSearchParams(String(b)));
  const potongan = [];
  let ukuran = 0;
  for await (const p of req) {
    ukuran += p.length;
    if (ukuran > 8192) throw Object.assign(new Error('Isi form terlalu besar.'), { status: 413 });
    potongan.push(p);
  }
  return Object.fromEntries(new URLSearchParams(Buffer.concat(potongan).toString('utf8')));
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

app.get('/masuk', (req, res) => {
  const lanjut = amanLanjut(req.query.lanjut);
  if (auth.bacaSesi(req)) return res.redirect(303, lanjut);
  res.set('Cache-Control', 'no-store');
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

  const hasil = await auth.periksaSandi(nama, sandi);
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
  const { nilai, opsi } = auth.kukiSesi(hasil.id, hasil.token, ingat);
  res.cookie(auth.NAMA_KUKI, nilai, opsi);
  res.redirect(303, lanjut);
});

app.post('/keluar', asalSama, (req, res) => {
  res.clearCookie(auth.NAMA_KUKI, auth.opsiHapusKuki);
  res.redirect(303, '/masuk');
});

// ---------- Gerbang: semua halaman di bawah ini hanya untuk pengguna yang sudah masuk ----------
app.use((req, res, next) => {
  const pengguna = auth.bacaSesi(req);
  if (pengguna) {
    res.locals.pengguna = pengguna;
    // Isi berbeda per pengguna & butuh sesi: jangan disimpan cache bersama, cek ulang ke server
    res.set('Cache-Control', 'private, no-cache');
    return next();
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(401).send('Silakan masuk dulu.');
  const tujuan = req.originalUrl === '/' ? '' : `?lanjut=${encodeURIComponent(req.originalUrl)}`;
  res.redirect(302, `/masuk${tujuan}`);
});

// ---------- Halaman ----------
const kecil = (req, res, next) => {
  // /subtes/TWK → /subtes/twk
  if (req.params.id !== req.params.id.toLowerCase()) return res.redirect(301, req.originalUrl.replace(req.params.id, req.params.id.toLowerCase()));
  next();
};

app.get('/', halaman.beranda);
app.get('/subtes/:id', kecil, (req, res) => halaman.ringkasan(req, res));
app.get('/subtes/:id/:bab', kecil, halaman.bab);
app.get('/subtes/:id/:bab/:sub', kecil, halaman.subbab);

// Gambar materi: ikut dilindungi sesi, di-cache di browser saja
app.get('/materi/gambar/*jalur', (req, res, next) => {
  res.sendFile(req.params.jalur.join('/'), {
    root: path.join(ROOT, 'materi', 'gambar'),
    dotfiles: 'deny',
    headers: { 'Cache-Control': 'private, max-age=86400' },
  }, (err) => err && next(err.status === 404 || err.code === 'ENOENT' ? undefined : err));
});

app.use(halaman.tidakDitemukan);

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.status === 413 || err.status === 400) return res.status(err.status).send(err.message);
  console.error(err);
  try {
    halaman.galat(err, req, res);
  } catch (e) {
    console.error(e);
    res.status(500).type('text').send('Terjadi kesalahan.');
  }
});

export default app;
