// Dokumen PDF yang ditampilkan apa adanya (bukan diketik ulang jadi materi), dipakai bersama
// server (server/app.js: rute /dokumen/<file>, hanya file di daftar ini) dan klien (tombol di beranda,
// dibuka di penampil PDF).
// File-nya ada di materi/dokumen/ dan ikut dilindungi sesi masuk.
export const DOKUMEN = [
  {
    file: 'strategi-60-hari-skd-cpns-2026.pdf',
    judul: 'Strategi 60 Hari Menuju SKD',
    label: 'Strategi 60 Hari SKD', // teks tombol di beranda (ringkas)
    sampul: '/assets/img/sampul-strategi-skd.webp', // halaman pertama PDF (pdftoppm), 120×170
    halaman: 5,
  },
];

/** Awal alamat dokumen, dikenali client/lib/tautan.js. */
export const JALUR_DOKUMEN = '/dokumen/';
export const urlDokumen = (d) => `${JALUR_DOKUMEN}${d.file}`;
