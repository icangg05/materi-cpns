// Helper yang dipakai template (lewat `h.` di file .eta) dan route: format teks, struktur kisi-kisi,
// ikon, aksen warna, tautan referensi, jadwal, dan alamat halaman.
import { ZONA_WAKTU } from './config.js';

// ---------- Teks ----------
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape HTML. null/undefined → string kosong. Juga dipakai Eta untuk setiap <%= %>. */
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

// ---------- Id judul bagian (h2/h3) ----------
function idUnik(text, ctx) {
  const base = `h-${slugify(text) || 'bagian'}`;
  let id = base;
  let i = 2;
  while (ctx.ids.has(id)) id = `${base}-${i++}`;
  ctx.ids.add(id);
  return id;
}

/**
 * Beri id unik ke setiap blok heading sebelum dirender, supaya daftar bagian (h2) sudah diketahui
 * saat sidebar dirender, padahal sidebar muncul lebih dulu daripada isi materi.
 * @returns {{ids: Set<string>, peta: Map<object,string>, headings: Array<{id:string,text:string}>}}
 */
export function petaJudul(blocks) {
  const ctx = { ids: new Set(), peta: new Map(), headings: [] };
  const jalan = (bs) => {
    for (const b of bs || []) {
      if (b?.type === 'heading') {
        const id = idUnik(b.text, ctx);
        ctx.peta.set(b, id);
        if ((b.level || 2) <= 2) ctx.headings.push({ id, text: b.text });
      } else if (b?.type === 'media' || b?.type === 'callout') {
        jalan(b.content);
      }
    }
  };
  jalan(blocks);
  return ctx;
}

/** Id heading: dari petaJudul bila ada, selain itu dibuat (mis. heading di dalam pembahasan soal). */
export function idJudul(b, ctx) {
  return ctx.peta?.get(b) ?? idUnik(b.text, ctx);
}

/** Path gambar di JSON ("materi/gambar/...") → absolut, karena alamat halaman kini bertingkat. */
export function srcGambar(src) {
  const s = String(src || '');
  return /^(https?:)?\/\//.test(s) || s.startsWith('/') ? s : `/${s}`;
}

// ---------- Data ----------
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
 * yang `topik`-nya sama, mis. Pancasila → poin 4 (4 konsensus kebangsaan). Bab tidak bernomor:
 * tampilan menunjukkan induknya lewat garis cabang/jorokan di bawah poin. Bab yang topiknya
 * tidak ada di kisi-kisi masuk `lain`.
 *
 * Poin `tunggal`: materinya hanya satu bab yang judulnya sama dengan nama poin (mis. poin 1
 * Nasionalisme → bab Nasionalisme). Tampilan menaruh subbabnya langsung di bawah poin, tanpa
 * baris bab yang mengulang nama poin. Begitu poin punya bab kedua, baris bab muncul lagi.
 */
export function strukturKisi(subtes, materi) {
  const semua = materi?.bab || [];
  const sama = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  const poin = subtes.topik.map((topik, i) => ({ topik, no: i + 1, tunggal: false, bab: [] }));
  for (const p of poin) {
    const daftar = semua.filter((b) => b.topik === p.topik.id);
    p.tunggal = daftar.length === 1 && sama(daftar[0].judul, p.topik.nama);
    p.bab = daftar.map((bab) => ({ bab, poin: p }));
  }
  const lain = semua
    .filter((b) => !poin.some((p) => p.topik.id === b.topik))
    .map((bab) => ({ bab, poin: null }));
  const urutan = [...poin.flatMap((p) => p.bab), ...lain];
  const peta = new Map(urutan.map((e) => [e.bab, e]));
  return { poin, lain, urutan, info: (bab) => peta.get(bab) };
}

// ---------- Alamat halaman ----------
const enc = encodeURIComponent;
export const url = {
  beranda: () => '/',
  subtes: (id) => `/subtes/${enc(id)}`,
  subbab: (id, bab, sub) => `/subtes/${enc(id)}/${enc(bab)}/${enc(sub)}`,
  bab: (id, bab) => `/subtes/${enc(id)}#bab-${enc(bab)}`,
  poin: (id, topik) => `/subtes/${enc(id)}#poin-${enc(topik)}`,
};

// ---------- Aksen warna per subtes (nama kelas ditulis lengkap agar terbaca Tailwind) ----------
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
  // Isi halaman: baris teks berbeda panjang (daftar bagian), beda dengan ikon `daftar` (Daftar Materi)
  isiHalaman: (c) => svg('<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>', c),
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
  unduh: (c) => svg('<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>', c),
  gembok: (c) => svg('<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', c),
  hp: (c) => svg('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>', c),
  laptop: (c) => svg('<rect x="4" y="4" width="16" height="12" rx="1"/><path d="M2 20h20"/>', c),
  lokasi: (c) => svg('<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>', c),
};

// ---------- Ikon merek untuk tautan referensi (warna asli, bukan currentColor) ----------
/** Ikon YouTube. `putih`: badan putih + segitiga dilubangi, untuk di atas tombol merah. */
export function ikonYouTube(cls = 'h-5 w-7', { putih = false } = {}) {
  const badan = 'M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z';
  const segitiga = 'M11.2 14.3 18.5 10 11.2 5.7Z';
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
 * `video`: tandai tautan Drive sebagai video (tidak terlihat dari URL-nya).
 */
export function infoTautan(alamat, { video = false } = {}) {
  let u;
  try {
    u = new URL(alamat);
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
    if (video) return { jenis: 'drive', sumber: 'Google Drive', ket: 'Video Google Drive', aksi: 'Tonton di Google Drive' };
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

// ---------- Waktu (riwayat masuk) ----------
// Teks cadangan dalam WIB; di browser, app.js menggantinya dengan waktu lokal (<time data-waktu data-format>)
const FORMAT_WAKTU = new Intl.DateTimeFormat('id-ID', {
  timeZone: ZONA_WAKTU, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
});
const FORMAT_JAM = new Intl.DateTimeFormat('id-ID', { timeZone: ZONA_WAKTU, hour: '2-digit', minute: '2-digit' });
const FORMAT_TANGGAL = new Intl.DateTimeFormat('id-ID', { timeZone: ZONA_WAKTU, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
/** "Kam, 3 Des 2026, 14.15 WIB" */
export const formatWaktu = (ms) => `${FORMAT_WAKTU.format(ms)} WIB`;
/** "14.15" */
export const formatJam = (ms) => FORMAT_JAM.format(ms);
/** "Kam, 3 Des 2026" */
export const formatTanggal = (ms) => FORMAT_TANGGAL.format(ms);

// ---------- Jadwal ----------
// Tanggal disimpan sebagai Date UTC tengah malam ("2027-02-02" → 2027-02-02T00:00Z), jadi
// selisih hari dan format tanggal tidak bergeser oleh zona waktu server.
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_MS = 86400000;

const tanggal = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};
/** Tanggal hari ini (YYYY-MM-DD) menurut ZONA_WAKTU. */
export const hariIniISO = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_WAKTU, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());

const dd = (d) => String(d.getUTCDate()).padStart(2, '0');
export const tgl = (d, tahun = true) => `${dd(d)} ${BULAN[d.getUTCMonth()]}${tahun ? ` ${d.getUTCFullYear()}` : ''}`;

/**
 * Rentang tanggal gaya pengumuman: "05 s.d. 08 Januari 2027", "27 November 2026 s.d. 04 Januari 2027".
 * `utuh` membungkus tiap potongan yang tidak boleh terpotong baris (dipakai sel tabel yang sempit).
 */
export function rentang(a, b, utuh = (t) => t) {
  if (+a === +b) return utuh(tgl(a));
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${utuh(tgl(a))} s.d. ${utuh(tgl(b))}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${utuh(tgl(a, false))} s.d. ${utuh(tgl(b))}`;
  return `${utuh(`${dd(a)} s.d.`)} ${utuh(tgl(b))}`;
}

/** Kegiatan dengan tanggal & status (selesai | berlangsung | nanti) per hari ini. */
export function siapkanJadwal(data, kiniISO = hariIniISO()) {
  const kini = tanggal(kiniISO);
  const kegiatan = (data?.kegiatan || []).map((k) => {
    const awal = tanggal(k.mulai);
    const akhir = tanggal(k.selesai);
    const status = kini > akhir ? 'selesai' : kini >= awal ? 'berlangsung' : 'nanti';
    return { ...k, awal, akhir, status };
  });
  const skd = kegiatan.find((k) => k.no === data?.skd) || null;
  const info = skd ? { ...skd, hari: Math.round((skd.awal - kini) / HARI_MS) } : null;
  return { kegiatan, skd, info };
}

/** Isi kartu hitung mundur SKD. Koreksi ke tanggal lokal ada di public/assets/js/app.js. */
export function teksHitungMundur(info) {
  if (info.status === 'nanti' && info.hari > 0) {
    return { angka: String(info.hari), judul: 'hari menuju SKD', ket: `Pelaksanaan SKD mulai ${tgl(info.awal)}` };
  }
  if (info.status !== 'selesai') {
    return { angka: null, judul: 'SKD sedang berlangsung', ket: `Pelaksanaan SKD s.d. ${tgl(info.akhir)}` };
  }
  return { angka: null, judul: 'SKD sudah selesai', ket: 'Lihat tahap seleksi berikutnya' };
}
