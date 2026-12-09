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

/** Buat tabel dan indeks yang belum ada. */
export async function siapkanSkema() {
  for (const p of perintahSkema()) await mentah(p);
}
