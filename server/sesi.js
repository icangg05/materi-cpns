// Sesi aktif per akun: satu akun hanya masuk di satu perangkat.
//
// Saat masuk, server membuat id sesi acak (sid) dan menyimpannya sebagai sesi aktif akun itu, sehingga
// sid perangkat sebelumnya tertimpa. Tiap permintaan, sid di cookie harus sama dengan yang tersimpan;
// perangkat lama jadi "digantikan" dan diarahkan ke halaman masuk.
//
// Di Vercel tiap instance punya memori sendiri, jadi sesi aktif disimpan di Upstash Redis (REST API,
// lewat fetch biasa). Disambungkan dari dashboard Vercel: Storage → Upstash Redis → Connect ke proyek,
// lalu redeploy. Di lokal tanpa Redis, sesi aktif disimpan di .cache/sesi-lokal.json (tetap ada
// walau server restart karena node --watch).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.js';

const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN_REDIS = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

/** Redis tersambung: sesi aktif dipakai bersama semua instance. */
export const bersama = Boolean(URL_REDIS && TOKEN_REDIS);
// Di Vercel tanpa Redis tidak ada tempat simpan bersama (memori & file per instance; perangkat baru bisa
// ikut tertendang oleh instance yang masih ingat sid lama), jadi aturan satu sesi dimatikan dulu.
const ditegakkan = bersama || !process.env.VERCEL;
if (!ditegakkan) console.warn('[sesi] Redis belum disambungkan: aturan 1 akun 1 login belum berlaku.');

const kunci = (id) => `cpns:sesi:${id}`;
export const sidBaru = () => crypto.randomBytes(16).toString('base64url');

// ---------- Penyimpanan ----------
async function redis(...perintah) {
  const res = await fetch(URL_REDIS, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN_REDIS}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(perintah),
    signal: AbortSignal.timeout(2000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Redis ${perintah[0]}: ${data.error || `HTTP ${res.status}`}`);
  return data.result;
}

// File lokal dibaca ulang tiap kali (kecil), supaya beberapa server lokal sekaligus tetap sepakat
const FILE_LOKAL = path.join(ROOT, '.cache', 'sesi-lokal.json');
function bacaLokal() {
  try {
    return JSON.parse(fs.readFileSync(FILE_LOKAL, 'utf8'));
  } catch {
    return {};
  }
}
function ubahLokal(ubah) {
  const data = bacaLokal();
  ubah(data);
  fs.mkdirSync(path.dirname(FILE_LOKAL), { recursive: true });
  fs.writeFileSync(FILE_LOKAL, `${JSON.stringify(data, null, 2)}\n`);
}

async function simpan(id, sid, ttlMs) {
  if (bersama) return redis('SET', kunci(id), sid, 'PX', Math.max(1, Math.round(ttlMs)));
  ubahLokal((d) => (d[id] = { sid, sampai: Date.now() + ttlMs }));
}

async function baca(id) {
  if (bersama) return redis('GET', kunci(id));
  const d = bacaLokal();
  const m = Object.hasOwn(d, id) ? d[id] : null;
  return m && Date.now() <= m.sampai ? m.sid : null;
}

async function hapus(id) {
  if (bersama) return redis('DEL', kunci(id));
  ubahLokal((d) => delete d[id]);
}

// Hanya sid yang cocok yang diingat sebentar, supaya gambar materi & pindah halaman cepat tidak
// selalu bertanya ke Redis. Perangkat baru tidak pernah tertolak oleh cache ini; perangkat lama
// paling lama CACHE_MS masih lolos di instance yang sempat mengingatnya.
const CACHE_MS = 10 * 1000;
const cocok = new Map(); // "id.sid" → berlaku sampai (ms)
const lupakan = (id) => {
  for (const k of cocok.keys()) if (k.startsWith(`${id}.`)) cocok.delete(k);
};

// ---------- API ----------
/** Jadikan sid ini satu-satunya sesi aktif akun `id` (menimpa perangkat sebelumnya). */
export async function aktifkan(id, sid, ttlMs) {
  if (!ditegakkan) return;
  lupakan(id);
  try {
    await simpan(id, sid, ttlMs);
  } catch (err) {
    console.error('[sesi] Gagal menyimpan sesi aktif:', err.message);
  }
}

/** @returns {Promise<'ok' | 'digantikan' | 'berakhir'>} */
export async function periksa(id, sid) {
  if (!ditegakkan) return 'ok';
  const k = `${id}.${sid}`;
  if ((cocok.get(k) ?? 0) > Date.now()) return 'ok';
  let aktif;
  try {
    aktif = await baca(id);
  } catch (err) {
    // Redis bermasalah: situs tetap bisa dibuka (token di cookie sudah terbukti valid)
    console.error('[sesi] Gagal membaca sesi aktif:', err.message);
    return 'ok';
  }
  if (aktif !== sid) return aktif == null ? 'berakhir' : 'digantikan';
  if (cocok.size > 1000) cocok.clear();
  cocok.set(k, Date.now() + CACHE_MS);
  return 'ok';
}

/** Akhiri sesi aktif akun `id`, hanya bila masih milik sid ini (keluar dari perangkat ini). */
export async function akhiri(id, sid) {
  if (!ditegakkan) return;
  lupakan(id);
  try {
    if ((await baca(id)) === sid) await hapus(id);
  } catch (err) {
    console.error('[sesi] Gagal mengakhiri sesi aktif:', err.message);
  }
}
