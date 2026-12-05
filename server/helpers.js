// Helper untuk template Eta yang tersisa di server (layout, masuk, offline, galat, kerangka SPA).
// Tampilan halaman materi kini dirender React di browser (client/); helper tampilannya ada di sana.
import { PATH_IKON } from '../shared/ikon.js';

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape HTML. null/undefined → string kosong. Juga dipakai Eta untuk setiap <%= %>. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

// ---------- Ikon (inline SVG) ----------
const svg = (d, cls = 'h-5 w-5') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

/** ICON.nama(kelas) → string SVG, mis. h.ICON.mata('h-5 w-5') di template. */
export const ICON = Object.fromEntries(Object.entries(PATH_IKON).map(([nama, d]) => [nama, (cls) => svg(d, cls)]));
