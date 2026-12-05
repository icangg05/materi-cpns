// Pengambilan data dari server (/data/...) untuk loader React Router. Hasilnya disimpan di memori
// selama aplikasi terbuka, jadi kembali ke halaman yang pernah dibuka tidak menunggu jaringan lagi.
import { useRouteLoaderData } from 'react-router';
import { keMasuk } from './lib/sesi.js';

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
    const isi = await res.json().catch(() => ({}));
    throw galat('Sesi sudah berakhir.', { sesi: true, alasan: isi.alasan });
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
    keMasuk(e.alasan, u.pathname + u.search);
    return new Promise(() => {});
  }
}

const cache = new Map();

const ambilAwal = () => simpanJanji(cache, 'awal', () => ambil('/data/awal'));

/** Loader rute akar: pengguna, kisi-kisi, kerangka materi semua subtes, dan jadwal. */
export const muatAwal = ({ request }) => denganSesi(ambilAwal(), request);

/** Data akar di komponen mana pun di bawah rute akar. */
export const useAwal = () => useRouteLoaderData('akar');

const kunciSubbab = (id, bab, sub) => `subbab:${id}/${bab}/${sub}`;

function ambilSubbab(id, bab, sub) {
  const enc = encodeURIComponent;
  return simpanJanji(cache, kunciSubbab(id, bab, sub), () => ambil(`/data/subbab/${enc(id)}/${enc(bab)}/${enc(sub)}`));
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

/** Loader riwayat masuk (/info-login); tidak butuh sesi. Selalu diambil baru. */
export const muatInfoLogin = () => ambil('/data/info-login');
