// Database Postgres (driver `pg`). Isinya: akun, sesi aktif, riwayat masuk dan aktivitas, riwayat Mini
// Tryout, serta tanda sudah dibaca (skema di server/skema.sql).
//
// Di server, DATABASE_URL diisi compose.prod.yml. Di lokal, isi .env dengan URL database percobaan,
// JANGAN database situs live: login lokal akan mengeluarkan sesi live. .env tidak ikut git.
//
// Pemakaian: await sql`select * from pengguna where id = ${id}` → array baris (parameter aman dari
// injeksi). Beberapa perintah sekaligus dalam satu transaksi: await transaksi((tx) => [tx`…`, tx`…`]).
import pg from 'pg';

const URL_DB = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

/** Database sudah disambungkan (DATABASE_URL terisi). */
export const tersedia = Boolean(URL_DB);

let kolam = null;
function db() {
  if (!URL_DB) throw new Error('DATABASE_URL belum diisi (lihat README, bagian Database).');
  if (!kolam) {
    // allowExitOnIdle: skrip di scripts/ langsung selesai, tidak menunggu sambungan yang menganggur
    kolam = new pg.Pool({ connectionString: URL_DB, max: 5, connectionTimeoutMillis: 10_000, allowExitOnIdle: true });
    // Sambungan menganggur yang putus (mis. database dimulai ulang); tanpa ini aplikasinya ikut mati
    kolam.on('error', (err) => console.error('[db] Sambungan terputus:', err.message));
  }
  return kolam;
}

/** Tagged template → perintah berparameter ($1, $2, …). */
const perintah = (teks, ...nilai) => ({ text: teks.reduce((hasil, t, i) => `${hasil}$${i}${t}`), values: nilai });

/** Satu query (tagged template). */
export const sql = async (teks, ...nilai) => (await db().query(perintah(teks, ...nilai))).rows;

/** Perintah tanpa parameter (DDL di server/skema.sql). */
export const mentah = async (teks) => (await db().query(teks)).rows;

/** Beberapa query dalam satu transaksi: `buat(tx)` mengembalikan array query tx`…`. @returns baris tiap query */
export async function transaksi(buat) {
  const daftar = buat(perintah);
  const sambungan = await db().connect();
  let rusak;
  try {
    await sambungan.query('begin');
    const hasil = [];
    for (const p of daftar) hasil.push((await sambungan.query(p)).rows);
    await sambungan.query('commit');
    return hasil;
  } catch (err) {
    await sambungan.query('rollback').catch((e) => { rusak = e; });
    throw err;
  } finally {
    sambungan.release(rusak); // sambungan yang gagal dibatalkan transaksinya tidak dipakai lagi
  }
}

/** Waktu dari database (Date/teks) → milidetik, atau null. */
export const ms = (d) => (d == null ? null : new Date(d).getTime());

/** Milidetik → Date untuk parameter kolom timestamptz (null tetap null). */
export const waktu = (n) => (n == null ? null : new Date(n));
