// Dipakai penampil PDF dan kartu referensi: nama PDF, mengunduhnya ke perangkat, dan halaman terakhir yang dibaca
// di tiap PDF (localStorage, per perangkat).
import { useState } from 'react';
import { unduhPdf } from './drive.js';
import { simpanFile } from './simpanFile.js';
import { useAwal } from '../data.js';

/** Nama PDF untuk tampilan: tanpa "(PDF)", yang sudah terlihat dari ikonnya. */
export const namaPdf = (judul) => judul.replace(/\s*\(PDF\)$/i, '');

/** Ikon tombol unduh dan kabarnya untuk pembaca layar, per `tahap` useUnduhPdf. */
export const IKON_UNDUH = { '': 'unduh', muat: 'pemutar', selesai: 'cek', gagal: 'ulang' };
export const KABAR_UNDUH = { '': '', muat: 'Mengunduh PDF.', selesai: 'PDF sudah diunduh.', gagal: 'PDF gagal diunduh. Coba lagi.' };

/**
 * Mengunduh satu PDF ke perangkat. Isinya lewat jalur yang sama dengan penampil PDF (lib/drive.js), jadi PDF yang
 * baru dibuka langsung tersimpan tanpa diambil ulang. Tetap berjalan walau halamannya ditinggalkan.
 * @param {string} [id] `idPdf` (lib/tautan.js)
 * @returns {{tahap: ''|'muat'|'selesai'|'gagal', persen: number, unduh: () => Promise<void>}} persen 0 = belum diketahui
 */
export function useUnduhPdf(id, judul) {
  const { kunciDrive } = useAwal();
  const [tahap, setTahap] = useState('');
  const [persen, setPersen] = useState(0);
  async function unduh() {
    if (tahap === 'muat') return;
    setTahap('muat');
    setPersen(0);
    try {
      const isi = await unduhPdf(id, kunciDrive, {
        sinyal: new AbortController().signal,
        kabar: (ada, total) => setPersen(total > 0 ? Math.floor((ada / total) * 100) : 0),
      });
      simpanFile(isi, `${namaPdf(judul).replace(/[\\/:*?"<>|]+/g, '-')}.pdf`);
      setTahap('selesai');
      setTimeout(() => setTahap((t) => (t === 'selesai' ? '' : t)), 4000);
    } catch (e) {
      console.warn('PDF gagal diunduh:', e);
      setTahap('gagal');
    }
  }
  return { tahap, persen, unduh };
}

const KUNCI = 'cpns2026.pdf'; // { [id file]: { h: halaman, n: jumlah halaman, w: waktu tulis (ms) } }
const MAKS = 50;

function bacaSemua() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI)) || {};
  } catch {
    return {};
  }
}

/** Halaman terakhir satu PDF {h, n}, atau null bila belum pernah dibuka di perangkat ini. */
export function bacaHalaman(id) {
  const p = bacaSemua()[id];
  return p && p.h > 0 && p.n > 0 ? { h: Math.min(p.h, p.n), n: p.n } : null;
}

/** Halaman untuk melanjutkan membaca: yang terakhir, atau 1 bila baru mulai atau sudah sampai akhir. */
export function halamanLanjut(id) {
  const p = bacaHalaman(id);
  return p && p.h < p.n ? p.h : 1;
}

export function tulisHalaman(id, h, n) {
  const semua = { ...bacaSemua(), [id]: { h, n, w: Date.now() } };
  const terbaru = Object.entries(semua).sort((a, b) => (b[1]?.w || 0) - (a[1]?.w || 0)).slice(0, MAKS);
  try {
    localStorage.setItem(KUNCI, JSON.stringify(Object.fromEntries(terbaru)));
  } catch {
    // Penyimpanan penuh atau diblokir: PDF berikutnya dibuka dari halaman 1
  }
}
