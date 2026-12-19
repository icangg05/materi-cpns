// Pengambilan data dari server (/data/...) untuk loader React Router. Hasilnya disimpan di memori
// selama aplikasi terbuka, jadi kembali ke halaman yang pernah dibuka tidak menunggu jaringan lagi.
import { useRouteLoaderData } from 'react-router';
import { keMasuk } from './lib/sesi.js';
import { pasangRiwayat } from './lib/penyimpanan.js';
import { pasangDibaca } from './lib/dibaca.js';
import { siapkanIndeks } from './lib/cari.js';
import { muatMatematika } from './lib/matematika.js';
import { adaRumus } from '../shared/matematika.js';

/** Galat pengambilan data: `offline` (jaringan putus), `status` (kode HTTP), `detail` (pesan teknis). */
function galat(pesan, info = {}) {
  return Object.assign(new Error(pesan), info);
}

async function ambil(alamat) {
  let res;
  try {
    res = await fetch(alamat, { headers: { Accept: 'application/json' } });
  } catch {
    throw galat('Tidak ada koneksi internet.', { offline: true });
  }
  if (res.status === 401) {
    // Sesi habis atau digantikan perangkat lain; loader yang memutuskan (lihat denganSesi)
    throw galat('Sesi sudah berakhir.', { sesi: true });
  }
  const isi = await res.json().catch(() => ({}));
  if (!res.ok) throw galat(isi.pesan || 'Terjadi kesalahan saat memuat materi.', { status: res.status, detail: isi.detail });
  return isi;
}

/** Simpan janji (bukan hasil) agar permintaan yang sama tidak terkirim dua kali; gagal → dilupakan. */
function simpanJanji(peta, kunci, buat) {
  if (!peta.has(kunci)) {
    const janji = buat();
    peta.set(kunci, janji);
    janji.catch(() => peta.delete(kunci));
  }
  return peta.get(kunci);
}

/**
 * Sesi berakhir (401) saat loader berjalan → pindah ke halaman masuk dengan `lanjut` = alamat yang
 * sedang dituju (URL di bilah alamat belum berganti selama loader berjalan), halaman tidak dirender.
 */
async function denganSesi(janji, request) {
  try {
    return await janji;
  } catch (e) {
    if (!e.sesi) throw e;
    const u = new URL(request.url);
    keMasuk(u.pathname + u.search);
    return new Promise(() => {});
  }
}

const cache = new Map();

// Riwayat Mini Tryout akun yang tampil dipasang ke salinan di memori (lib/penyimpanan.js); antrean
// kirim di perangkat ini ikut digabung, kecuali saat mode pantau (yang tampil akun lain). Tanda sudah
// dibaca (lib/dibaca.js) dipasang dengan cara yang sama, dan tidak bisa diubah saat mode pantau.
const ambilAwal = () =>
  simpanJanji(cache, 'awal', () =>
    ambil('/data/awal').then((awal) => {
      pasangRiwayat(awal.pengguna?.nama, awal.riwayat, { antrean: !awal.pengguna?.pantau });
      pasangDibaca(awal.pengguna?.nama, awal.dibaca, { pantau: Boolean(awal.pengguna?.pantau) });
      return awal;
    }),
  );

/** Loader rute akar: pengguna, kisi-kisi, kerangka materi semua subtes, jadwal, dan riwayat Mini Tryout. */
export const muatAwal = ({ request }) => denganSesi(ambilAwal(), request);

/** Data akar di komponen mana pun di bawah rute akar. */
export const useAwal = () => useRouteLoaderData('akar');

const kunciSubbab = (id, bab, sub) => `subbab:${id}/${bab}/${sub}`;

/**
 * Isi yang memuat rumus $…$: KaTeX diunduh bersamaan, supaya rumusnya langsung tergambar saat halaman
 * tampil. Gagal diunduh (offline) tidak menggagalkan halaman: rumus tampil sebagai teks datar.
 */
const denganRumus = (d) => (adaRumus(d) ? muatMatematika().then(() => d, () => d) : d);

function ambilSubbab(id, bab, sub) {
  const enc = encodeURIComponent;
  return simpanJanji(cache, kunciSubbab(id, bab, sub), () => ambil(`/data/subbab/${enc(id)}/${enc(bab)}/${enc(sub)}`).then(denganRumus));
}

/**
 * Loader subbab. Subbab yang tidak ada di kerangka materi tidak diminta ke server: halamannya
 * menampilkan ringkasan subtes dengan pemberitahuan "tidak ditemukan".
 */
export async function muatSubbab({ params, request }) {
  const awal = await denganSesi(ambilAwal(), request);
  const s = awal.materi[params.id]?.bab?.find((b) => b.id === params.bab)?.subbab?.find((x) => x.id === params.sub);
  if (!s) return { tidakDitemukan: true };
  return { s: await denganSesi(ambilSubbab(params.id, params.bab, params.sub), request) };
}

/**
 * Ambil isi subbab lebih dulu (mis. saat tautannya disentuh), supaya pindah halaman terasa instan.
 * Gagal (termasuk sesi berakhir) diabaikan: janjinya dilupakan, dan loader yang mengurus saat dibuka.
 */
export function siapkanSubbab(id, bab, sub) {
  ambilSubbab(id, bab, sub).catch(() => {});
}

/**
 * Indeks pencarian materi (server/cari.js), diambil sekali saat kotak pencarian pertama kali dibuka
 * dan disiapkan untuk dicari (lib/cari.js). Gagal (offline, sesi habis) → dicoba lagi lain kali.
 */
export function ambilIndeksCari() {
  return simpanJanji(cache, 'cari', () => ambil('/data/cari').then(siapkanIndeks));
}

/**
 * Loader halaman Referensi satu subtes (/subtes/:id/referensi). Subtes yang tidak ada atau belum
 * punya referensi tidak diminta ke server.
 */
export async function muatReferensi({ params, request }) {
  const awal = await denganSesi(ambilAwal(), request);
  const m = awal.materi[params.id];
  if (!m || m.gagal || !(m.referensi?.video || m.referensi?.teks)) return { referensi: [] };
  const enc = encodeURIComponent;
  return denganSesi(simpanJanji(cache, `referensi:${params.id}`, () => ambil(`/data/referensi/${enc(params.id)}`)), request);
}

/**
 * Loader satu latihan berwaktu (/subtes/:id/latihan/:no dan halaman pembahasannya). Latihan yang
 * tidak ada di daftar (/data/awal) tidak diminta ke server: halamannya menampilkan "tidak ditemukan".
 */
export async function muatLatihan({ params, request }) {
  const awal = await denganSesi(ambilAwal(), request);
  const id = String(params.id).toLowerCase();
  // Hanya bentuk baku ("1", bukan "01"), sama dengan server: satu latihan punya satu alamat
  const no = /^[1-9]\d*$/.test(params.no) ? Number(params.no) : NaN;
  if (!(awal.latihan?.[id] || []).some((l) => l.no === no)) return { tidakDitemukan: true };
  const enc = encodeURIComponent;
  return { latihan: await denganSesi(simpanJanji(cache, `latihan:${id}/${no}`, () => ambil(`/data/latihan/${enc(id)}/${no}`).then(denganRumus)), request) };
}

/**
 * Loader riwayat masuk (/info-login). Selalu diambil baru (juga saat polling tiap menit), dan sesi
 * yang berakhir mengarah ke halaman masuk seperti halaman lain.
 */
export const muatInfoLogin = ({ request }) => denganSesi(ambil('/data/info-login'), request);
