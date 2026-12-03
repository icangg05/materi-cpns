// Handler halaman: menyiapkan data tampilan lalu merender template di views/.
import * as data from './data.js';
import { render } from './views.js';
import { SITUS } from './config.js';
import * as auth from './auth.js';
import { tersedia as riwayatTersedia } from './sesi.js';
import { totalSoal, statsMateri, petaJudul, infoTautan, siapkanJadwal, teksHitungMundur, url } from './helpers.js';

const DESKRIPSI = 'Rangkuman materi, latihan soal dengan pembahasan, dan jadwal SKD CPNS 2026 untuk TWK, TIU, dan TKP sesuai kisi-kisi.';

/**
 * Materi semua subtes untuk beranda & modal kisi-kisi. Satu file yang rusak tidak menjatuhkan
 * halaman: subtes itu ditandai `gagal` dan tampil tanpa daftar isi.
 */
function semuaMateri(kisi) {
  const hasil = {};
  for (const s of kisi.subtes) {
    try {
      hasil[s.id] = data.dataSubtes(s.id).materi;
    } catch (e) {
      console.error(e);
      hasil[s.id] = { bab: [], gagal: true };
    }
  }
  return hasil;
}

/** Data modal kisi-kisi: semua subtes, tab `pilih` terbuka, subbab `aktif` ("<bab>/<subbab>") ditandai. */
function dataKisi(kisi, materiOf, pilih, aktif = '') {
  return { kisi, materiOf, pilih: pilih || kisi.subtes[0].id, aktif };
}

// ---------- Beranda ----------
export function beranda(req, res) {
  const kisi = data.kisiKisi();
  const materiOf = semuaMateri(kisi);
  const kartu = kisi.subtes.map((s) => {
    const m = materiOf[s.id];
    const st = statsMateri(m);
    const siap = st.tersedia > 0;
    const info = [`${totalSoal(s)} soal di ujian`];
    if (siap) info.push(`${st.tersedia} materi`, ...(st.soal ? [`${st.soal} latihan`] : []));
    return { s, siap, gagal: Boolean(m.gagal), info: info.join(' · ') };
  });

  // Hitung mundur SKD + modal jadwal. Jadwal rusak/kosong: kartunya cukup tidak tampil.
  let jadwal = null;
  try {
    const j = data.jadwal();
    const siap = siapkanJadwal(j);
    if (siap.info) jadwal = { judul: j.judul || 'Jadwal Seleksi CPNS', catatan: j.catatan, ...siap, ringkas: teksHitungMundur(siap.info) };
  } catch (e) {
    console.error(e);
  }

  render(res, 'beranda', {
    judul: `${SITUS.nama} | Kisi-Kisi & Latihan Soal`,
    deskripsi: DESKRIPSI,
    kisi,
    kartu,
    adaGagal: kartu.some((k) => k.gagal),
    totalSemua: kisi.subtes.reduce((n, s) => n + totalSoal(s), 0),
    jadwal,
    kisiDialog: dataKisi(kisi, materiOf),
  });
}

// ---------- Subtes: ringkasan ----------
export function ringkasan(req, res, { tidakDitemukan = false } = {}) {
  const d = data.dataSubtes(req.params.id);
  if (!d) return subtesTidakAda(req, res);
  const { kisi, subtes, struktur, stats } = d;

  // Dihitung per poin kisi-kisi, bukan per subbab: "22 dari 22 materi" terbaca lengkap padahal
  // ada poin yang belum punya materi sama sekali
  const poinTerisi = struktur.poin.filter((p) => p.bab.length).length;
  const statistik = [
    `${poinTerisi} dari ${struktur.poin.length} poin kisi-kisi terisi`,
    stats.tersedia < stats.subbab ? `${stats.tersedia} dari ${stats.subbab} subbab tersedia` : `${stats.subbab} subbab`,
    stats.soal ? `${stats.soal} latihan soal` : '',
  ].filter(Boolean).join(' · ');

  const materiOf = semuaMateri(kisi);
  // Subtes yang belum punya materi menawarkan subtes lain yang sudah berisi, supaya tidak buntu
  const subtesLain = d.adaBab ? [] : kisi.subtes.filter((s) => s.id !== subtes.id && (materiOf[s.id].bab || []).length);

  render(res, 'subtes', {
    ...d,
    judul: `${subtes.kode} | ${subtes.nama} · ${SITUS.nama}`,
    deskripsi: `Rangkuman materi dan latihan soal ${subtes.nama} (${subtes.kode}) SKD CPNS 2026.`,
    statistik,
    // Contoh penomoran dari data: bab bernomor pertama (poin tunggal tidak bernomor)
    contoh: struktur.poin.flatMap((p) => p.bab).find((e) => e.kode) || null,
    subtesLain,
    tidakDitemukan,
    kisiDialog: dataKisi(kisi, materiOf, subtes.id),
  }, tidakDitemukan ? 404 : 200);
}

// ---------- Subtes: satu subbab ----------
export function subbab(req, res) {
  const d = data.dataSubtes(req.params.id);
  if (!d) return subtesTidakAda(req, res);
  const { kisi, subtes, materi, struktur, urutan } = d;
  const b = (materi.bab || []).find((x) => x.id === req.params.bab);
  const s = b?.subbab?.find((x) => x.id === req.params.sub);
  if (!s) return ringkasan(req, res, { tidakDitemukan: true });

  const idx = urutan.findIndex((u) => u.sub === s);
  const nSoal = s.soal?.length || 0;
  // Id judul bagian disiapkan dulu: daftar bagian di sidebar dirender sebelum isi materi
  const ctx = petaJudul(s.konten);
  // "video": true di JSON menandai video Google Drive (dari URL Drive, video dan PDF tidak bisa dibedakan)
  const referensi = (s.referensi || []).filter((r) => r?.url).map((r) => ({ ...r, info: infoTautan(r.url, { video: r.video }) }));
  // Tombol cepat di bawah judul: satu per jenis tombol (YouTube, Google Drive, video Google Drive), labelnya tak kembar
  const tombolCepat = [];
  for (const j of ['youtube', 'drive']) {
    for (const r of referensi) if (r.info.jenis === j && !tombolCepat.some((t) => t.info.aksi === r.info.aksi)) tombolCepat.push(r);
  }
  const judulBagian = [...ctx.headings];
  if (referensi.length) judulBagian.push({ id: 'referensi', text: 'Referensi Materi' });
  if (nSoal) judulBagian.push({ id: 'latihan', text: `Latihan Soal (${nSoal})` });
  const poin = struktur.info(b)?.poin || null;
  // Latihan berikutnya (tombol di rekap latihan): subbab sesudahnya yang punya soal
  const lanjut = urutan.slice(idx + 1).find((u) => u.sub.soal?.length);

  render(res, 'subbab', {
    ...d,
    judul: `${s.judul}${s.subjudul ? ` | ${s.subjudul}` : ''} · ${subtes.kode} · ${SITUS.nama}`,
    deskripsi: s.subjudul || `Materi ${s.judul} ${subtes.kode} SKD CPNS 2026.`,
    b,
    s,
    nSoal,
    ctx,
    judulBagian,
    referensi,
    tombolCepat,
    poin,
    prev: urutan[idx - 1] || null,
    next: urutan[idx + 1] || null,
    lanjut: lanjut ? { href: url.subbab(subtes.id, lanjut.bab.id, lanjut.sub.id), label: lanjut.sub.judul } : null,
    aktifKey: `${b.id}/${s.id}`,
    kisiDialog: dataKisi(kisi, semuaMateri(kisi), subtes.id, `${b.id}/${s.id}`),
  });
}

/** /subtes/:id/:bab → bagian bab itu di ringkasan. */
export function bab(req, res) {
  const d = data.dataSubtes(req.params.id);
  if (!d) return subtesTidakAda(req, res);
  if (!(d.materi.bab || []).some((x) => x.id === req.params.bab)) return ringkasan(req, res, { tidakDitemukan: true });
  res.redirect(302, url.bab(d.subtes.id, req.params.bab));
}

// ---------- Galat ----------
function subtesTidakAda(req, res) {
  render(res, 'galat', {
    judul: `Subtes tidak ditemukan | ${SITUS.nama}`,
    kode: 404,
    judulGalat: 'Subtes tidak ditemukan',
    pesan: 'Pilih salah satu subtes berikut:',
    pilihan: data.kisiKisi().subtes,
  }, 404);
}

/** /info-login: riwayat masuk semua akun. Bisa dibuka tanpa masuk; header lengkap hanya bila sedang masuk. */
export async function infoLogin(req, res) {
  res.set('Cache-Control', 'no-store');
  const { pengguna } = await auth.cekSesi(req);
  if (pengguna) res.locals.pengguna = pengguna;
  render(res, 'info-login', {
    judul: `Riwayat Masuk | ${SITUS.nama}`,
    deskripsi: 'Riwayat masuk tiap akun: waktu, perangkat, dan lokasi perkiraan.',
    akun: await auth.riwayatSemua(),
    tersedia: riwayatTersedia,
  });
}

export function tidakDitemukan(req, res) {
  render(res, 'galat', {
    judul: `Halaman tidak ditemukan | ${SITUS.nama}`,
    kode: 404,
    judulGalat: 'Halaman tidak ditemukan',
    pesan: 'Alamat ini tidak ada. Mungkin tautannya salah ketik atau materinya sudah dipindah.',
  }, 404);
}

const SARAN = {
  json: 'Isi file materinya rusak sehingga tidak bisa ditampilkan. File materinya perlu diperbaiki dulu.',
  file: 'File materinya tidak ditemukan di server. File materinya perlu diperiksa.',
};

export function galat(err, req, res) {
  render(res, 'galat', {
    judul: `Terjadi kesalahan | ${SITUS.nama}`,
    kode: 500,
    judulGalat: 'Materi gagal dimuat',
    pesan: SARAN[err?.jenis] || 'Terjadi kesalahan saat menampilkan halaman. Coba muat ulang sebentar lagi.',
    detail: res.locals.pengguna ? String(err?.message || err) : '',
    cobaLagi: true,
  }, 500);
}

