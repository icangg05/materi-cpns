// Konstanta bersama server.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Akar proyek (folder yang berisi package.json, materi/, views/, public/). */
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Produksi: Vercel atau NODE_ENV=production. Di lokal, template & JSON dibaca ulang saat berubah. */
export const PROD = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

/** Berjalan di belakang HTTPS (Vercel): cookie Secure + awalan __Host-, HSTS, proxy dipercaya. */
export const HTTPS = Boolean(process.env.VERCEL);

/** Zona waktu untuk hitung mundur & status jadwal yang dirender server (browser mengoreksi ke waktu lokal). */
export const ZONA_WAKTU = 'Asia/Jakarta';

/** Versi aset untuk ?v= di URL CSS/JS: berganti tiap deploy, jadi aset boleh di-cache lama. */
export const VERSI_ASET =
  process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 10) ||
  process.env.VERCEL_DEPLOYMENT_ID?.slice(-10) ||
  Date.now().toString(36);

/**
 * API key Google (hanya Drive API, dibatasi ke alamat situs ini) untuk memutar video Drive di pemutar
 * sendiri. Dikirim ke browser pengguna yang sudah masuk. Kosong = video Drive memakai pemutar Drive.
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
  url: 'https://materi-skd.vercel.app',
  penulis: 'Ilmi Faizan',
};
