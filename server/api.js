// Data JSON untuk aplikasi React (client/) dan kerangka HTML yang memuatnya.
// Halaman materi dirender di browser; server hanya menyiapkan data dan menjaga sesi.
import * as data from './data.js';
import * as auth from './auth.js';
import * as riwayat from './riwayat.js';
import * as dibaca from './dibaca.js';
import { tersedia as riwayatTersedia } from './sesi.js';
import { render } from './views.js';
import { SITUS, KUNCI_DRIVE } from './config.js';
import { ringkasMateri, kumpulkanReferensi } from '../shared/materi.js';
import { ringkasLatihan } from '../shared/latihan.js';
import { indeksCari } from './cari.js';

const DESKRIPSI = 'Rangkuman materi, latihan soal dengan pembahasan, dan jadwal SKD CPNS 2026 untuk TWK, TIU, dan TKP sesuai kisi-kisi.';

/** Kelas <body> kerangka: sama dengan yang dipasang React, supaya warna latar tidak berkedip saat dimuat. */
const BODY = {
  terang: 'bg-latar font-sans text-base text-slate-800 antialiased',
  batik: 'bg-batik font-sans text-base text-white antialiased selection:bg-emas-300/35 selection:text-white',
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
 * Daftar latihan berwaktu satu subtes (tanpa soal). File latihan yang rusak dilewati (dicatat di
 * log), supaya satu file tidak menjatuhkan aplikasi.
 */
function daftarLatihan(id) {
  const hasil = [];
  for (const no of data.nomorLatihan(id)) {
    try {
      hasil.push(ringkasLatihan(data.latihan(id, no)));
    } catch (e) {
      console.error(e);
    }
  }
  return hasil;
}

/**
 * GET /data/awal: semua yang dibutuhkan sebelum halaman pertama tampil: pengguna, kisi-kisi,
 * kerangka materi tiap subtes (tanpa isi), daftar latihan berwaktu, jadwal, serta riwayat Mini Tryout
 * dan tanda sudah dibaca akun yang tampil (mode pantau: akun yang dipantau). Satu file materi yang rusak tidak menjatuhkan
 * aplikasi: subtes itu ditandai `gagal` dan tampil tanpa daftar isi.
 */
export async function awal(req, res) {
  const kisi = data.kisiKisi();
  const materi = {};
  const latihan = {};
  for (const s of kisi.subtes) {
    try {
      materi[s.id] = ringkas(data.materiSubtes(s.id));
    } catch (e) {
      console.error(e);
      materi[s.id] = { bab: [], gagal: true };
    }
    latihan[s.id] = daftarLatihan(s.id);
  }
  // Jadwal rusak/kosong: kartu hitung mundur cukup tidak tampil
  let jadwal = null;
  try {
    jadwal = data.jadwal();
  } catch (e) {
    console.error(e);
  }
  const p = res.locals.pengguna;
  const idTampil = p.pantau ? p.pantau.id : p.id;
  // Database bermasalah: aplikasi tetap terbuka, riwayat Mini Tryout dan tanda dibaca saja yang kosong sementara
  const [bisaPantau, riwayatAkun, dibacaAkun] = await Promise.all([
    auth.targetPantau(p),
    riwayat.bacaRiwayat(idTampil).catch((err) => {
      console.error('[awal] Gagal membaca riwayat Mini Tryout:', err.message);
      return null;
    }),
    dibaca.bacaDibaca(idTampil).catch((err) => {
      console.error('[awal] Gagal membaca tanda sudah dibaca:', err.message);
      return null;
    }),
  ]);
  res.json({
    // Mode pantau: aplikasi tampil sebagai akun yang dipantau (`nama`), hanya untuk melihat.
    // `pantau.oleh` = akun pemantau; `bisaPantau` = akun yang bisa dipilih di menu (hanya pemantau).
    pengguna: {
      nama: p.pantau ? p.pantau.nama : p.nama,
      ingat: p.ingat,
      pantau: p.pantau ? { oleh: p.nama } : null,
      bisaPantau: bisaPantau.map((t) => ({ ...t, aktif: t.id === p.pantau?.id })),
    },
    kisi: {
      judul: kisi.judul,
      catatan: kisi.catatan,
      // Alokasi waktu SKD (total & cek ulang); waktu tiap subtes ikut di `subtes[].waktu`
      waktu: kisi.waktu || null,
      // Asal nilai ambang batas (`subtes[].ambang`), mis. "SKD 2024"
      acuanAmbang: kisi.acuanAmbang || '',
      // Path file materi tidak perlu diketahui browser
      subtes: kisi.subtes.map(({ materi: _file, ...s }) => s),
    },
    materi,
    latihan,
    jadwal,
    // Pemutar video (client/komponen/Pemutar.jsx): API key untuk video Drive, atau '' bila belum diisi
    kunciDrive: KUNCI_DRIVE,
    riwayat: riwayatAkun,
    // { [subtes]: { "<bab>/<subbab>": ms } }, atau null bila database bermasalah
    dibaca: dibacaAkun,
  });
}

/**
 * POST /data/riwayat ({entri: [{subtes, no, id, selesai, …}]}): simpan pengerjaan Mini Tryout yang
 * selesai, termasuk riwayat lama dari perangkat. Entri tidak sah dilewati. Menjawab seluruh riwayat
 * akun ini setelah disimpan. Ditolak saat mode pantau (hanya untuk melihat).
 */
export async function simpanRiwayat(req, res, isi) {
  const p = res.locals.pengguna;
  if (p.pantau) return res.status(403).json({ pesan: 'Mode pantau hanya untuk melihat.' });
  const masuk = Array.isArray(isi?.entri) ? isi.entri : null;
  if (!masuk || masuk.length > riwayat.MAKS_KIRIM) return res.status(400).json({ pesan: 'Isi riwayat tidak sah.' });
  const entri = masuk.map(riwayat.rapikan).filter(Boolean);
  await riwayat.simpanRiwayat(p.id, entri);
  res.json({ ok: true, disimpan: entri.length, riwayat: await riwayat.bacaRiwayat(p.id) });
}

/**
 * POST /data/dibaca ({ubah: [{subtes, bab, sub, dibaca}]}): tandai subbab sudah dibaca (`dibaca: true`)
 * atau batalkan (`false`). Perubahan untuk subbab yang tidak ada dilewati. Menjawab semua tanda akun
 * ini setelah disimpan (termasuk dari perangkat lain). Ditolak saat mode pantau (hanya untuk melihat).
 */
export async function simpanDibaca(req, res, isi) {
  const p = res.locals.pengguna;
  if (p.pantau) return res.status(403).json({ pesan: 'Mode pantau hanya untuk melihat.' });
  const masuk = Array.isArray(isi?.ubah) ? isi.ubah : null;
  if (!masuk || masuk.length > dibaca.MAKS_KIRIM) return res.status(400).json({ pesan: 'Isi tanda dibaca tidak sah.' });
  await dibaca.simpanDibaca(p.id, dibaca.rapikanUbah(masuk));
  res.json({ ok: true, dibaca: await dibaca.bacaDibaca(p.id) });
}

/** GET /data/subbab/:id/:bab/:sub: isi lengkap satu subbab (konten, soal, referensi). */
export function subbab(req, res) {
  const m = data.materiSubtes(req.params.id);
  if (!m) return res.status(404).json({ pesan: 'Subtes tidak ditemukan.' });
  const s = (m.bab || []).find((b) => b.id === req.params.bab)?.subbab?.find((x) => x.id === req.params.sub);
  if (!s) return res.status(404).json({ pesan: 'Subbab tidak ditemukan.' });
  res.json(s.referensi?.length ? { ...s, referensi: data.lengkapiReferensi(s.referensi) } : s);
}

/** GET /data/cari: indeks pencarian rangkuman semua subbab (server/cari.js); dicari di browser. */
export function cari(req, res) {
  res.json(indeksCari());
}

/** GET /data/referensi/:id: semua tautan referensi satu subtes (tanpa duplikat), untuk halaman Referensi. */
export function referensi(req, res) {
  const m = data.materiSubtes(req.params.id);
  if (!m) return res.status(404).json({ pesan: 'Subtes tidak ditemukan.' });
  res.json({ referensi: data.lengkapiReferensi(kumpulkanReferensi(m)) });
}

/**
 * GET /data/latihan/:id/:no: satu latihan berwaktu lengkap (soal, kunci, pembahasan). Penilaian
 * dilakukan di browser, jadi pengerjaan tidak bergantung pada jaringan setelah soal dimuat.
 */
export function latihan(req, res) {
  if (!data.kisiKisi().subtes.some((s) => s.id === req.params.id)) return res.status(404).json({ pesan: 'Subtes tidak ditemukan.' });
  const l = data.latihan(req.params.id, req.params.no);
  if (!l) return res.status(404).json({ pesan: 'Latihan tidak ditemukan.' });
  res.json({ ...ringkasLatihan(l), sumber: l.sumber || '', subtes: l.subtes, soal: l.soal || [] });
}

/** Nama halaman yang mudah dibaca dari path aplikasi, mis. "TWK › Pancasila › Sila ke-1". */
function namaHalaman(hal) {
  if (hal === '/') return 'Beranda';
  if (hal === '/info-login') return 'Riwayat masuk';
  if (/^\/tryout\/?$/.test(String(hal))) return 'Mini Tryout';
  // Mini Tryout per subtes: /subtes/<id>/latihan[/<no>[/pembahasan]]
  const lat = String(hal).match(/^\/subtes\/([^/]+)\/latihan(?:\/(\d+)(?:\/(pembahasan))?)?\/?$/);
  if (lat) {
    const st = data.kisiKisi().subtes.find((x) => x.id === lat[1].toLowerCase());
    if (!st) return 'Halaman lain';
    if (!lat[2]) return `Mini Tryout ${st.kode}`;
    return [st.kode, `Latihan ${Number(lat[2])}`, lat[3] ? 'Pembahasan' : ''].filter(Boolean).join(' › ');
  }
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

/** Akses untuk /info-login: nama halaman (bukan path mentah), dan nama akun yang dipantau bila ada. */
const aksesTampil = (a, nama) => (a?.t ? { t: a.t, hal: namaHalaman(a.hal), ...(a.sebagai ? { sebagai: nama(a.sebagai) } : {}) } : null);

/**
 * GET /data/info-login: riwayat masuk. Akun pemantau mendapat semua akun beserta jejak mode pantau
 * (siapa melihat akun mana, kapan, halaman apa). Akun lain hanya mendapat akunnya sendiri, tanpa
 * catatan dipantau, jadi tidak tahu bahwa akunnya sedang atau pernah dilihat lewat mode pantau (kolom
 * `dipantau` tidak dikirim sama sekali). `semua` = tampilan semua akun (pemantau).
 * Yang dikirim hanya yang ditampilkan: nama akun, waktu, nama perangkat, dan kota perkiraan. Nama
 * login, id sesi, dan alamat IP tidak pernah dikirim. Akses dikirim sebagai nama halaman (bukan path).
 */
export async function infoLogin(req, res) {
  res.set('Cache-Control', 'no-store');
  const p = res.locals.pengguna;
  const pemantau = Boolean(p.pemantau);
  const semua = await auth.riwayatUntuk(p);
  const nama = (id) => semua.find((a) => a.id === id)?.nama || 'akun lain';
  const akun = semua.map((a) => ({
    nama: a.nama,
    aktif: Boolean(a.aktif),
    galat: Boolean(a.galat),
    akses: aksesTampil(a.akses, nama),
    ...(pemantau ? { dipantau: a.dipantau?.t ? { oleh: nama(a.dipantau.oleh), t: a.dipantau.t, hal: namaHalaman(a.dipantau.hal) } : null } : {}),
    masuk: (a.masuk || []).map((m) => ({
      t: m.t,
      status: m.status,
      perangkat: m.perangkat || '',
      seluler: Boolean(m.seluler),
      lokasi: m.lokasi || '',
      ingat: Boolean(m.ingat),
      sampai: m.sampai,
      selesai: m.selesai,
      akses: aksesTampil(m.akses, nama),
    })),
  }));
  res.json({ semua: pemantau, akun, tersedia: riwayatTersedia });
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
