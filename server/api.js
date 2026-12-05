// Data JSON untuk aplikasi React (client/) dan kerangka HTML yang memuatnya.
// Halaman materi dirender di browser; server hanya menyiapkan data dan menjaga sesi.
import * as data from './data.js';
import * as auth from './auth.js';
import { tersedia as riwayatTersedia } from './sesi.js';
import { render } from './views.js';
import { SITUS } from './config.js';
import { ringkasMateri, kumpulkanReferensi } from '../shared/materi.js';

const DESKRIPSI = 'Rangkuman materi, latihan soal dengan pembahasan, dan jadwal SKD CPNS 2026 untuk TWK, TIU, dan TKP sesuai kisi-kisi.';

/** Kelas <body> kerangka: sama dengan yang dipasang React, supaya warna latar tidak berkedip saat dimuat. */
const BODY = {
  terang: 'bg-slate-50 font-sans text-[15.3px] text-slate-800 antialiased',
  batik: 'bg-batik font-sans text-[15.3px] text-white antialiased selection:bg-emas-300/35 selection:text-white',
};

/** Kirim kerangka SPA (views/spa.eta). Isi halamannya dirender client/main.jsx sesuai alamat. */
export function kerangka(res, { status = 200, latar = 'terang' } = {}) {
  render(res, 'spa', { judul: SITUS.nama, deskripsi: DESKRIPSI, kelasBody: BODY[latar] }, status);
}

// Ringkasan materi dihitung sekali per versi data (objek materi berganti saat file JSON berubah)
const ringkasan = new WeakMap();
function ringkas(materi) {
  let r = ringkasan.get(materi);
  if (!r) ringkasan.set(materi, (r = ringkasMateri(materi)));
  return r;
}

/**
 * GET /data/awal: semua yang dibutuhkan sebelum halaman pertama tampil: pengguna, kisi-kisi,
 * kerangka materi tiap subtes (tanpa isi), dan jadwal. Satu file materi yang rusak tidak
 * menjatuhkan aplikasi: subtes itu ditandai `gagal` dan tampil tanpa daftar isi.
 */
export function awal(req, res) {
  const kisi = data.kisiKisi();
  const materi = {};
  for (const s of kisi.subtes) {
    try {
      materi[s.id] = ringkas(data.materiSubtes(s.id));
    } catch (e) {
      console.error(e);
      materi[s.id] = { bab: [], gagal: true };
    }
  }
  // Jadwal rusak/kosong: kartu hitung mundur cukup tidak tampil
  let jadwal = null;
  try {
    jadwal = data.jadwal();
  } catch (e) {
    console.error(e);
  }
  const { nama, ingat } = res.locals.pengguna;
  res.json({
    pengguna: { nama, ingat },
    kisi: {
      judul: kisi.judul,
      catatan: kisi.catatan,
      // Path file materi tidak perlu diketahui browser
      subtes: kisi.subtes.map(({ materi: _file, ...s }) => s),
    },
    materi,
    jadwal,
  });
}

/** GET /data/subbab/:id/:bab/:sub: isi lengkap satu subbab (konten, soal, referensi). */
export function subbab(req, res) {
  const m = data.materiSubtes(req.params.id);
  if (!m) return res.status(404).json({ pesan: 'Subtes tidak ditemukan.' });
  const s = (m.bab || []).find((b) => b.id === req.params.bab)?.subbab?.find((x) => x.id === req.params.sub);
  if (!s) return res.status(404).json({ pesan: 'Subbab tidak ditemukan.' });
  res.json(s);
}

/** GET /data/referensi/:id: semua tautan referensi satu subtes (tanpa duplikat), untuk halaman Referensi. */
export function referensi(req, res) {
  const m = data.materiSubtes(req.params.id);
  if (!m) return res.status(404).json({ pesan: 'Subtes tidak ditemukan.' });
  res.json({ referensi: kumpulkanReferensi(m) });
}

/** Nama halaman yang mudah dibaca dari path aplikasi, mis. "TWK › Pancasila › Sila ke-1". */
function namaHalaman(hal) {
  if (hal === '/') return 'Beranda';
  if (hal === '/info-login') return 'Riwayat masuk';
  const [, id, bab, sub] = String(hal).match(/^\/subtes\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?\/?$/) || [];
  const st = id && data.kisiKisi().subtes.find((x) => x.id === id.toLowerCase());
  if (!st) return 'Halaman lain';
  if (!bab) return `Ringkasan ${st.kode}`;
  if (bab === 'referensi' && !sub) return `Referensi ${st.kode}`;
  let m = null;
  try {
    m = data.materiSubtes(st.id);
  } catch {
    // file materi rusak: cukup kode subtes
  }
  const b = m?.bab?.find((x) => x.id === bab);
  // Bab tak dikenal: aplikasi menampilkan ringkasan subtes dengan pemberitahuan.
  if (m && !b) return `Ringkasan ${st.kode}`;
  const s = b && sub ? b.subbab?.find((x) => x.id === sub) : null;
  return [st.kode, b?.judul, s?.judul].filter(Boolean).join(' › ');
}

const aksesTampil = (a) => (a?.t ? { t: a.t, hal: namaHalaman(a.hal) } : null);

/**
 * GET /data/info-login: riwayat masuk semua akun. Bisa dibuka tanpa masuk, jadi yang dikirim hanya
 * yang ditampilkan: nama akun, waktu, nama perangkat, dan kota perkiraan. Nama login, id sesi,
 * dan alamat IP tidak pernah dikirim. Akses terakhir dikirim sebagai nama halaman (bukan path mentah).
 */
export async function infoLogin(req, res) {
  res.set('Cache-Control', 'no-store');
  const { pengguna } = await auth.cekSesi(req);
  const akun = (await auth.riwayatSemua()).map((a) => ({
    nama: a.nama,
    aktif: Boolean(a.aktif),
    galat: Boolean(a.galat),
    akses: aksesTampil(a.akses),
    masuk: (a.masuk || []).map((p) => ({
      t: p.t,
      status: p.status,
      perangkat: p.perangkat || '',
      seluler: Boolean(p.seluler),
      lokasi: p.lokasi || '',
      ingat: Boolean(p.ingat),
      sampai: p.sampai,
      selesai: p.selesai,
      akses: aksesTampil(p.akses),
    })),
  }));
  res.json({ masuk: Boolean(pengguna), akun, tersedia: riwayatTersedia });
}

// ---------- Galat ----------
const SARAN = {
  json: 'Isi file materinya rusak sehingga tidak bisa ditampilkan. File materinya perlu diperbaiki dulu.',
  file: 'File materinya tidak ditemukan di server. File materinya perlu diperiksa.',
};

/** Galat 500. Permintaan data mendapat JSON (ditampilkan React), selain itu halaman galat. */
export function galat(err, req, res) {
  const pesan = SARAN[err?.jenis] || 'Terjadi kesalahan saat menampilkan halaman. Coba muat ulang sebentar lagi.';
  const detail = res.locals.pengguna ? String(err?.message || err) : '';
  if (req.path.startsWith('/data/')) return res.status(500).json({ pesan, detail });
  render(res, 'galat', {
    judul: `Terjadi kesalahan | ${SITUS.nama}`,
    kode: 500,
    judulGalat: 'Materi gagal dimuat',
    pesan,
    detail,
  }, 500);
}
