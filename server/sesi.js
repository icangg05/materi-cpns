// Sesi aktif per akun: satu akun hanya masuk di satu perangkat.
//
// Saat masuk, server membuat id sesi acak (sid) dan menyimpannya sebagai sesi aktif akun itu, sehingga
// sid perangkat sebelumnya tertimpa. Tiap permintaan, sid di cookie harus sama dengan yang tersimpan;
// perangkat lama jadi "digantikan" dan diarahkan ke halaman masuk. Tiap masuk & keluar juga dicatat
// sebagai riwayat (maks. MAKS_RIWAYAT peristiwa per akun) untuk halaman /info-login, begitu pula
// halaman terakhir yang dibuka tiap sesi beserta waktunya (catatAkses), supaya bisa dipantau.
// Mode pantau (server/auth.js) tidak membuat sesi untuk akun yang dipantau: aksesnya dicatat di sesi
// pemantau dengan `sebagai`, dan akun yang dipantau mendapat catatan "terakhir dipantau" (dipantau).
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
const kunciAkses = (id) => `cpns:akses:${id}`; // hash: sid → JSON {t, hal, sebagai?}
const kunciDipantau = (id) => `cpns:dipantau:${id}`; // JSON {t, oleh, hal}: terakhir dilihat lewat mode pantau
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
// Isi: { aktif: { id: { sid, sampai } }, riwayat: { id: [peristiwa terbaru dulu] }, akses: { id: { sid: {t, hal, sebagai?} } },
//        dipantau: { id: {t, oleh, hal} } }
const FILE_LOKAL = path.join(ROOT, '.cache', 'sesi-lokal.json');
function bacaLokal() {
  let d;
  try {
    d = JSON.parse(fs.readFileSync(FILE_LOKAL, 'utf8'));
  } catch {
    d = {};
  }
  return { aktif: d.aktif || {}, riwayat: d.riwayat || {}, akses: d.akses || {}, dipantau: d.dipantau || {} };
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

/** Akses terakhir tiap sesi akun `id`: { sid: {t, hal} }. */
async function bacaAkses(id) {
  if (!bersama) {
    const { akses } = bacaLokal();
    return Object.hasOwn(akses, id) ? akses[id] : {};
  }
  const datar = (await redis('HGETALL', kunciAkses(id))) || [];
  const hasil = {};
  for (let i = 0; i + 1 < datar.length; i += 2) {
    try {
      hasil[datar[i]] = JSON.parse(datar[i + 1]);
    } catch {
      // abaikan isian rusak
    }
  }
  return hasil;
}

/** Terakhir kali akun `id` dilihat lewat mode pantau: {t, oleh, hal}, atau null. */
async function bacaDipantau(id) {
  if (!bersama) {
    const { dipantau } = bacaLokal();
    return Object.hasOwn(dipantau, id) ? dipantau[id] : null;
  }
  try {
    return JSON.parse((await redis('GET', kunciDipantau(id))) || 'null');
  } catch {
    return null;
  }
}

/** Buang catatan akses sesi yang sudah tidak ada di riwayat (dipanggil saat masuk). */
async function rapikanAkses(id) {
  const ada = new Set((await bacaRiwayat(id)).map((p) => p.sid));
  if (bersama) {
    const buang = ((await redis('HKEYS', kunciAkses(id))) || []).filter((sid) => !ada.has(sid));
    if (buang.length) await redis('HDEL', kunciAkses(id), ...buang);
    return;
  }
  ubahLokal((d) => {
    const m = Object.hasOwn(d.akses, id) ? d.akses[id] : null;
    if (m) for (const sid of Object.keys(m)) if (!ada.has(sid)) delete m[sid];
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
  try {
    await rapikanAkses(id);
  } catch (err) {
    console.error('[sesi] Gagal merapikan catatan akses:', err.message);
  }
}

// Halaman yang dibuka dilaporkan aplikasi tiap pindah halaman dan tiap menit selama tab terlihat
// (client/lib/sesi.js → /sesi?hal=…). Supaya Redis tidak ditulis terus-menerus, halaman yang sama
// paling sering dicatat sekali per JEDA_AKSES_MS per instance; pindah halaman selalu dicatat.
const JEDA_AKSES_MS = 60 * 1000;
const aksesTerakhir = new Map(); // "id.sid" → {t, hal} yang terakhir ditulis instance ini

/**
 * Catat halaman `hal` (path, mis. /subtes/twk/pancasila/sila-1) yang sedang dibuka sesi ini.
 * `sebagai` = id akun yang sedang dipantau (mode pantau): akses tetap milik sesi pemantau, ditandai
 * `sebagai`, dan akun itu mendapat catatan "terakhir dipantau" (bukan aksesnya sendiri, jadi status
 * "Sedang membuka aplikasi" akun itu tidak berubah).
 */
export async function catatAkses(id, sid, hal, sebagai = '') {
  if (!ditegakkan) return;
  const k = `${id}.${sid}`;
  const t = Date.now();
  const lalu = aksesTerakhir.get(k);
  if (lalu && lalu.hal === hal && lalu.sebagai === sebagai && t - lalu.t < JEDA_AKSES_MS) return;
  if (aksesTerakhir.size > 1000) aksesTerakhir.clear();
  aksesTerakhir.set(k, { t, hal, sebagai });
  const isi = sebagai ? { t, hal, sebagai } : { t, hal };
  const pantau = { t, oleh: id, hal };
  try {
    if (bersama) {
      await redis('HSET', kunciAkses(id), sid, JSON.stringify(isi));
      if (sebagai) await redis('SET', kunciDipantau(sebagai), JSON.stringify(pantau));
    } else
      ubahLokal((d) => {
        if (!Object.hasOwn(d.akses, id)) d.akses[id] = {};
        d.akses[id][sid] = isi;
        if (sebagai) d.dipantau[sebagai] = pantau;
      });
  } catch (err) {
    console.error('[sesi] Gagal mencatat akses:', err.message);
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
 * `akses` = halaman terakhir yang dibuka sesi itu beserta waktunya ({t, hal}, bila tercatat); `akses`
 * di tingkat akun = akses paling baru dari semua sesinya (bisa bertanda `sebagai` bila akun ini pemantau).
 * `dipantau` = kapan akun ini terakhir dilihat lewat mode pantau ({t, oleh, hal}), atau null.
 */
export async function riwayatMasuk(id, maks = 20) {
  if (!ditegakkan) return { aktif: false, masuk: [], akses: null, dipantau: null };
  const [peristiwa, aktif, akses, dipantau] = await Promise.all([bacaRiwayat(id), baca(id), bacaAkses(id), bacaDipantau(id)]);
  const keluar = new Map(peristiwa.filter((p) => p.jenis === 'keluar').map((p) => [p.sid, p.t]));
  const masuk = peristiwa.filter((p) => p.jenis === 'masuk');
  const daftar = masuk.slice(0, maks).map((p, i) => {
    const berikutnya = masuk[i - 1]; // masuk yang lebih baru
    const a = Object.hasOwn(akses, p.sid) ? { akses: akses[p.sid] } : {};
    if (p.sid === aktif) return { ...p, ...a, status: 'aktif' };
    if (keluar.has(p.sid)) return { ...p, ...a, status: 'keluar', selesai: keluar.get(p.sid) };
    if (berikutnya && berikutnya.t < p.sampai) return { ...p, ...a, status: 'digantikan', selesai: berikutnya.t };
    return { ...p, ...a, status: 'berakhir', selesai: Math.min(p.sampai, Date.now()) };
  });
  const terbaru = Object.values(akses).reduce((x, y) => (!x || y.t > x.t ? y : x), null);
  return { aktif: aktif != null, masuk: daftar, akses: terbaru, dipantau };
}
