// Keadaan pemutar video (komponen/Pemutar.jsx): video yang sedang dibuka, posisi terakhir tiap video, dan
// pilihan subtitle.
// Keadaannya di luar React supaya kartu referensi di halaman mana pun bisa membuka video di pemutar yang
// dipasang sekali di Akar, dan video tetap jalan saat pindah halaman.
import { useSyncExternalStore } from 'react';
import { infoTautan } from './tautan.js';

let kini = null;
const pendengar = new Set();
const kabari = () => pendengar.forEach((f) => f());

/**
 * Pasang video di pemutar. Video yang sama dibiarkan apa adanya (tidak mulai ulang).
 * @param {{url: string, judul?: string, video?: boolean}} r satu tautan referensi
 * @param {{otomatis?: boolean, membuka?: boolean}} [o] otomatis: langsung diputar (dibuka lewat ketukan, bukan
 *   halaman dimuat ulang); membuka: pemutar besarnya sedang dibuka, navigasinya menyusul (lihat sudahBesar)
 */
export function pasangVideo(r, { otomatis = false, membuka = false } = {}) {
  const info = infoTautan(r.url, { video: r.video });
  if (!info.kunci || kini?.info.kunci === info.kunci) return;
  kini = { url: r.url, judul: r.judul || info.ket, info, otomatis, membuka };
  kabari();
}

/** Navigasi pembuka pemutar besar sudah selesai (atau dibatalkan): selanjutnya ukurannya ikut riwayat saja. */
export function sudahBesar() {
  if (!kini?.membuka) return;
  kini = { ...kini, membuka: false };
  kabari();
}

/** Tutup pemutar (videonya berhenti). */
export function tutupVideo() {
  if (!kini) return;
  kini = null;
  kabari();
}

function langgan(f) {
  pendengar.add(f);
  return () => pendengar.delete(f);
}

/** Video yang sedang dibuka ({url, judul, info, otomatis, membuka}), atau null. */
export const useVideo = () => useSyncExternalStore(langgan, () => kini);

// ---------- Posisi terakhir (localStorage, per perangkat) ----------
const KUNCI = 'cpns2026.video'; // { [kunci video]: { t: detik, d: durasi, w: waktu tulis (ms) } }
const MAKS = 50;

function bacaSemua() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI)) || {};
  } catch {
    return {};
  }
}

/** Posisi terakhir satu video {t, d} dalam detik, atau null bila belum pernah diputar di perangkat ini. */
export function bacaPosisi(kunci) {
  const p = bacaSemua()[kunci];
  return p && p.t > 0 && p.d > 0 ? { t: Math.min(p.t, p.d), d: p.d } : null;
}

/** Detik untuk melanjutkan video: posisi terakhir, atau 0 (dari awal) bila baru mulai atau sudah tamat. */
export function titikLanjut(kunci) {
  const p = bacaPosisi(kunci);
  return p && p.t > 10 && p.t < p.d - 20 ? p.t : 0;
}

export function tulisPosisi(kunci, t, d) {
  const semua = { ...bacaSemua(), [kunci]: { t: Math.round(t), d: Math.round(d), w: Date.now() } };
  const terbaru = Object.entries(semua).sort((a, b) => (b[1]?.w || 0) - (a[1]?.w || 0)).slice(0, MAKS);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(Object.fromEntries(terbaru)));
  } catch {
    // Penyimpanan penuh atau diblokir: video berikutnya mulai dari awal
  }
}

// ---------- Subtitle (localStorage, per perangkat) ----------
const KUNCI_SUBTITLE = 'cpns2026.subtitle'; // '1' = tampil; belum dipilih = disembunyikan

/** Subtitle ditampilkan? Pilihan terakhir di perangkat ini, berlaku untuk semua video. */
export function bacaSubtitle() {
  try {
    return localStorage.getItem(KUNCI_SUBTITLE) === '1';
  } catch {
    return false;
  }
}

export function tulisSubtitle(ya) {
  try {
    localStorage.setItem(KUNCI_SUBTITLE, ya ? '1' : '0');
  } catch {
    // Penyimpanan penuh atau diblokir: pilihannya hanya berlaku untuk video ini
  }
}
