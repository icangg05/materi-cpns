// Memuat data dari materi/*.json. Di produksi dibaca sekali per instance lalu disimpan di memori;
// di lokal dibaca ulang bila file berubah (cek mtime), jadi edit JSON langsung terlihat saat refresh.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, PROD } from './config.js';

const cache = new Map(); // path absolut → { mtime, data }

/** Error dengan `jenis` ('json' | 'file') agar pesan galat bisa memberi saran yang tepat. */
const galat = (pesan, jenis) => Object.assign(new Error(pesan), { jenis, status: 500 });

function bacaJSON(rel) {
  const file = path.join(ROOT, rel);
  const lama = cache.get(file);
  if (PROD && lama) return lama.data;
  let mtime;
  try {
    mtime = fs.statSync(file).mtimeMs;
  } catch {
    throw galat(`File ${rel} tidak ditemukan.`, 'file');
  }
  if (lama && lama.mtime === mtime) return lama.data;
  let data;
  try {
    data = JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    throw galat(`Format JSON di ${rel} tidak valid: ${e.message}`, 'json');
  }
  cache.set(file, { mtime, data });
  return data;
}

export const kisiKisi = () => bacaJSON('materi/kisi-kisi.json');
export const jadwal = () => bacaJSON('materi/jadwal.json');

/**
 * Materi satu subtes (isi file materi/<id>.json), `{bab: []}` bila belum punya file materi,
 * atau null bila subtesnya tidak ada di kisi-kisi.
 */
export function materiSubtes(id) {
  const subtes = kisiKisi().subtes.find((s) => s.id === id);
  if (!subtes) return null;
  return subtes.materi ? bacaJSON(subtes.materi) : { bab: [] };
}
