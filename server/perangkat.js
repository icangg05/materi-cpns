// Nama perangkat & lokasi perkiraan untuk riwayat masuk (/info-login).
//
// Nama perangkat dibaca dari User-Agent. Chrome/Edge menyamarkan model HP & versi Android di
// User-Agent ("Android 10; K"), jadi halaman masuk meminta Client Hints lewat header Accept-CH
// (MINTA_HINT); saat form dikirim, browser Chromium menyertakan model HP dan versi OS aslinya.
// Lokasi hanya ada di Vercel (header geolokasi, perkiraan dari alamat IP); di server sendiri kosong.
import { VERCEL } from './config.js';

/** Nilai header Accept-CH untuk GET /masuk. */
export const MINTA_HINT = 'Sec-CH-UA-Model, Sec-CH-UA-Platform-Version';

const hint = (req, nama) => String(req.get(nama) || '').replace(/^"|"$/g, '').trim();

// Kode model HP yang umum di Indonesia → merek (model yang sudah memuat merek dibiarkan)
const MEREK = [
  [/^SM-/i, 'Samsung'],
  [/^CPH\d/i, 'OPPO'],
  [/^RMX\d/i, 'realme'],
  [/^V2\d{3}/i, 'vivo'],
  [/^(M\d{4}[A-Z]|2\d{5,}[A-Z]+)/i, 'Xiaomi'],
  [/^X\d{3,4}[A-Z]?$/i, 'Infinix'],
];

function namaModel(model) {
  const m = model.replace(/\s*Build\/.*$/i, '').trim();
  if (!m || m === 'K' || /^(wv|Mobile|Linux|U)$/i.test(m)) return '';
  const merek = MEREK.find(([pola]) => pola.test(m))?.[1];
  return merek ? `${merek} ${m}` : m;
}

function sistem(ua, req) {
  const platform = hint(req, 'sec-ch-ua-platform');
  const versi = hint(req, 'sec-ch-ua-platform-version').split('.')[0];
  if (/iPhone/.test(ua)) return { os: 'iPhone', seluler: true };
  if (/iPad/.test(ua)) return { os: 'iPad', seluler: true };
  const android = ua.match(/Android\s?([\d.]*)(?:;\s*([^;)]+))?/);
  if (android) {
    const disamarkan = (android[2] || '').trim() === 'K'; // User-Agent Chrome yang dipangkas
    const v = platform === 'Android' && versi ? versi : disamarkan ? '' : android[1].split('.')[0];
    const model = namaModel(hint(req, 'sec-ch-ua-model') || android[2] || '');
    return { os: `Android${v ? ` ${v}` : ''}`, model, seluler: true };
  }
  if (/Windows/.test(ua)) {
    const os = platform === 'Windows' && versi ? (Number(versi) >= 13 ? 'Windows 11' : 'Windows 10') : 'Windows';
    return { os, seluler: false };
  }
  if (/CrOS/.test(ua)) return { os: 'ChromeOS', seluler: false };
  if (/Macintosh|Mac OS X/.test(ua)) return { os: 'Mac', seluler: false };
  if (/Linux/.test(ua)) return { os: 'Linux', seluler: false };
  return { os: '', seluler: false };
}

const BROWSER = [
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/Instagram/, 'Instagram'],
  [/\bLine\//, 'LINE'],
  [/EdgA?\/|EdgiOS\/|Edg\//, 'Edge'],
  [/OPR\/|OPiOS\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/UCBrowser\//, 'UC Browser'],
  [/MiuiBrowser\//, 'Mi Browser'],
  [/HeyTapBrowser\//, 'HeyTap Browser'],
  [/YaBrowser\//, 'Yandex'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/;\s?wv\)/, 'Aplikasi (WebView)'],
  [/CriOS\/|Chrome\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

/** @returns {{perangkat: string, seluler: boolean, lokasi: string}} */
export function kenali(req) {
  const ua = String(req.get('user-agent') || '').slice(0, 512);
  const { os, model, seluler } = sistem(ua, req);
  const browser = BROWSER.find(([pola]) => pola.test(ua))?.[1] || '';
  let perangkat = [browser, os].filter(Boolean).join(' di ') || 'Perangkat tidak dikenal';
  if (model) perangkat += ` (${model})`;
  return { perangkat: perangkat.slice(0, 100), seluler, lokasi: lokasi(req) };
}

let namaNegara;
try {
  namaNegara = new Intl.DisplayNames(['id'], { type: 'region' });
} catch {
  namaNegara = null;
}

/** "Makassar, Indonesia" dari header geolokasi Vercel; selain di Vercel kosong (header-nya bisa dipalsukan). */
function lokasi(req) {
  if (!VERCEL) return '';
  let kota = String(req.get('x-vercel-ip-city') || '');
  try {
    kota = decodeURIComponent(kota);
  } catch {}
  const kode = String(req.get('x-vercel-ip-country') || '').toUpperCase();
  let negara = kode;
  try {
    if (/^[A-Z]{2}$/.test(kode)) negara = namaNegara?.of(kode) || kode;
  } catch {}
  return [kota, negara].filter(Boolean).join(', ').slice(0, 80);
}
