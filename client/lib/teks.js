// Format teks materi dan id judul bagian.
import { POLA_RUMUS, texDatar } from '../../shared/matematika.js';

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape HTML. null/undefined → string kosong. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

/**
 * Penanda rumus yang digambar KaTeX (lib/matematika.js). Isinya teks datar ("(8 × 4)/2") yang tampil
 * bila KaTeX belum atau gagal dimuat. `tampil`: rumus sendiri di tengah (blok rumus), bukan di kalimat.
 */
export function penandaRumus(tex, tampil = false) {
  return `<span class="${tampil ? 'mat-tampil' : 'mat'}" data-tex="${esc(tex)}"${tampil ? ' data-tampil=""' : ''}>${esc(texDatar(tex))}</span>`;
}

// Rumus disisihkan dulu (diganti penanda NUL+nomor) supaya **tebal**/*miring* tidak menyentuh isinya.
// Tanda baca sesudah rumus disambung "word joiner" (U+2060): tanpa itu browser boleh memindahkan titik
// atau koma ke awal baris berikutnya, karena rumus KaTeX berupa kotak inline-block.
const SISIP = /\u0000(\d+)\u0000([.,;:!?)\]”’"])?/g;

/**
 * Escape HTML lalu terapkan format inline: rumus $…$ (LaTeX, shared/matematika.js), **tebal**,
 * *miring*, baris baru.
 */
export function fmt(s) {
  const rumus = [];
  const tanpaRumus = String(s ?? '').replace(POLA_RUMUS, (_, tex) => `\u0000${rumus.push(tex) - 1}\u0000`);
  return esc(tanpaRumus)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>')
    .replace(SISIP, (_, i, baca = '') => penandaRumus(rumus[i]) + (baca && `\u2060${baca}`));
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
