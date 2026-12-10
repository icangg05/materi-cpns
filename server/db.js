// Database Neon (Postgres) lewat HTTP (@neondatabase/serverless): tiap query satu permintaan HTTPS,
// jadi cocok untuk fungsi Vercel yang tidak bisa menahan koneksi. Isinya: akun, sesi aktif, riwayat
// masuk dan aktivitas, riwayat Mini Tryout, serta tanda sudah dibaca (skema di server/skema.sql).
//
// DATABASE_URL diisi otomatis oleh integrasi Neon di Vercel (Storage → Neon → Connect). Di lokal,
// isi .env dengan URL branch Neon `dev`, JANGAN branch produksi: login lokal akan mengeluarkan sesi
// live. .env tidak ikut git (lihat .gitignore).
//
// Pemakaian: await sql`select * from pengguna where id = ${id}` → array baris (parameter aman dari
// injeksi). Beberapa perintah sekaligus dalam satu transaksi: await transaksi((tx) => [tx`…`, tx`…`]).
import { neon } from '@neondatabase/serverless';

const URL_DB = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';

/** Database sudah disambungkan (DATABASE_URL terisi). */
export const tersedia = Boolean(URL_DB);

let klien = null;
function db() {
  if (!URL_DB) throw new Error('DATABASE_URL belum diisi. Di lokal: salin URL branch Neon `dev` ke .env (lihat README, bagian Database).');
  klien ??= neon(URL_DB);
  return klien;
}

/** Satu query (tagged template). */
export const sql = (teks, ...nilai) => db()(teks, ...nilai);

/** Perintah tanpa parameter (DDL di server/skema.sql). */
export const mentah = (teks) => db().query(teks);

/** Beberapa query dalam satu transaksi: `buat(tx)` mengembalikan array query tx`…`. */
export const transaksi = (buat) => db().transaction((tx) => buat(tx));

/** Waktu dari database (Date/teks) → milidetik, atau null. */
export const ms = (d) => (d == null ? null : new Date(d).getTime());

/** Milidetik → Date untuk parameter kolom timestamptz (null tetap null). */
export const waktu = (n) => (n == null ? null : new Date(n));
