// Sesi aktif per akun: satu akun hanya masuk di satu perangkat.
//
// Saat masuk, server membuat id sesi acak (sid) dan menyimpannya sebagai sesi aktif akun itu
// (pengguna.sid_aktif), sehingga sid perangkat sebelumnya tertimpa. Tiap permintaan, sid di cookie
// harus sama dengan yang tersimpan; perangkat lama jadi "digantikan" dan diarahkan ke halaman masuk.
// Tiap masuk juga dicatat sebagai riwayat (tabel sesi_masuk, maks. MAKS_RIWAYAT login per akun)
// untuk halaman /info-login, begitu pula halaman terakhir yang dibuka tiap sesi beserta waktunya
// (catatAkses), supaya bisa dipantau. Mode pantau (server/auth.js) tidak membuat sesi untuk akun yang
// dipantau: aksesnya dicatat di sesi pemantau dengan `sebagai`, dan akun yang dipantau mendapat
// catatan "terakhir dipantau" (pengguna.dipantau_*).
//
// Semua disimpan di database Neon (server/db.js), dipakai bersama semua instance Vercel.
import crypto from 'node:crypto';
import { sql, transaksi, ms, waktu, tersedia as dbTersedia } from './db.js';

/** Riwayat masuk bisa disimpan dan dibaca (database tersambung). */
export const tersedia = dbTersedia;

const MAKS_RIWAYAT = 50;
export const sidBaru = () => crypto.randomBytes(16).toString('base64url');

// Hanya sid yang cocok yang diingat sebentar, supaya gambar materi & pindah halaman cepat tidak
// selalu bertanya ke database. Perangkat baru tidak pernah tertolak oleh cache ini; perangkat lama
// paling lama CACHE_MS masih lolos di instance yang sempat mengingatnya.
const CACHE_MS = 10 * 1000;
const cocok = new Map(); // "id.sid" → berlaku sampai (ms)
const lupakan = (id) => {
  for (const k of cocok.keys()) if (k.startsWith(`${id}.`)) cocok.delete(k);
};

/** sid yang masih berlaku dari baris pengguna, atau null. */
const sidBerlaku = (u) => (u?.sid_aktif && ms(u.sid_sampai) > Date.now() ? u.sid_aktif : null);

/**
 * Jadikan sid ini satu-satunya sesi aktif akun `id` (menimpa perangkat sebelumnya) dan catat di riwayat.
 * Gagal menyimpan dilempar ke pemanggil: tanpa sesi aktif, cookie yang baru dibuat tidak akan diterima.
 * @param {{ingat?: boolean, perangkat?: string, seluler?: boolean, lokasi?: string}} info
 */
export async function aktifkan(id, sid, ttlMs, info = {}) {
  lupakan(id);
  const t = Date.now();
  const sampai = waktu(t + ttlMs);
  await transaksi((tx) => [
    tx`update pengguna set sid_aktif = ${sid}, sid_sampai = ${sampai} where id = ${id}`,
    tx`insert into sesi_masuk (sid, pengguna_id, masuk, sampai, ingat, perangkat, seluler, lokasi)
       values (${sid}, ${id}, ${waktu(t)}, ${sampai}, ${Boolean(info.ingat)}, ${String(info.perangkat || '')}, ${Boolean(info.seluler)}, ${String(info.lokasi || '')})`,
    // Simpan MAKS_RIWAYAT login terbaru saja
    tx`delete from sesi_masuk where pengguna_id = ${id} and sid not in (
         select sid from sesi_masuk where pengguna_id = ${id} order by masuk desc limit ${MAKS_RIWAYAT})`,
  ]);
}

// Halaman yang dibuka dilaporkan aplikasi tiap pindah halaman dan tiap menit selama tab terlihat
// (client/lib/sesi.js → /sesi?hal=…). Supaya database tidak ditulis terus-menerus, halaman yang sama
// paling sering dicatat sekali per JEDA_AKSES_MS per instance; pindah halaman selalu dicatat.
const JEDA_AKSES_MS = 60 * 1000;
const aksesTerakhir = new Map(); // "id.sid" → {t, hal, sebagai} yang terakhir ditulis instance ini

/**
 * Catat halaman `hal` (path, mis. /subtes/twk/pancasila/sila-1) yang sedang dibuka sesi ini.
 * `sebagai` = id akun yang sedang dipantau (mode pantau): akses tetap milik sesi pemantau, ditandai
 * `sebagai`, dan akun itu mendapat catatan "terakhir dipantau" (bukan aksesnya sendiri, jadi status
 * "Sedang membuka aplikasi" akun itu tidak berubah).
 */
export async function catatAkses(id, sid, hal, sebagai = '') {
  const k = `${id}.${sid}`;
  const t = Date.now();
  const lalu = aksesTerakhir.get(k);
  if (lalu && lalu.hal === hal && lalu.sebagai === sebagai && t - lalu.t < JEDA_AKSES_MS) return;
  if (aksesTerakhir.size > 1000) aksesTerakhir.clear();
  aksesTerakhir.set(k, { t, hal, sebagai });
  try {
    await transaksi((tx) => [
      tx`update sesi_masuk set akses_t = ${waktu(t)}, akses_hal = ${hal}, akses_sebagai = ${sebagai || null}
         where sid = ${sid} and pengguna_id = ${id}`,
      ...(sebagai ? [tx`update pengguna set dipantau_t = ${waktu(t)}, dipantau_oleh = ${id}, dipantau_hal = ${hal} where id = ${sebagai}`] : []),
    ]);
  } catch (err) {
    console.error('[sesi] Gagal mencatat akses:', err.message);
  }
}

/** @returns {Promise<'ok' | 'digantikan' | 'berakhir'>} */
export async function periksa(id, sid) {
  const k = `${id}.${sid}`;
  if ((cocok.get(k) ?? 0) > Date.now()) return 'ok';
  let aktif;
  try {
    const [u] = await sql`select sid_aktif, sid_sampai from pengguna where id = ${id}`;
    aktif = sidBerlaku(u);
  } catch (err) {
    // Database bermasalah: situs tetap bisa dibuka (token di cookie sudah terbukti valid)
    console.error('[sesi] Gagal membaca sesi aktif:', err.message);
    return 'ok';
  }
  if (aktif !== sid) return aktif == null ? 'berakhir' : 'digantikan';
  if (cocok.size > 1000) cocok.clear();
  cocok.set(k, Date.now() + CACHE_MS);
  return 'ok';
}

/**
 * Akhiri sesi aktif akun `id`, hanya bila masih milik sid ini (keluar dari perangkat ini). Sesi yang
 * sudah digantikan tetap tercatat "digantikan", bukan "keluar".
 */
export async function akhiri(id, sid) {
  lupakan(id);
  try {
    await transaksi((tx) => [
      tx`update sesi_masuk set keluar = now() where sid = ${sid} and pengguna_id = ${id} and keluar is null
         and exists (select 1 from pengguna where id = ${id} and sid_aktif = ${sid})`,
      tx`update pengguna set sid_aktif = null, sid_sampai = null where id = ${id} and sid_aktif = ${sid}`,
    ]);
  } catch (err) {
    console.error('[sesi] Gagal mengakhiri sesi aktif:', err.message);
  }
}

/**
 * Riwayat masuk tiap akun di `ids` (untuk /info-login), dua query untuk semua akun sekaligus.
 * Per akun: `aktif` = akun ini sedang punya sesi berlaku (walau masuknya belum tercatat),
 * `masuk` = login terbaru dulu (maks. `maks`), masing-masing dengan status sesinya:
 *   aktif      = sesi yang sedang berlaku sekarang
 *   keluar     = ditutup lewat tombol Keluar
 *   digantikan = akun ini masuk lagi (di perangkat mana pun) sebelum sesi ini habis
 *   berakhir   = habis waktunya (3 hari / 12 jam)
 * `selesai` = kapan sesi itu berhenti berlaku (tidak ada untuk yang aktif).
 * `akses` = halaman terakhir yang dibuka sesi itu beserta waktunya ({t, hal, sebagai?}); `akses` di
 * tingkat akun = akses paling baru dari semua sesinya (bertanda `sebagai` bila akun ini pemantau).
 * `dipantau` = kapan akun ini terakhir dilihat lewat mode pantau ({t, oleh, hal}), atau null.
 * @returns {Promise<Map<string, {aktif: boolean, masuk: object[], akses: object|null, dipantau: object|null}>>}
 */
export async function riwayatMasukSemua(ids, maks = 20) {
  const [akun, baris] = await Promise.all([
    sql`select id, sid_aktif, sid_sampai, dipantau_t, dipantau_oleh, dipantau_hal from pengguna where id = any(${ids})`,
    sql`select sid, pengguna_id, masuk, sampai, ingat, perangkat, seluler, lokasi, keluar, akses_t, akses_hal, akses_sebagai
        from sesi_masuk where pengguna_id = any(${ids}) order by masuk desc`,
  ]);
  const akses = (b) => (b.akses_t ? { t: ms(b.akses_t), hal: b.akses_hal, ...(b.akses_sebagai ? { sebagai: b.akses_sebagai } : {}) } : null);
  const hasil = new Map();
  for (const id of ids) {
    const u = akun.find((a) => a.id === id);
    const aktif = sidBerlaku(u);
    const milik = baris.filter((b) => b.pengguna_id === id);
    const masuk = milik.slice(0, maks).map((b, i) => {
      const p = { jenis: 'masuk', sid: b.sid, t: ms(b.masuk), sampai: ms(b.sampai), ingat: b.ingat, perangkat: b.perangkat, seluler: b.seluler, lokasi: b.lokasi };
      const a = akses(b) ? { akses: akses(b) } : {};
      const berikutnya = milik[i - 1]; // login yang lebih baru
      if (b.sid === aktif) return { ...p, ...a, status: 'aktif' };
      if (b.keluar) return { ...p, ...a, status: 'keluar', selesai: ms(b.keluar) };
      if (berikutnya && ms(berikutnya.masuk) < p.sampai) return { ...p, ...a, status: 'digantikan', selesai: ms(berikutnya.masuk) };
      return { ...p, ...a, status: 'berakhir', selesai: Math.min(p.sampai, Date.now()) };
    });
    const terbaru = milik.map(akses).filter(Boolean).reduce((x, y) => (!x || y.t > x.t ? y : x), null);
    const dipantau = u?.dipantau_t ? { t: ms(u.dipantau_t), oleh: u.dipantau_oleh, hal: u.dipantau_hal } : null;
    hasil.set(id, { aktif: aktif != null, masuk, akses: terbaru, dipantau });
  }
  return hasil;
}
