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

/** Path gambar di JSON ("materi/gambar/...") → absolut, karena alamat halaman bertingkat. */
export function srcGambar(src) {
  const s = String(src || '');
  return /^(https?:)?\/\//.test(s) || s.startsWith('/') ? s : `/${s}`;
}
