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
 * Tambahkan durasi (detik), kanal, dan tanggal terbit video ke daftar referensi. Keterangannya dari
 * materi/info-video.json, per ID video YouTube atau ID file Drive; video yang belum tercatat dibiarkan.
 */
export function lengkapiReferensi(daftar = []) {
  const info = Object.entries(bacaJSON('materi/info-video.json'));
  return daftar.map((r) => ({ ...r, ...info.find(([id]) => String(r?.url).includes(id))?.[1] }));
}

/**
 * Materi satu subtes (isi file materi/<id>.json), `{bab: []}` bila belum punya file materi,
 * atau null bila subtesnya tidak ada di kisi-kisi.
 */
export function materiSubtes(id) {
  const subtes = kisiKisi().subtes.find((s) => s.id === id);
  if (!subtes) return null;
  return subtes.materi ? bacaJSON(subtes.materi) : { bab: [] };
}

// ---------- Latihan berwaktu: materi/latihan/<subtes>-<nomor>.json ----------
const DIR_LATIHAN = 'materi/latihan';
const POLA_LATIHAN = /^([a-z0-9]+)-([1-9]\d*)\.json$/; // <subtes>-<nomor>.json, nomor tanpa nol di depan
let daftarLatihan = null; // produksi: isi folder tidak berubah selama instance hidup

/** Nomor latihan yang filenya ada untuk satu subtes, urut naik. Folder belum ada → kosong. */
export function nomorLatihan(id) {
  let nama = PROD ? daftarLatihan : null;
  if (!nama) {
    try {
      nama = fs.readdirSync(path.join(ROOT, DIR_LATIHAN));
    } catch {
      nama = [];
    }
    if (PROD) daftarLatihan = nama;
  }
  return nama
    .map((n) => n.match(POLA_LATIHAN))
    .filter((m) => m && m[1] === id)
    .map((m) => Number(m[2]))
    .sort((a, b) => a - b);
}

/**
 * Isi satu latihan (dengan `subtes` dan `nomor` dari nama filenya), atau null bila subtes/nomornya
 * tidak ada. File rusak melempar galat seperti file materi.
 */
export function latihan(id, no) {
  // Hanya bentuk baku ("1", bukan "01" atau "1.0"), supaya satu latihan punya satu alamat
  if (!/^[1-9]\d*$/.test(String(no))) return null;
  const n = Number(no);
  if (!nomorLatihan(id).includes(n)) return null;
  return { ...bacaJSON(`${DIR_LATIHAN}/${id}-${n}.json`), subtes: id, nomor: n };
}
