// Masuk dengan nama + kata sandi, dicek di server.
//
// Kata sandi tidak disimpan. Tabel `pengguna` (database Neon, server/db.js) hanya berisi `salt` dan
// `kunci` per pengguna, dikelola dengan npm run sandi:
//   token = scrypt(sandi, salt)     (32 byte, lambat dihitung: tahan tebak-tebakan)
//   kunci = sha256(token)
// Saat masuk berhasil, token disimpan di cookie httpOnly (tidak bisa dibaca JavaScript halaman).
// Tiap permintaan dicek dengan sha256(token) === kunci, jadi mengganti kata sandi (npm run sandi)
// otomatis mengeluarkan semua perangkat yang masih masuk dengan sandi lama.
//
// Satu akun hanya boleh masuk di satu perangkat (khusus icang dua, lihat DUA_PERANGKAT di
// server/sesi.js): cookie juga membawa id sesi acak (sid) yang harus sama dengan sesi aktif akun itu.
// Masuk di perangkat lain menimpa sesi aktif, jadi perangkat sebelumnya keluar.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { PROD, HTTPS } from './config.js';
import { sql } from './db.js';
import * as sesi from './sesi.js';

const scrypt = promisify(crypto.scrypt);
/** Parameter scrypt (±32 MB memori, ±50–100 ms per percobaan). */
export const PARAM_SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const PANJANG_TOKEN = 32;
const MAKS_SANDI = 256;

export const NAMA_KUKI = HTTPS ? '__Host-sesi' : 'sesi';
export const DURASI_INGAT_MS = 3 * 24 * 60 * 60 * 1000;
/** Batas sesi tanpa "Ingat saya". Cookie-nya cookie sesi (hilang saat browser ditutup), tetapi Chrome
 *  "Lanjutkan dari posisi terakhir" dan browser HP sering menyimpannya, jadi server ikut membatasi. */
export const DURASI_SESI_MS = 12 * 60 * 60 * 1000;
const MAKS_PERCOBAAN = 3;
export const DURASI_KUNCI_MS = 60 * 1000;

// ---------- Daftar pengguna ----------
// Tiap permintaan butuh `kunci` akun untuk memeriksa cookie, jadi daftarnya diingat sebentar per
// instance (CACHE_PENGGUNA_MS) daripada satu query per permintaan. Kata sandi yang diganti berlaku
// paling lama selama itu; npm run sandi juga mengosongkan sesi aktif akun itu, jadi perangkat lama
// sudah keluar lebih dulu (cache sid di server/sesi.js hanya 10 detik).
const CACHE_PENGGUNA_MS = PROD ? 60 * 1000 : 5 * 1000;
let cache = { sampai: 0, data: null, janji: null };

export const normalNama = (nama) => String(nama || '').trim().toLowerCase();
const namaTampil = (id) => id.charAt(0).toUpperCase() + id.slice(1);

/** Semua akun: Map id → {id, nama, salt, kunci, pemantau}, urut menurut kapan dibuat. */
async function daftar() {
  if (cache.data && Date.now() < cache.sampai) return cache.data;
  cache.janji ??= (async () => {
    try {
      const baris = await sql`select id, nama, salt, kunci, pemantau from pengguna order by dibuat, id`;
      const data = new Map(baris.map((u) => [u.id, { ...u, nama: u.nama || namaTampil(u.id) }]));
      cache = { sampai: Date.now() + CACHE_PENGGUNA_MS, data, janji: null };
      return data;
    } catch (err) {
      cache.janji = null;
      // Database sedang bermasalah: pakai daftar terakhir yang diketahui bila ada
      if (cache.data) {
        console.error('[auth] Gagal membaca pengguna, memakai cache lama:', err.message);
        return cache.data;
      }
      throw err;
    }
  })();
  return cache.janji;
}

// ---------- Kriptografi ----------
export async function turunkan(sandi, salt) {
  return scrypt(String(sandi).normalize('NFKC'), Buffer.from(salt, 'base64url'), PANJANG_TOKEN, PARAM_SCRYPT);
}

export const sidik = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

function samaHex(a, b) {
  const A = Buffer.from(String(a), 'hex');
  const B = Buffer.from(String(b), 'hex');
  return A.length === B.length && A.length > 0 && crypto.timingSafeEqual(A, B);
}

// Salt cadangan untuk nama yang tidak terdaftar: scrypt tetap dihitung, jadi lama respons sama
// dan tidak membocorkan nama mana yang terdaftar.
const SALT_CADANGAN = crypto.randomBytes(16).toString('base64url');

/** @returns {Promise<null | {id: string, token: string}>} */
export async function periksaSandi(nama, sandi) {
  const id = normalNama(nama);
  const u = (await daftar()).get(id) || null;
  const token = await turunkan(String(sandi).slice(0, MAKS_SANDI), u?.salt ?? SALT_CADANGAN);
  if (!u || !samaHex(sidik(token), u.kunci)) return null;
  return { id, token: token.toString('base64url') };
}

// ---------- Cookie sesi ----------
/** Mulai sesi baru di perangkat ini (perangkat lain akun ini keluar, lihat server/sesi.js) dan catat di
 *  riwayat masuk. `perangkat` = hasil kenali() dari server/perangkat.js + `alat` (alatDari). Isi cookie:
 *  "<id>.<kedaluwarsa ms>.<1 = Ingat saya | 0>.<sid>.<token>". */
export async function mulaiSesi(id, token, ingat, perangkat = {}) {
  const durasi = ingat ? DURASI_INGAT_MS : DURASI_SESI_MS;
  const exp = Date.now() + durasi;
  const sid = sesi.sidBaru();
  await sesi.aktifkan(id, sid, durasi, { ingat, ...perangkat });
  return {
    nilai: `${id}.${exp}.${ingat ? 1 : 0}.${sid}.${token}`,
    opsi: {
      httpOnly: true,
      secure: HTTPS,
      sameSite: 'lax',
      path: '/',
      ...(ingat ? { maxAge: durasi } : {}),
    },
  };
}

// Id acak browser ini, dibuat saat pertama masuk dan tetap ada setelah keluar. Bukan bukti masuk: hanya
// untuk mengenali masuk ulang di browser yang sama, supaya tidak dihitung sebagai perangkat baru.
export const NAMA_KUKI_ALAT = HTTPS ? '__Host-alat' : 'alat';
export const opsiKukiAlat = { httpOnly: true, secure: HTTPS, sameSite: 'lax', path: '/', maxAge: 365 * 24 * 60 * 60 * 1000 };

/** Id browser yang mengirim permintaan ini (baru bila belum punya). */
export function alatDari(req) {
  const alat = bacaKuki(req.headers.cookie)[NAMA_KUKI_ALAT] || '';
  return /^[\w-]{22}$/.test(alat) ? alat : sesi.sidBaru();
}

export const opsiHapusKuki = { httpOnly: true, secure: HTTPS, sameSite: 'lax', path: '/' };

function bacaKuki(header = '') {
  const hasil = {};
  for (const bagian of header.split(';')) {
    const i = bagian.indexOf('=');
    if (i < 0) continue;
    const k = bagian.slice(0, i).trim();
    if (k in hasil) continue;
    const v = bagian.slice(i + 1).trim();
    try {
      hasil[k] = decodeURIComponent(v);
    } catch {
      hasil[k] = v;
    }
  }
  return hasil;
}

/** Isi cookie yang token & kedaluwarsanya valid (sesi aktif belum dicek), atau null. */
async function uraiKuki(req) {
  const nilai = bacaKuki(req.headers.cookie)[NAMA_KUKI];
  if (!nilai) return null;
  // Format lama (tanpa sid) tidak diterima lagi: masuk ulang sekali
  const [id, expTeks, ingatTeks, sid, token, ...sisa] = nilai.split('.');
  if (!id || !token || sisa.length || (ingatTeks !== '0' && ingatTeks !== '1') || !/^[\w-]{22}$/.test(sid || '')) return null;
  const exp = Number(expTeks) || 0;
  if (!exp || Date.now() > exp) return null;
  const u = (await daftar()).get(id);
  if (!u) return null;
  if (!samaHex(sidik(Buffer.from(token, 'base64url')), u.kunci)) return null;
  return { id, nama: u.nama, ingat: ingatTeks === '1', sampai: exp, sid, pemantau: u.pemantau };
}

// ---------- Mode pantau ----------
// Akun pemantau bisa melihat situs sebagai akun lain, tanpa kata sandi akun itu dan tanpa menyentuh
// sesi aktifnya (akun itu tidak keluar). Pilihan akun disimpan di cookie terpisah di perangkat
// pemantau dan hanya dihormati bila sesi utama perangkat itu sah milik akun pemantau. Mode ini hanya
// untuk melihat (aplikasi mematikan pengerjaan soal) dan ditandai avatar mata merah di header. Di
// /info-login hanya pemantau yang melihat jejaknya (aktivitas "Login sebagai …" dan catatan di panel
// akun yang dipantau); akun yang dipantau tidak diberi tahu bahwa ia sedang atau pernah dilihat.
// Akun pemantau = kolom pengguna.pemantau (npm run sandi -- <nama> --pemantau).
export const NAMA_KUKI_PANTAU = HTTPS ? '__Host-pantau' : 'pantau';
/** Cookie sesi browser: mode pantau berakhir sendiri saat browser ditutup. */
export const opsiKukiPantau = { httpOnly: true, secure: HTTPS, sameSite: 'lax', path: '/' };

/** Akun yang bisa dipantau pengguna ini: [{id, nama}], kosong bila bukan pemantau. */
export async function targetPantau(p) {
  if (!p?.pemantau) return [];
  return [...(await daftar()).values()].filter((u) => u.id !== p.id).map((u) => ({ id: u.id, nama: u.nama }));
}

/**
 * Pengguna yang sedang masuk di perangkat ini (null bila cookie tidak sah, sesinya habis, atau akun
 * ini sudah masuk di perangkat lain). `pantau` = akun yang sedang dilihat lewat mode pantau ({id, nama}),
 * hanya untuk akun pemantau.
 * @returns {Promise<{pengguna: null | {id, nama, ingat, sampai, sid, pantau?: {id, nama}}}>}
 */
export async function cekSesi(req) {
  const p = await uraiKuki(req);
  if (!p || (await sesi.periksa(p.id, p.sid)) !== 'ok') return { pengguna: null };
  const pilihan = bacaKuki(req.headers.cookie)[NAMA_KUKI_PANTAU];
  const pantau = pilihan ? (await targetPantau(p)).find((t) => t.id === pilihan) : null;
  return { pengguna: pantau ? { ...p, pantau } : p };
}

/**
 * Catat halaman yang sedang dibuka pengguna yang sudah masuk (untuk /info-login). `hal` dari aplikasi:
 * hanya path (tanpa ?/#), maks. 200 karakter; selain itu diabaikan.
 */
export async function catatAkses(p, hal) {
  const jalur = String(hal || '').split(/[?#]/)[0].slice(0, 200);
  if (!/^\/[\w\-./%]*$/.test(jalur)) return;
  // Halaman riwayat masuk bukan aktivitas belajar: jangan dihitung sebagai membuka aplikasi
  if (jalur === '/info-login') return;
  await sesi.catatAkses(p.id, p.sid, jalur, p.pantau?.id || '');
}

/** Keluar: sesi perangkat ini dihapus bila memang masih berlaku. */
export const akhiriSesi = (p) => sesi.akhiri(p.id, p.sid);

/**
 * Riwayat masuk untuk /info-login, urut menurut kapan akun dibuat: semua akun bagi akun pemantau,
 * selain itu hanya akun `p` sendiri.
 */
export async function riwayatUntuk(p) {
  const akun = [...(await daftar()).values()].filter((u) => p.pemantau || u.id === p.id);
  try {
    const riwayat = await sesi.riwayatMasukSemua(akun.map((u) => u.id));
    return akun.map((u) => ({ id: u.id, nama: u.nama, ...riwayat.get(u.id) }));
  } catch (err) {
    console.error('[sesi] Gagal membaca riwayat masuk:', err.message);
    return akun.map((u) => ({ id: u.id, nama: u.nama, aktif: false, masuk: [], akses: null, dipantau: null, galat: true }));
  }
}

// ---------- Batas percobaan (per alamat IP) ----------
// Salah 3 kali → dikunci 60 detik. Disimpan di memori instance server: cukup untuk menahan
// tebak-tebakan beruntun, dan scrypt membuat tiap percobaan mahal.
const gagal = new Map(); // ip → { n, sampai, t }

export function statusKunci(ip) {
  const g = gagal.get(ip);
  if (!g) return { n: 0, sampai: 0 };
  if ((g.sampai && Date.now() >= g.sampai) || Date.now() - g.t > 15 * 60 * 1000) {
    gagal.delete(ip);
    return { n: 0, sampai: 0 };
  }
  return g;
}

export function catatGagal(ip) {
  const g = { ...statusKunci(ip), t: Date.now() };
  g.n += 1;
  if (g.n >= MAKS_PERCOBAAN) Object.assign(g, { n: 0, sampai: Date.now() + DURASI_KUNCI_MS });
  gagal.set(ip, g);
  if (gagal.size > 5000) gagal.delete(gagal.keys().next().value);
  return { ...g, sisa: MAKS_PERCOBAAN - g.n };
}

export const bersihkanGagal = (ip) => gagal.delete(ip);
