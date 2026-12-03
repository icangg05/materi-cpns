// Memuat data dari materi/*.json. Di produksi dibaca sekali per instance lalu disimpan di memori;
// di lokal dibaca ulang bila file berubah (cek mtime), jadi edit JSON langsung terlihat saat refresh.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, PROD } from './config.js';
import { strukturKisi, statsMateri, adaIsi } from './helpers.js';

const cache = new Map(); // path absolut → { mtime, data }

/** Error dengan `jenis` ('json' | 'file') agar halaman galat bisa memberi saran yang tepat. */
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

// Turunan per file materi (struktur kisi-kisi, urutan subbab), dihitung sekali per versi data.
const turunan = new WeakMap(); // objek materi → hasil

/**
 * Semua yang dibutuhkan halaman satu subtes.
 * @returns {null | {subtes, materi, struktur, urutan, pertamaIsi, stats, adaBab}}
 */
export function dataSubtes(id) {
  const kisi = kisiKisi();
  const subtes = kisi.subtes.find((s) => s.id === id);
  if (!subtes) return null;
  const materi = subtes.materi ? bacaJSON(subtes.materi) : { bab: [] };
  const kunci = materi;
  let t = turunan.get(kunci)?.[subtes.id];
  if (!t) {
    const struktur = strukturKisi(subtes, materi);
    // Urutan datar semua subbab mengikuti kisi-kisi (navigasi Sebelumnya/Berikutnya)
    const urutan = struktur.urutan.flatMap((e) => (e.bab.subbab || []).map((sub) => ({ bab: e.bab, sub })));
    t = {
      struktur,
      urutan,
      pertamaIsi: urutan.find((u) => adaIsi(u.sub)) || null,
      stats: statsMateri(materi),
      adaBab: (materi.bab || []).length > 0,
    };
    turunan.set(kunci, { ...turunan.get(kunci), [subtes.id]: t });
  }
  return { kisi, subtes, materi, ...t };
}

/** Materi semua subtes (untuk beranda & modal kisi-kisi). */
export function semuaMateri() {
  const kisi = kisiKisi();
  return Object.fromEntries(kisi.subtes.map((s) => [s.id, dataSubtes(s.id).materi]));
}
