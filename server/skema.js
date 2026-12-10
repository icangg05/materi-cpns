// Menjalankan server/skema.sql. Driver HTTP Neon hanya menerima satu perintah per query, jadi file
// dipisah per perintah (titik koma di akhir baris; baris komentar -- dibuang).
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './config.js';
import { mentah } from './db.js';

export function perintahSkema() {
  return fs
    .readFileSync(path.join(ROOT, 'server', 'skema.sql'), 'utf8')
    .split('\n')
    .filter((baris) => !baris.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*$/m)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Buat tabel, kolom, dan indeks yang belum ada. */
export async function siapkanSkema() {
  for (const p of perintahSkema()) await mentah(p);
}

let siapkan = null;
/**
 * Jalankan `f`; bila tabel atau kolomnya belum ada (kode Postgres 42P01 / 42703, mis. deploy pertama
 * sesudah skema bertambah), siapkan skema sekali per instance lalu coba lagi. Jadi database produksi
 * tidak perlu disiapkan dulu dengan npm run db:siapkan. server/skema.sql harus ikut dibundel ke fungsi
 * Vercel (includeFiles di vercel.json).
 */
export async function denganSkema(f) {
  try {
    return await f();
  } catch (err) {
    if (err?.code !== '42P01' && err?.code !== '42703') throw err;
    siapkan ??= siapkanSkema().catch((e) => {
      siapkan = null;
      throw e;
    });
    await siapkan;
    return f();
  }
}
