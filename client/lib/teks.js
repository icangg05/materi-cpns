// Format teks materi dan id judul bagian.
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape HTML. null/undefined → string kosong. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

/** Escape HTML lalu terapkan format inline: **tebal**, *miring*, baris baru. */
export function fmt(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

/**
 * Untuk dangerouslySetInnerHTML: teks materi yang sudah di-escape lalu diformat (fmt), jadi aman
 * walau isinya berasal dari file materi. Contoh: <p dangerouslySetInnerHTML={html(b.text)} />.
 */
export const html = (s) => ({ __html: fmt(s) });

// Id judul bagian: dipakai bersama server (indeks pencarian), jadi tinggal di shared/
export { slugify, siapkanJudul } from '../../shared/judul.js';

// Versi deploy, dari alamat app.js sendiri (/assets/spa/app.js?v=…, lihat views/layout.eta)
const VERSI = new URL(import.meta.url).searchParams.get('v');

/**
 * Path gambar di JSON ("materi/gambar/...") → absolut, karena alamat halaman bertingkat. Diberi ?v=
 * versi deploy: gambar di-cache browser 1 hari, jadi gambar yang isinya diubah tanpa ganti nama
 * tetap langsung tampil versi barunya.
 */
export function srcGambar(src) {
  const s = String(src || '');
  if (/^(https?:)?\/\//.test(s) || s.startsWith('/')) return s;
  return VERSI ? `/${s}?v=${VERSI}` : `/${s}`;
}
