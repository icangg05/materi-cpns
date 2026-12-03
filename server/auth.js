// Masuk dengan nama + kata sandi, dicek di server.
//
// Kata sandi tidak disimpan. server/pengguna.json hanya berisi `salt` dan `kunci` per pengguna:
//   token = scrypt(sandi, salt)     (32 byte, lambat dihitung: tahan tebak-tebakan)
//   kunci = sha256(token)
// Saat masuk berhasil, token disimpan di cookie httpOnly (tidak bisa dibaca JavaScript halaman).
// Tiap permintaan dicek dengan sha256(token) === kunci. Tidak perlu rahasia server atau database,
// jadi tetap jalan di Vercel tanpa pengaturan tambahan. Mengganti kata sandi (npm run sandi)
// otomatis mengeluarkan semua perangkat yang masih masuk dengan sandi lama.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { ROOT, PROD, HTTPS } from './config.js';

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

export const FILE_PENGGUNA = path.join(ROOT, 'server', 'pengguna.json');

// ---------- Daftar pengguna ----------
let cache = null; // { mtime, data }
function daftar() {
  if (PROD && cache) return cache.data;
  const mtime = fs.statSync(FILE_PENGGUNA).mtimeMs;
  if (!cache || cache.mtime !== mtime) cache = { mtime, data: JSON.parse(fs.readFileSync(FILE_PENGGUNA, 'utf8')) };
  return cache.data;
}

export const normalNama = (nama) => String(nama || '').trim().toLowerCase();
const namaTampil = (id) => id.charAt(0).toUpperCase() + id.slice(1);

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
  const u = Object.hasOwn(daftar(), id) ? daftar()[id] : null;
  const token = await turunkan(String(sandi).slice(0, MAKS_SANDI), u?.salt ?? SALT_CADANGAN);
  if (!u || !samaHex(sidik(token), u.kunci)) return null;
  return { id, token: token.toString('base64url') };
}

// ---------- Cookie sesi ----------
/** Isi cookie: "<id>.<kedaluwarsa ms>.<1 = Ingat saya | 0>.<token>". */
export function kukiSesi(id, token, ingat) {
  const exp = Date.now() + (ingat ? DURASI_INGAT_MS : DURASI_SESI_MS);
  return {
    nilai: `${id}.${exp}.${ingat ? 1 : 0}.${token}`,
    opsi: {
      httpOnly: true,
      secure: HTTPS,
      sameSite: 'lax',
      path: '/',
      ...(ingat ? { maxAge: DURASI_INGAT_MS } : {}),
    },
  };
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

/** Pengguna yang sedang masuk, atau null. */
export function bacaSesi(req) {
  const nilai = bacaKuki(req.headers.cookie)[NAMA_KUKI];
  if (!nilai) return null;
  // Format lama (tanpa penanda ingat, sesi tanpa batas waktu) tidak diterima lagi: masuk ulang sekali
  const [id, expTeks, ingatTeks, token, ...sisa] = nilai.split('.');
  if (!id || !token || sisa.length || (ingatTeks !== '0' && ingatTeks !== '1')) return null;
  const u = Object.hasOwn(daftar(), id) ? daftar()[id] : null;
  if (!u) return null;
  if (!samaHex(sidik(Buffer.from(token, 'base64url')), u.kunci)) return null;
  const exp = Number(expTeks) || 0;
  if (!exp || Date.now() > exp) return null;
  return { id, nama: u.nama || namaTampil(id), ingat: ingatTeks === '1', sampai: exp };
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
