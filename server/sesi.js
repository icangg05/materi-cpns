// Sesi aktif per akun: satu akun hanya masuk di satu perangkat.
//
// Saat masuk, server membuat id sesi acak (sid) dan menyimpannya sebagai sesi aktif akun itu, sehingga
// sid perangkat sebelumnya tertimpa. Tiap permintaan, sid di cookie harus sama dengan yang tersimpan;
// perangkat lama jadi "digantikan" dan diarahkan ke halaman masuk. Tiap masuk & keluar juga dicatat
// sebagai riwayat (maks. MAKS_RIWAYAT peristiwa per akun) untuk halaman /info-login.
//
// Di Vercel tiap instance punya memori sendiri, jadi sesi aktif disimpan di Upstash Redis (REST API,
// lewat fetch biasa). Disambungkan dari dashboard Vercel: Storage → Upstash Redis → Connect ke proyek,
// lalu redeploy. Di lokal tanpa Redis, semuanya disimpan di .cache/sesi-lokal.json (tetap ada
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
/** Sesi aktif & riwayat masuk bisa disimpan (false hanya di Vercel tanpa Redis). */
export const tersedia = ditegakkan;
if (!ditegakkan) console.warn('[sesi] Redis belum disambungkan: aturan 1 akun 1 login belum berlaku.');

const kunci = (id) => `cpns:sesi:${id}`;
const kunciRiwayat = (id) => `cpns:riwayat:${id}`;
const MAKS_RIWAYAT = 50;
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

// File lokal dibaca ulang tiap kali (kecil), supaya beberapa server lokal sekaligus tetap sepakat.
// Isi: { aktif: { id: { sid, sampai } }, riwayat: { id: [peristiwa terbaru dulu] } }
const FILE_LOKAL = path.join(ROOT, '.cache', 'sesi-lokal.json');
function bacaLokal() {
  let d;
  try {
    d = JSON.parse(fs.readFileSync(FILE_LOKAL, 'utf8'));
  } catch {
    d = {};
  }
  return { aktif: d.aktif || {}, riwayat: d.riwayat || {} };
}
function ubahLokal(ubah) {
  const data = bacaLokal();
  ubah(data);
  fs.mkdirSync(path.dirname(FILE_LOKAL), { recursive: true });
  fs.writeFileSync(FILE_LOKAL, `${JSON.stringify(data, null, 2)}\n`);
}

async function simpan(id, sid, ttlMs) {
  if (bersama) return redis('SET', kunci(id), sid, 'PX', Math.max(1, Math.round(ttlMs)));
  ubahLokal((d) => (d.aktif[id] = { sid, sampai: Date.now() + ttlMs }));
}

async function baca(id) {
  if (bersama) return redis('GET', kunci(id));
  const { aktif } = bacaLokal();
  const m = Object.hasOwn(aktif, id) ? aktif[id] : null;
  return m && Date.now() <= m.sampai ? m.sid : null;
}

async function hapus(id) {
  if (bersama) return redis('DEL', kunci(id));
  ubahLokal((d) => delete d.aktif[id]);
}

async function tambahRiwayat(id, peristiwa) {
  if (bersama) {
    await redis('LPUSH', kunciRiwayat(id), JSON.stringify(peristiwa));
    await redis('LTRIM', kunciRiwayat(id), 0, MAKS_RIWAYAT - 1);
    return;
  }
  ubahLokal((d) => {
    d.riwayat[id] = [peristiwa, ...(Object.hasOwn(d.riwayat, id) ? d.riwayat[id] : [])].slice(0, MAKS_RIWAYAT);
  });
}

async function bacaRiwayat(id) {
  if (!bersama) {
    const { riwayat } = bacaLokal();
    return Object.hasOwn(riwayat, id) ? riwayat[id] : [];
  }
  const daftar = (await redis('LRANGE', kunciRiwayat(id), 0, -1)) || [];
  return daftar.flatMap((teks) => {
    try {
      return [JSON.parse(teks)];
    } catch {
      return [];
    }
  });
}

/** Catat riwayat tanpa menggagalkan masuk/keluar bila penyimpanan bermasalah. */
async function catat(id, peristiwa) {
  try {
    await tambahRiwayat(id, peristiwa);
  } catch (err) {
    console.error('[sesi] Gagal mencatat riwayat:', err.message);
  }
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
/**
 * Jadikan sid ini satu-satunya sesi aktif akun `id` (menimpa perangkat sebelumnya) dan catat di riwayat.
 * @param {{ingat?: boolean, perangkat?: string, seluler?: boolean, lokasi?: string}} info
 */
export async function aktifkan(id, sid, ttlMs, info = {}) {
  if (!ditegakkan) return;
  lupakan(id);
  try {
    await simpan(id, sid, ttlMs);
  } catch (err) {
    console.error('[sesi] Gagal menyimpan sesi aktif:', err.message);
  }
  const t = Date.now();
  await catat(id, { jenis: 'masuk', sid, t, sampai: t + ttlMs, ...info });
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
    if ((await baca(id)) !== sid) return;
    await hapus(id);
  } catch (err) {
    console.error('[sesi] Gagal mengakhiri sesi aktif:', err.message);
    return;
  }
  await catat(id, { jenis: 'keluar', sid, t: Date.now() });
}

/**
 * Riwayat masuk akun `id`: `aktif` = akun ini sedang punya sesi berlaku (walau masuknya belum tercatat),
 * `masuk` = login terbaru dulu, masing-masing dengan status sesinya:
 *   aktif      = sesi yang sedang berlaku sekarang
 *   keluar     = ditutup lewat tombol Keluar
 *   digantikan = akun ini masuk lagi (di perangkat mana pun) sebelum sesi ini habis
 *   berakhir   = habis waktunya (3 hari / 12 jam)
 * `selesai` = kapan sesi itu berhenti berlaku (tidak ada untuk yang aktif).
 */
export async function riwayatMasuk(id, maks = 20) {
  if (!ditegakkan) return { aktif: false, masuk: [] };
  const [peristiwa, aktif] = await Promise.all([bacaRiwayat(id), baca(id)]);
  const keluar = new Map(peristiwa.filter((p) => p.jenis === 'keluar').map((p) => [p.sid, p.t]));
  const masuk = peristiwa.filter((p) => p.jenis === 'masuk');
  const daftar = masuk.slice(0, maks).map((p, i) => {
    const berikutnya = masuk[i - 1]; // masuk yang lebih baru
    if (p.sid === aktif) return { ...p, status: 'aktif' };
    if (keluar.has(p.sid)) return { ...p, status: 'keluar', selesai: keluar.get(p.sid) };
    if (berikutnya && berikutnya.t < p.sampai) return { ...p, status: 'digantikan', selesai: berikutnya.t };
    return { ...p, status: 'berakhir', selesai: Math.min(p.sampai, Date.now()) };
  });
  return { aktif: aktif != null, masuk: daftar };
}
