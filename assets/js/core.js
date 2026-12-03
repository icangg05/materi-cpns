// Utilitas bersama: fetch data, format teks, ikon, header/footer, kisi-kisi, modal.

// ---------- Teks ----------
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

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

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------- Data ----------
/** Error dengan `jenis` (jaringan | http | json), agar renderError bisa memberi saran yang tepat. */
const galat = (pesan, jenis, status) => Object.assign(new Error(pesan), { jenis, status });

export async function fetchJSON(path) {
  let res;
  try {
    res = await fetch(path, { cache: 'no-cache' });
  } catch (e) {
    throw galat(`Tidak bisa memuat ${path}. Jalankan situs lewat server lokal (lihat README).`, 'jaringan');
  }
  if (!res.ok) throw galat(`Gagal memuat ${path} (HTTP ${res.status}).`, 'http', res.status);
  try {
    return await res.json();
  } catch (e) {
    throw galat(`Format JSON di ${path} tidak valid: ${e.message}`, 'json');
  }
}

/** Saran untuk pengguna sesuai penyebab gagal muat. */
function saranGalat(err) {
  if (err?.jenis === 'jaringan') {
    return location.protocol === 'file:'
      ? 'Situs ini perlu dibuka lewat server lokal, bukan langsung dari file. Lihat README.'
      : 'Periksa koneksi internet, lalu coba lagi.';
  }
  if (err?.jenis === 'http') {
    return err.status === 404
      ? 'File materinya tidak ditemukan di server. Kalau tetap gagal setelah dicoba lagi, file materinya perlu diperiksa.'
      : `Server sedang bermasalah (kode ${err.status}). Coba lagi sebentar lagi.`;
  }
  if (err?.jenis === 'json') return 'Isi file materinya rusak sehingga tidak bisa ditampilkan. File materinya perlu diperbaiki dulu.';
  return 'Terjadi kesalahan saat menampilkan materi. Coba muat ulang halaman.';
}

export const totalSoal = (subtes) => subtes.topik.reduce((n, t) => n + (Number(t.jumlah) || 0), 0);

export const adaIsi = (sub) => (sub.konten?.length || 0) > 0 || (sub.soal?.length || 0) > 0;

/** Ringkasan materi: jumlah subbab, yang sudah berisi, dan total latihan soal. */
export function statsMateri(materi) {
  const subs = (materi?.bab || []).flatMap((b) => b.subbab || []);
  return {
    subbab: subs.length,
    tersedia: subs.filter(adaIsi).length,
    soal: subs.reduce((n, s) => n + (s.soal?.length || 0), 0),
  };
}

/**
 * Susun materi mengikuti kisi-kisi. Tiap poin kisi-kisi (urutan di kisi-kisi.json) membawa bab
 * yang `topik`-nya sama, dan bab diberi nomor "<poin>.<urutan>": Pancasila = 4.1, materi pertama
 * poin 4 (4 konsensus kebangsaan). Bab yang topiknya tidak ada di kisi-kisi masuk `lain`.
 *
 * Poin `tunggal`: materinya hanya satu bab yang judulnya sama dengan nama poin (mis. poin 1
 * Nasionalisme → bab Nasionalisme). Bab itu tidak diberi nomor "1.1"; tampilan menaruh
 * subbabnya langsung di bawah poin. Begitu poin punya bab kedua, nomor muncul lagi.
 * @returns {{
 *   poin: Array<{topik: object, no: number, tunggal: boolean, bab: Array<{bab, kode, poin}>}>,
 *   lain: Array<{bab, kode, poin}>,
 *   urutan: Array<{bab, kode, poin}>,
 *   info: (bab: object) => ({bab, kode, poin}|undefined),
 * }}
 */
export function strukturKisi(subtes, materi) {
  const semua = materi?.bab || [];
  const sama = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const poin = subtes.topik.map((topik, i) => ({ topik, no: i + 1, tunggal: false, bab: [] }));
  for (const p of poin) {
    const daftar = semua.filter((b) => b.topik === p.topik.id);
    p.tunggal = daftar.length === 1 && sama(daftar[0].judul, p.topik.nama);
    p.bab = daftar.map((bab, j) => ({ bab, kode: p.tunggal ? '' : `${p.no}.${j + 1}`, poin: p }));
  }
  const lain = semua
    .filter((b) => !poin.some((p) => p.topik.id === b.topik))
    .map((bab) => ({ bab, kode: '', poin: null }));
  const urutan = [...poin.flatMap((p) => p.bab), ...lain];
  const peta = new Map(urutan.map((e) => [e.bab, e]));
  return { poin, lain, urutan, info: (bab) => peta.get(bab) };
}

// ---------- Aksen warna per subtes (nama kelas ditulis lengkap) ----------
export const AKSEN = {
  twk: {
    badge: 'bg-korpri-700 text-white',
    soft: 'bg-korpri-50 text-korpri-800 ring-korpri-200',
    bar: 'bg-korpri-500',
    garis: 'border-t-korpri-600',
    teks: 'text-korpri-700',
    tombol: 'bg-korpri-700 text-white hover:bg-korpri-800',
  },
  tiu: {
    badge: 'bg-emas-500 text-korpri-950',
    soft: 'bg-emas-50 text-emas-800 ring-emas-200',
    bar: 'bg-emas-500',
    garis: 'border-t-emas-500',
    teks: 'text-emas-800',
    tombol: 'bg-emas-500 text-korpri-950 hover:bg-emas-400',
  },
  tkp: {
    badge: 'bg-khaki-500 text-korpri-950',
    soft: 'bg-khaki-50 text-khaki-800 ring-khaki-300',
    bar: 'bg-khaki-500',
    garis: 'border-t-khaki-500',
    teks: 'text-khaki-800',
    tombol: 'bg-khaki-500 text-korpri-950 hover:bg-khaki-400',
  },
};
export const aksen = (id) => AKSEN[id] || AKSEN.twk;

// ---------- Ikon (inline SVG) ----------
const svg = (d, cls = 'h-5 w-5') =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

export const ICON = {
  panahKanan: (c) => svg('<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>', c),
  panahKiri: (c) => svg('<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>', c),
  chevron: (c) => svg('<path d="m9 6 6 6-6 6"/>', c),
  chevronBawah: (c) => svg('<path d="m6 9 6 6 6-6"/>', c),
  tabel: (c) => svg('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M9 4v16"/>', c),
  buku: (c) => svg('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7"/>', c),
  daftar: (c) => svg('<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>', c),
  tutup: (c) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', c),
  cek: (c) => svg('<path d="m5 12 5 5 9-10"/>', c),
  ulang: (c) => svg('<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>', c),
  silang: (c) => svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', c),
  mata: (c) => svg('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', c),
  mataTutup: (c) => svg('<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1"/><path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>', c),
  info: (c) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>', c),
  penting: (c) => svg('<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17h.01"/>', c),
  jam: (c) => svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', c),
  keluar: (c) => svg('<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>', c),
  rumah: (c) => svg('<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>', c),
  soal: (c) => svg('<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="9"/>', c),
  video: (c) => svg('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>', c),
  luar: (c) => svg('<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/>', c),
  kalender: (c) => svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>', c),
};

// ---------- Ikon merek untuk tautan referensi (warna asli, bukan currentColor) ----------
/** Ikon YouTube. `putih`: badan putih + segitiga merah, untuk di atas tombol merah. */
export function ikonYouTube(cls = 'h-5 w-7', { putih = false } = {}) {
  const badan = 'M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z';
  const segitiga = 'M11.2 14.3 18.5 10 11.2 5.7Z';
  // Versi putih: segitiga dilubangi agar warna tombol (termasuk saat hover) tembus.
  const isi = putih
    ? `<path fill="#fff" fill-rule="evenodd" d="${badan}${segitiga}"/>`
    : `<path fill="#FF0000" d="${badan}"/><path fill="#fff" d="${segitiga}"/>`;
  return `<svg class="${cls}" viewBox="0 0 28 20" aria-hidden="true" focusable="false">${isi}</svg>`;
}

/** Ikon Google Drive (segitiga tiga warna). */
export function ikonDrive(cls = 'h-5 w-5') {
  return `<svg class="${cls}" viewBox="0 0 87.3 78" aria-hidden="true" focusable="false"><path fill="#0066da" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25 29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44A9.06 9.06 0 0 0 0 53h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5z"/><path fill="#00832d" d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z"/></svg>`;
}

/**
 * Kenali sumber tautan referensi agar tombolnya bisa memakai gaya sumbernya.
 * @returns {{jenis:'youtube'|'drive'|'lain', sumber:string, ket:string, aksi:string, idVideo?:string}}
 */
export function infoTautan(url) {
  let u;
  try {
    u = new URL(url);
  } catch {
    return { jenis: 'lain', sumber: '', ket: 'Tautan', aksi: 'Buka tautan' };
  }
  const host = u.hostname.replace(/^(www|m)\./, '');
  if (/(^|\.)youtube\.com$|^youtu\.be$|^youtube-nocookie\.com$/.test(host)) {
    const jalur = u.pathname.split('/').filter(Boolean);
    const kandidat = host === 'youtu.be' ? jalur[0] : u.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(jalur[0]) ? jalur[1] : '');
    const idVideo = /^[\w-]{11}$/.test(kandidat || '') ? kandidat : undefined;
    return { jenis: 'youtube', sumber: 'YouTube', ket: idVideo ? 'Video YouTube' : 'YouTube', aksi: 'Tonton di YouTube', idVideo };
  }
  if (host === 'drive.google.com' || host === 'docs.google.com') {
    const p = u.pathname;
    const ket = /\/folders\//.test(p) ? 'Folder Google Drive'
      : /^\/document\//.test(p) ? 'Google Dokumen'
      : /^\/spreadsheets\//.test(p) ? 'Google Spreadsheet'
      : /^\/presentation\//.test(p) ? 'Google Slide'
      : /^\/forms\//.test(p) ? 'Google Formulir'
      : 'File Google Drive';
    return { jenis: 'drive', sumber: 'Google Drive', ket, aksi: 'Buka di Google Drive' };
  }
  return { jenis: 'lain', sumber: host, ket: host, aksi: 'Buka tautan' };
}

// ---------- Header & footer ----------
const NAV = [
  { id: 'twk', label: 'TWK' },
  { id: 'tiu', label: 'TIU' },
  { id: 'tkp', label: 'TKP' },
];

function navLink(item, aktif) {
  const href = item.id === 'beranda' ? 'index.html' : `subtes.html?id=${item.id}`;
  const on = item.id === aktif;
  const base = 'rounded px-3 py-2 text-sm font-bold transition';
  const state = on
    ? 'bg-korpri-700 text-white shadow-sm'
    : 'text-slate-700 hover:bg-korpri-50 hover:text-korpri-800';
  return `<a href="${href}" class="${base} ${state}"${on ? ' aria-current="page"' : ''}>${item.label}</a>`;
}

function menuPengguna() {
  const u = window.cpnsAuth?.user;
  if (!u) return '';
  const info = u.ingat ? 'Perangkat ini diingat' : 'Hanya untuk sesi tab ini';
  return `
    <details class="relative" id="menu-pengguna">
      <summary class="flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded px-1.5 py-1 hover:bg-slate-100 [&::-webkit-details-marker]:hidden" aria-label="Menu akun ${esc(u.nama)}">
        <span class="grid h-9 w-9 place-items-center rounded bg-emas-100 text-sm font-extrabold text-emas-800 ring-1 ring-emas-300">${esc(u.nama.charAt(0))}</span>
        <span class="hidden text-sm font-semibold text-slate-700 lg:block">${esc(u.nama)}</span>
        ${ICON.chevronBawah('hidden h-4 w-4 text-slate-400 lg:block')}
      </summary>
      <div class="absolute right-0 top-full z-50 mt-2 w-64 rounded border border-slate-200 bg-white p-4 shadow-xl">
        <p class="text-xs font-semibold uppercase tracking-wide text-slate-600">Masuk sebagai</p>
        <p class="mt-0.5 text-base font-bold text-slate-900">${esc(u.nama)}</p>
        <p class="mt-2 flex items-center gap-1.5 text-xs text-slate-600">${ICON.jam('h-3.5 w-3.5')} ${esc(info)}</p>
        <button type="button" data-aksi="keluar" class="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300">
          ${ICON.keluar('h-4 w-4')} Keluar
        </button>
      </div>
    </details>`;
}

/**
 * @param {object} o
 * @param {string} o.aktif  'beranda' | 'twk' | 'tiu' | 'tkp'
 * @param {Function} [o.onKisi]  jika ada, tombol Kisi-Kisi membuka modal; jika tidak, menuju #kisi-kisi
 * @param {Function} [o.onDaftar]  jika ada, tombol "Daftar Materi" (di bawah lg) membuka drawer;
 *   tombol Kisi-Kisi lalu hanya tampil mulai md agar header HP tetap lega
 * @param {boolean} [o.kisi=true]  false = tanpa tombol Kisi-Kisi (beranda punya kartunya sendiri)
 */
export function renderHeader({ aktif = 'beranda', onKisi, onDaftar, kisi: tampilKisi = true } = {}) {
  const el = document.getElementById('site-header');
  if (!el) return;
  const kisiCls = `${onDaftar ? 'hidden md:inline-flex' : 'inline-flex'} min-h-[44px] items-center gap-2 rounded border border-emas-300 bg-emas-50 px-3 py-2 text-sm font-bold text-emas-800 transition hover:bg-emas-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emas-400`;
  const kisiInner = `${ICON.tabel('h-4 w-4')}<span>Kisi-Kisi</span>`;
  const kisi = !tampilKisi
    ? ''
    : onKisi
      ? `<button type="button" data-aksi="kisi" class="${kisiCls}" aria-haspopup="dialog">${kisiInner}</button>`
      : `<a href="index.html#kisi-kisi" class="${kisiCls}">${kisiInner}</a>`;
  const daftar = onDaftar
    ? `<button type="button" data-aksi="daftar" class="inline-flex min-h-[44px] items-center gap-2 rounded border border-korpri-200 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 transition hover:bg-korpri-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400 lg:hidden" aria-haspopup="dialog">${ICON.daftar('h-4 w-4')}<span>Daftar Materi</span></button>`
    : '';

  el.innerHTML = `
    <div class="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
      <a href="index.html" class="mr-auto flex items-center gap-2.5 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Materi SKD CPNS 2026 — Beranda">
        <img src="assets/img/logo-pns.webp" alt="" width="44" height="44" class="h-11 w-11 shrink-0">
        <span class="leading-tight">
          <span class="block text-base font-extrabold text-korpri-900">Materi SKD</span>
          <span class="block text-xs font-bold tracking-wide text-emas-800">CPNS 2026</span>
        </span>
      </a>
      <nav aria-label="Subtes" class="hidden items-center gap-1 md:flex">
        ${navLink({ id: 'beranda', label: 'Beranda' }, aktif)}
        ${NAV.map((n) => navLink(n, aktif)).join('')}
      </nav>
      <span class="mx-1 hidden h-6 w-px bg-slate-200 md:block" aria-hidden="true"></span>
      ${daftar}
      ${kisi}
      ${menuPengguna()}
    </div>`;

  // Di HP tidak ada baris nav subtes terpisah: beranda sudah berupa pilihan subtes, dan di
  // halaman materi ruang layar dipakai untuk membaca. Pindah subtes lewat logo / breadcrumb.

  el.querySelector('[data-aksi="kisi"]')?.addEventListener('click', () => onKisi());
  el.querySelector('[data-aksi="daftar"]')?.addEventListener('click', () => onDaftar());
  el.querySelector('[data-aksi="keluar"]')?.addEventListener('click', () => window.cpnsAuth?.keluar());

  // Tutup menu akun saat klik di luar / tekan Esc
  const menu = el.querySelector('#menu-pengguna');
  if (menu) {
    document.addEventListener('click', (e) => {
      if (menu.open && !menu.contains(e.target)) menu.open = false;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menu.open) {
        menu.open = false;
        menu.querySelector('summary').focus();
      }
    });
  }
}

export function renderFooter() {
  const el = document.getElementById('site-footer');
  if (!el) return;
  el.innerHTML = `
    <div class="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-slate-600 sm:px-6">
      <p><span class="font-bold text-korpri-800">Materi SKD CPNS 2026</span> · Dikembangkan oleh <span class="font-semibold text-slate-800">Ilmi Faizan</span></p>
    </div>`;
}

/**
 * Pesan gagal memuat, dalam bahasa pengguna, dengan tombol Coba lagi.
 * (Petunjuk server lokal untuk file:// sudah tampil di banner #peringatan-file.)
 */
export function renderError(el, err, { judul = 'Materi gagal dimuat' } = {}) {
  el.innerHTML = `
    <div class="mx-auto max-w-xl rounded border border-red-200 bg-red-50 p-5 text-red-900 sm:p-6" role="alert">
      <p class="flex items-center gap-2 text-lg font-bold">${ICON.penting('h-5 w-5 shrink-0')} ${esc(judul)}</p>
      <p class="mt-1">${esc(saranGalat(err))}</p>
      <button type="button" data-aksi="coba-lagi" class="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded bg-red-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300">Coba lagi</button>
      <details class="mt-4 text-sm text-red-800">
        <summary class="cursor-pointer font-semibold">Detail teknis</summary>
        <p class="mt-1 break-words">${esc(err?.message || err)}</p>
      </details>
    </div>`;
  el.querySelector('[data-aksi="coba-lagi"]').addEventListener('click', () => location.reload());
}

// ---------- Kisi-kisi ----------
/**
 * Render kisi-kisi satu subtes sebagai daftar poin bernomor. Poin yang sudah punya materi bisa
 * dibuka-tutup (<details>) untuk melihat daftar isinya: bab bernomor (mis. 4.1 Pancasila) beserta
 * subbab dan jumlah latihan soalnya. Poin tanpa materi tampil sebagai baris biasa.
 * @param {object} subtes  entri dari kisi-kisi.json
 * @param {object} [o]
 * @param {object} [o.materi]  isi materi/<subtes>.json; kosong = belum dimuat (tanpa daftar isi)
 * @param {string} [o.aktif]   "<bab>/<subbab>" yang sedang dibaca, ditandai di daftar isi
 */
export function renderKisiSubtes(subtes, { materi = null, aktif = '' } = {}) {
  const a = aksen(subtes.id);
  const total = totalSoal(subtes);
  const st = strukturKisi(subtes, materi);
  // Label "Segera hadir" per poin baru berarti bila subtes ini sudah mulai punya materi
  const sudahMulai = st.urutan.length > 0;
  const href = (h) => `subtes.html?id=${subtes.id}#${h}`;
  const nBuka = st.poin.filter((p) => p.bab.length).length;

  const jumlah = (t) =>
    `<span class="shrink-0 pt-px font-bold tabular-nums ${a.teks}"><span aria-hidden="true">±</span><span class="sr-only">sekitar </span>${t.jumlah}<span class="sr-only"> soal</span></span>`;
  const nomor = (p, ada) =>
    `<span class="grid h-7 w-7 shrink-0 place-items-center rounded text-sm font-extrabold tabular-nums ${ada ? 'bg-korpri-700 text-emas-300' : 'bg-slate-100 text-slate-600'}" aria-hidden="true">${p.no}</span>`;
  const keterangan = (p) => `
    <span class="block font-semibold leading-snug text-slate-900"><span class="sr-only">Poin ${p.no}: </span>${esc(p.topik.nama)}</span>
    <span class="mt-0.5 block text-sm leading-snug text-slate-600">${p.topik.bentuk.map(esc).join('; ')}</span>`;

  const barisSub = (bab, s) => {
    const kunci = `${bab.id}/${s.id}`;
    const on = kunci === aktif;
    const isi = adaIsi(s);
    const n = s.soal?.length || 0;
    const lencana = !isi
      ? '<span class="shrink-0 text-xs text-slate-600">Segera hadir</span>'
      : n
        ? `<span class="shrink-0 text-xs tabular-nums text-slate-600">${n} soal</span>`
        : '';
    return `
      <li>
        <a href="${href(kunci)}" class="flex min-h-[48px] items-center gap-2 rounded px-2.5 py-1.5 transition hover:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400 ${on ? 'bg-white ring-1 ring-korpri-200' : ''}" ${on ? 'aria-current="page"' : ''}>
          <span class="min-w-0 flex-1">
            <span class="block text-sm font-semibold leading-snug ${on ? 'text-korpri-800' : isi ? 'text-slate-900' : 'text-slate-600'}">${esc(s.judul)}${on ? '<span class="sr-only"> (sedang dibaca)</span>' : ''}</span>
            ${s.subjudul ? `<span class="block truncate text-xs leading-snug text-slate-600">${esc(s.subjudul)}</span>` : ''}
          </span>
          ${lencana}
        </a>
      </li>`;
  };

  const daftarSub = (bab) => (bab.subbab || []).map((s) => barisSub(bab, s)).join('');
  const daftarIsi = (p) => {
    // Poin tunggal: subbab langsung di bawah poin, tanpa baris "1.1 Nasionalisme" yang mengulang nama poin
    if (p.tunggal) return `<ul role="list" class="space-y-0.5">${daftarSub(p.bab[0].bab)}</ul>`;
    return p.bab
      .map(
        ({ bab, kode }) => `
        <div>
          <a href="${href(bab.id)}" class="inline-flex min-h-[44px] items-center gap-2 rounded px-2.5 font-bold text-korpri-900 underline-offset-4 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400">
            <span class="tabular-nums text-korpri-600">${kode}</span> ${esc(bab.judul)}
          </a>
          <ul role="list" class="ml-2.5 space-y-0.5 border-l border-slate-200 pl-1.5">${daftarSub(bab)}</ul>
        </div>`,
      )
      .join('');
  };

  const baris = st.poin
    .map((p) => {
      if (!p.bab.length) {
        return `
        <li class="flex items-start gap-3 px-3 py-3 sm:px-4">
          ${nomor(p, false)}
          <span class="min-w-0 flex-1">
            ${keterangan(p)}
            ${sudahMulai ? '<span class="mt-1.5 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Materi segera hadir</span>' : ''}
          </span>
          ${jumlah(p.topik)}
          <span class="w-5 shrink-0" aria-hidden="true"></span>
        </li>`;
      }
      const s = statsMateri({ bab: p.bab.map((e) => e.bab) });
      const status = s.tersedia
        ? `${s.tersedia === s.subbab ? `${s.subbab} subbab` : `${s.tersedia} dari ${s.subbab} subbab`}${s.soal ? ` · ${s.soal} latihan soal` : ''}`
        : 'Materi segera hadir';
      return `
        <li class="scroll-mt-3" data-topik="${esc(p.topik.id)}">
          <details class="kisi-poin group">
            <summary class="flex cursor-pointer items-start gap-3 px-3 py-3 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:px-4">
              ${nomor(p, true)}
              <span class="min-w-0 flex-1">
                ${keterangan(p)}
                <span class="mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${s.tersedia ? 'text-korpri-700' : 'text-slate-600'}">${ICON.buku('h-3.5 w-3.5 shrink-0')} ${status}</span>
              </span>
              ${jumlah(p.topik)}
              ${ICON.chevronBawah('h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180')}
            </summary>
            <div class="space-y-2 border-t border-slate-100 bg-slate-50 px-2 py-2 sm:pl-12 sm:pr-3">${daftarIsi(p)}</div>
          </details>
        </li>`;
    })
    .join('');

  const petunjuk = nBuka
    ? `
    <div class="mb-2 flex items-center justify-between gap-3">
      <p class="text-sm text-slate-600">Ketuk poin untuk melihat daftar materinya.</p>
      ${nBuka > 1 ? '<button type="button" data-aksi="kisi-semua" class="inline-flex min-h-[44px] shrink-0 items-center rounded px-2 text-sm font-bold text-korpri-700 transition hover:bg-korpri-50 hover:text-korpri-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400">Buka semua</button>' : ''}
    </div>`
    : '';

  return `${petunjuk}
    <div class="overflow-hidden rounded border border-slate-200 bg-white">
      <div class="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-600 sm:px-4" aria-hidden="true">
        <span class="flex-1">Poin kisi-kisi ${esc(subtes.kode)}</span><span>Perkiraan</span><span class="w-5 shrink-0"></span>
      </div>
      <ol role="list" class="divide-y divide-slate-100" aria-label="Kisi-kisi ${esc(subtes.kode)}: ${total} soal; jumlah per poin adalah perkiraan">${baris}</ol>
      <div class="flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-900 sm:px-4">
        <span class="flex-1">Jumlah</span><span class="tabular-nums">${total}</span><span class="w-5 shrink-0" aria-hidden="true"></span>
      </div>
    </div>`;
}

/** Samakan label tombol "Buka semua / Tutup semua" dengan keadaan poin kisi-kisi di `root`. */
function sinkronTombolKisi(root) {
  const btn = root.querySelector('[data-aksi="kisi-semua"]');
  if (!btn) return;
  const semua = [...root.querySelectorAll('details.kisi-poin')];
  btn.textContent = semua.length && semua.every((d) => d.open) ? 'Tutup semua' : 'Buka semua';
}

/** Pasang perilaku tombol "Buka semua" dan sinkron labelnya, untuk wadah hasil renderKisiSubtes(). */
export function bindKisi(root) {
  root.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-aksi="kisi-semua"]');
    if (!btn) return;
    const semua = [...root.querySelectorAll('details.kisi-poin')];
    const buka = !semua.every((d) => d.open);
    semua.forEach((d) => (d.open = buka));
    sinkronTombolKisi(root);
  });
  // Event toggle tidak menggelembung; tangkap di fase capture
  root.addEventListener('toggle', () => sinkronTombolKisi(root), true);
}

// ---------- Dialog + riwayat browser ----------
let nomorDialog = 0;

/**
 * Hubungkan <dialog> dengan riwayat browser. Membuka dialog menambah satu entri riwayat,
 * sehingga tombol/gestur Kembali (HP maupun browser) menutup dialog, bukan meninggalkan halaman.
 * Menutup dari dalam (tombol Tutup, Esc, klik latar) membuang entri itu lagi.
 * Tautan di dalam dialog menunggu entri dialog dibuang dulu baru berpindah, jadi Kembali dari
 * halaman tujuan langsung ke halaman semula tanpa mampir ke "dialog yang sudah tertutup".
 * @returns {{ buka: () => void, tutup: () => Promise<void> }}
 *   `tutup` selesai setelah entri riwayat dibuang (tunggu dulu sebelum menggulir halaman).
 */
export function dialogBerriwayat(dlg) {
  const token = `dialog-${++nomorDialog}`;
  let aktif = false; // entri riwayat milik dialog ini masih ada
  let menunggu = null; // dipanggil setelah history.back() dari kita sendiri selesai
  let modeGulir = 'auto';

  function selesaikan() {
    // Kembalikan mode gulir entri halaman (dimatikan saat dialog dibuka, lihat buka())
    history.scrollRestoration = modeGulir;
    const lalu = menunggu;
    menunggu = null;
    lalu?.();
  }

  // Mundur satu langkah untuk membuang entri dialog
  function buang(lalu = () => {}) {
    aktif = false;
    menunggu = lalu;
    setTimeout(() => menunggu === lalu && selesaikan(), 1000); // cadangan bila popstate tak datang
    history.back();
  }

  window.addEventListener('popstate', (e) => {
    if (e.state?.dialog === token) return;
    if (menunggu) {
      selesaikan();
    } else if (aktif) {
      // Pengguna menekan Kembali saat dialog terbuka
      aktif = false;
      history.scrollRestoration = modeGulir;
      if (dlg.open) dlg.close();
    }
  });

  dlg.addEventListener('close', () => aktif && buang());

  // ---- Animasi tutup ----
  // Semua jalan menutup (tombol Tutup, Esc, klik latar, tombol Kembali, tautan) memanggil
  // dlg.close(); versi ini memberi kelas .menutup dulu (lihat styles.css), lalu benar-benar
  // menutup dialog setelah animasinya selesai.
  const tutupAsli = HTMLDialogElement.prototype.close;
  const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)');
  let menutup = null; // Promise selama animasi tutup berjalan

  function tutupBeranimasi(nilai) {
    if (!dlg.open) return Promise.resolve();
    if (menutup) return menutup;
    if (kurangiGerak.matches) {
      tutupAsli.call(dlg, nilai);
      return Promise.resolve();
    }
    menutup = new Promise((selesai) => {
      let beres = false;
      const akhiri = () => {
        if (beres) return;
        beres = true;
        dlg.removeEventListener('animationend', saatAkhir);
        dlg.classList.remove('menutup');
        menutup = null;
        if (dlg.open) tutupAsli.call(dlg, nilai);
        selesai();
      };
      // Hanya animasi dialog itu sendiri (bukan ::backdrop atau elemen di dalamnya)
      const saatAkhir = (e) => e.target === dlg && !e.pseudoElement && akhiri();
      dlg.addEventListener('animationend', saatAkhir);
      setTimeout(akhiri, 400); // cadangan bila animationend tidak datang
      dlg.classList.add('menutup');
    });
    return menutup;
  }

  dlg.close = (nilai) => {
    tutupBeranimasi(nilai);
  };
  // Esc: tahan penutupan bawaan agar ikut beranimasi
  dlg.addEventListener('cancel', (e) => {
    e.preventDefault();
    tutupBeranimasi();
  });

  function tutup() {
    // Buang entri riwayat dulu (aktif = false), baru animasikan; selesai setelah keduanya beres
    const riwayat = new Promise((resolve) => {
      if (aktif) buang(resolve);
      else resolve();
    });
    return Promise.all([riwayat, tutupBeranimasi()]).then(() => {});
  }

  dlg.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === '_blank') return;
    e.preventDefault();
    const tujuan = a.href;
    tutup().then(() => location.assign(tujuan));
  });

  return {
    buka() {
      // Dibuka lagi saat animasi tutup belum selesai: tunggu dulu
      if (menutup) {
        menutup.then(() => this.buka());
        return;
      }
      if (dlg.open) return;
      // Entri halaman di bawah dialog tidak perlu dipulihkan posisi gulirnya saat kembali:
      // halaman tidak bergerak selama dialog terbuka, dan pemulihan bisa membatalkan gulir
      // yang baru dimulai (mis. lompat ke bagian dari drawer).
      modeGulir = history.scrollRestoration;
      history.scrollRestoration = 'manual';
      dlg.showModal();
      history.pushState({ ...(history.state || {}), dialog: token }, '');
      aktif = true;
    },
    tutup,
  };
}

// ---------- Modal kisi-kisi (layar penuh) ----------
/**
 * Membuat <dialog> kisi-kisi layar penuh dengan tab per subtes. Tiap poin kisi-kisi yang sudah
 * punya materi bisa dibuka untuk melihat daftar isinya.
 * @param {object} kisi  isi kisi-kisi.json
 * @param {object} [materiPer]  id subtes → isi materi yang sudah dimuat; subtes lain dimuat saat
 *   tabnya dipilih
 * @returns {(id?: string, o?: {topik?: string, aktif?: string}) => void} membuka modal pada tab
 *   `id`; `topik` = poin yang langsung dibuka, `aktif` = "<bab>/<subbab>" yang ditandai
 */
export function setupKisiModal(kisi, materiPer = {}) {
  const total = kisi.subtes.reduce((n, s) => n + totalSoal(s), 0);
  const dlg = document.createElement('dialog');
  dlg.id = 'kisi-dialog';
  dlg.setAttribute('aria-labelledby', 'kisi-dialog-judul');
  dlg.className = 'm-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-slate-50 p-0 text-slate-800';
  dlg.innerHTML = `
    <div class="flex h-full flex-col">
      <header class="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div class="mx-auto flex max-w-3xl items-center gap-3 px-4 pt-3 sm:px-6">
          <div class="min-w-0 flex-1">
            <h2 id="kisi-dialog-judul" class="text-lg font-extrabold leading-tight text-korpri-900 sm:text-xl">${esc(kisi.judul)}</h2>
            <p class="mt-0.5 text-sm text-slate-600">${total} soal${kisi.catatan ? ` · ${esc(kisi.catatan)}` : ''}</p>
          </div>
          <button type="button" data-tutup class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup kisi-kisi">
            ${ICON.tutup('h-5 w-5')}<span class="hidden sm:inline">Tutup</span>
          </button>
        </div>
        <div role="tablist" aria-label="Pilih subtes" class="mx-auto grid max-w-3xl grid-cols-3 gap-2 px-4 py-3 sm:px-6">
          ${kisi.subtes
            .map(
              (s) => `<button type="button" role="tab" id="kisi-tab-${s.id}" aria-controls="kisi-panel" data-tab="${s.id}"
                class="kisi-tab inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400 aria-selected:border-korpri-700 aria-selected:bg-korpri-700 aria-selected:text-white">
                ${esc(s.kode)} <span class="rounded bg-black/5 px-2 py-0.5 text-xs tabular-nums">${totalSoal(s)}</span></button>`,
            )
            .join('')}
        </div>
      </header>
      <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div id="kisi-panel" role="tabpanel" tabindex="0" class="mx-auto max-w-3xl px-4 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] focus:outline-none sm:px-6 sm:py-6"></div>
      </div>
    </div>`;
  document.body.appendChild(dlg);

  const panel = dlg.querySelector('#kisi-panel');
  const tabs = [...dlg.querySelectorAll('.kisi-tab')];
  const materi = { ...materiPer };
  const dimuat = {};
  let terpilih = '';
  let aktif = '';
  bindKisi(panel);

  // Materi subtes lain belum dimuat (mis. dari halaman TWK membuka tab TIU): muat sekali,
  // lalu gambar ulang tab itu dengan daftar isinya. Gagal = tetap tampil tanpa daftar isi.
  function muat(s) {
    if (s.id in materi || dimuat[s.id]) return;
    dimuat[s.id] = fetchJSON(s.materi)
      .catch((err) => {
        console.warn(err);
        return null;
      })
      .then((m) => {
        materi[s.id] = m;
        if (terpilih === s.id) isiPanel(s, { pertahankan: true });
      });
  }

  function isiPanel(s, { pertahankan = false } = {}) {
    const a = aksen(s.id);
    const terbuka = pertahankan ? [...panel.querySelectorAll('details[open]')].map((d) => d.closest('[data-topik]')?.dataset.topik) : [];
    panel.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <h3 class="text-base font-extrabold leading-snug text-korpri-900 sm:text-lg">${esc(s.nama)}</h3>
          <p class="text-sm text-slate-600">${s.topik.length} poin kisi-kisi · ${totalSoal(s)} soal</p>
        </div>
        <a href="subtes.html?id=${s.id}" class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded px-3 py-2 text-sm font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-200 ${a.tombol}">
          Pelajari ${esc(s.kode)} ${ICON.panahKanan('h-4 w-4')}
        </a>
      </div>
      ${s.deskripsi ? `<p class="mt-2 text-sm leading-relaxed text-slate-700">${esc(s.deskripsi)}</p>` : ''}
      <div class="mt-3">
      ${renderKisiSubtes(s, { materi: materi[s.id], aktif })}</div>`;
    terbuka.forEach((id) => {
      const d = panel.querySelector(`[data-topik="${CSS.escape(id)}"] details`);
      if (d) d.open = true;
    });
    sinkronTombolKisi(panel);
  }

  function pilih(id, fokus = false) {
    const s = kisi.subtes.find((x) => x.id === id) || kisi.subtes[0];
    terpilih = s.id;
    tabs.forEach((t) => {
      const on = t.dataset.tab === s.id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && fokus) t.focus();
    });
    panel.setAttribute('aria-labelledby', `kisi-tab-${s.id}`);
    isiPanel(s);
    panel.parentElement.scrollTop = 0;
    muat(s);
  }

  tabs.forEach((t, i) => {
    t.addEventListener('click', () => pilih(t.dataset.tab));
    t.addEventListener('keydown', (e) => {
      const arah = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!arah) return;
      e.preventDefault();
      pilih(tabs[(i + arah + tabs.length) % tabs.length].dataset.tab, true);
    });
  });
  dlg.querySelectorAll('[data-tutup]').forEach((b) => b.addEventListener('click', () => dlg.close()));
  // Tombol Kembali menutup modal; tautan di dalamnya ditangani dialogBerriwayat
  const riwayat = dialogBerriwayat(dlg);

  return (id, { topik = '', aktif: kunci = '' } = {}) => {
    aktif = kunci;
    pilih(id);
    riwayat.buka();
    // Poin tertentu: buka daftar isinya dan gulir ke sana setelah dialog tampil
    const li = topik && panel.querySelector(`[data-topik="${CSS.escape(topik)}"]`);
    if (!li) return;
    // Dibuka tanpa animasi tinggi (.langsung) agar tingginya sudah penuh saat digulir
    const d = li.querySelector('details');
    d.classList.add('langsung');
    d.open = true;
    requestAnimationFrame(() => {
      // Gulir wadah isinya saja: scrollIntoView ikut menggulir <dialog> dan menyembunyikan header
      const wadah = panel.parentElement;
      wadah.scrollTop += li.getBoundingClientRect().top - wadah.getBoundingClientRect().top - 12;
      d.classList.remove('langsung');
    });
  };
}

// ---------- Kerangka muat (skeleton) ----------
// Setelah tampilan selesai dirender, simpan salinannya sebagai kerangka: markup yang sama,
// teks dibungkus balok abu-abu, warna dinetralkan. assets/js/kerangka.js memasangnya saat
// halaman yang sama dibuka lagi, jadi tata letak kerangka = tata letak tampilan akhir.
export const KUNCI_KERANGKA = 'cpns2026.kerangka';
// Naikkan bila markup tampilan berubah besar: salinan versi lama diabaikan dan dibuang
export const VERSI_KERANGKA = 5;
const MAKS_KERANGKA = 12;
const GIF_KOSONG = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function warnaLatar(gaya) {
  const m = gaya.backgroundColor.match(/[\d.]+/g);
  if (!m) return null;
  const [r, g, b, a = 1] = m.map(Number);
  if (a < 0.05) return null;
  return { r, g, b, a };
}

function salinKerangka(asal, { abu, gelap }) {
  const salin = asal.cloneNode(true);
  const A = [...asal.querySelectorAll('*')];
  const B = [...salin.querySelectorAll('*')];
  // Cukup ±1,5 layar pertama: hanya bagian itu yang terlihat selama memuat
  const batas = asal.getBoundingClientRect().top + scrollY + innerHeight * 1.5;
  const buang = [];

  A.forEach((el, i) => {
    const s = B[i];
    if (el.hasAttribute('hidden')) return buang.push(s);
    const r = el.getBoundingClientRect();
    const tampil = r.width > 0 || r.height > 0;
    if (tampil && r.top + scrollY > batas) return buang.push(s);
    if (!abu) return;
    if (el.tagName === 'IMG') {
      // Rasio gambar asli dikunci: GIF pengganti 1×1 tidak boleh mengubah tinggi kotaknya
      if (tampil) s.style.aspectRatio = `${r.width} / ${r.height}`;
      s.setAttribute('src', GIF_KOSONG);
      s.removeAttribute('srcset');
      s.removeAttribute('loading');
      s.classList.add('sk-kotak');
      return;
    }
    const w = warnaLatar(getComputedStyle(el));
    if (!w) return;
    if (w.r > 245 && w.g > 245 && w.b > 245) return; // putih / nyaris putih: biarkan
    // Elemen yang tersembunyi di lebar layar ini (mis. sidebar di HP) dianggap kecil
    s.classList.add(!tampil || (r.height <= 64 && r.width <= 420) ? 'sk-kotak' : 'sk-latar');
  });
  buang.forEach((s) => s.remove());

  if (abu) {
    const jalan = document.createTreeWalker(salin, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue.trim() && !n.parentElement.closest('.sk-kotak') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const teks = [];
    while (jalan.nextNode()) teks.push(jalan.currentNode);
    teks.forEach((n) => {
      const sp = document.createElement('span');
      sp.className = 'sk';
      n.replaceWith(sp);
      sp.appendChild(n);
    });
  }

  // Bersihkan: tanpa id/atribut aksi (hindari bentrok), tidak bisa difokus, tersembunyi dari pembaca layar
  salin.querySelectorAll('[id],[data-aksi],[aria-controls],[aria-labelledby],[for]').forEach((el) => {
    ['id', 'data-aksi', 'aria-controls', 'aria-labelledby', 'for'].forEach((a) => el.removeAttribute(a));
  });
  [...salin.children].forEach((el) => {
    if (abu) el.classList.add('kerangka', 'kerangka-abu');
    if (gelap) el.classList.add('kerangka-gelap');
    el.setAttribute('inert', '');
    el.setAttribute('aria-hidden', 'true');
  });
  return salin.innerHTML;
}

/**
 * @param {string} kunci  'beranda' | 'subtes:twk#pancasila/sila-1' | ...
 * @param {Array<{id:string, abu?:boolean, gelap?:boolean}>} bagian  wadah yang disalin
 *   (abu:false = salin apa adanya, mis. header & footer yang tidak bergantung data)
 * @param {{tanpaSidebar?:boolean}} [x]  pengaturan tata letak tambahan
 */
export function simpanKerangka(kunci, bagian, x = {}) {
  requestAnimationFrame(() =>
    setTimeout(() => {
      try {
        const isi = {};
        for (const { id, abu = true, gelap = false } of bagian) {
          const el = document.getElementById(id);
          if (el?.children.length) isi[id] = salinKerangka(el, { abu, gelap });
        }
        let data;
        try {
          data = JSON.parse(localStorage.getItem(KUNCI_KERANGKA)) || {};
        } catch {
          data = {};
        }
        if (data.v !== VERSI_KERANGKA) data = { v: VERSI_KERANGKA };
        data.item = data.item || {};
        data.item[kunci] = { t: Date.now(), isi, x };
        // Simpan beberapa tampilan terakhir saja
        const urut = Object.keys(data.item).sort((a, b) => data.item[b].t - data.item[a].t);
        urut.slice(MAKS_KERANGKA).forEach((k) => delete data.item[k]);
        localStorage.setItem(KUNCI_KERANGKA, JSON.stringify(data));
      } catch (e) {
        // Kuota penuh / mode privat: kerangka bawaan tetap dipakai
        console.warn('Kerangka tidak tersimpan', e);
      }
    }, 0),
  );
}
