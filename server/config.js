// Konstanta bersama server.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Akar proyek (folder yang berisi package.json, materi/, views/, public/). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Berjalan sebagai fungsi Vercel (alamat lama), bukan di server sendiri (compose.prod.yml). */
export const VERCEL = Boolean(process.env.VERCEL);

/** Produksi. Di lokal, template & JSON dibaca ulang saat berubah. */
export const PROD = process.env.NODE_ENV === 'production' || VERCEL;

/** Berjalan di belakang HTTPS (nginx, atau Vercel): cookie Secure + awalan __Host-, HSTS, proxy dipercaya. */
export const HTTPS = VERCEL || process.env.HTTPS === '1';

/** Zona waktu untuk hitung mundur & status jadwal yang dirender server (browser mengoreksi ke waktu lokal). */
export const ZONA_WAKTU = 'Asia/Jakarta';

/** Versi aset untuk ?v= di URL CSS/JS: berganti tiap deploy, jadi aset boleh di-cache lama. */
export const VERSI_ASET =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 10) ||
  process.env.VERCEL_DEPLOYMENT_ID?.slice(-10) ||
  waktuBuild().toString(36);

/** Kapan CSS terakhir di-build (ms): sama setelah server dimulai ulang, berganti tiap deploy. */
function waktuBuild() {
  try {
    return Math.round(fs.statSync(path.join(ROOT, 'public', 'assets', 'css', 'app.css')).mtimeMs);
  } catch {
    return Date.now();
  }
}

/**
 * API key Google (hanya Drive API, dibatasi ke alamat situs ini) untuk mengambil video dan PDF Drive, di server
 * (server/drive.js) dan sebagai cadangan di browser pengguna yang sudah masuk. Boleh kosong: server memakai tautan
 * unduh file yang dibagikan.
 */
export const KUNCI_DRIVE = kunciDrive((process.env.DRIVE_API_KEY || '').trim());

/**
 * Kredensial OAuth Google yang salah tempel (client secret "GOCSPX-…" atau client ID) bukan API key, dan
 * client secret tidak boleh sampai ke browser: diabaikan.
 */
function kunciDrive(nilai) {
  if (!nilai.startsWith('GOCSPX-') && !nilai.endsWith('.apps.googleusercontent.com')) return nilai;
  console.warn('DRIVE_API_KEY berisi kredensial OAuth, bukan API key: diabaikan (lihat README › Pemutar video).');
  return '';
}

export const SITUS = {
  nama: 'Materi SKD CPNS 2026',
  url: VERCEL ? 'https://materi-skd.vercel.app' : 'https://ruangskd.ilmifaizan.cloud',
  penulis: 'Ilmi Faizan',
};
