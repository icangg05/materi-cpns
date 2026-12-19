// Dokumen PDF yang ditampilkan apa adanya (bukan diketik ulang jadi materi), dipakai bersama
// server (server/app.js: rute /dokumen/<file>, hanya file di daftar ini) dan klien (tombol di beranda,
// dibuka di penampil PDF).
// File-nya ada di materi/dokumen/ dan ikut dilindungi sesi masuk.
export const DOKUMEN = [
  {
    // Dicetak dari materi/dokumen/strategi-skd.html dengan scripts/cetak-dokumen.mjs (juga sampulnya).
    file: 'strategi-skd-cpns-2026.pdf',
    judul: 'Strategi SKD CPNS 2026',
    label: 'Strategi SKD', // teks tombol di beranda (ringkas)
    sampul: '/assets/img/sampul-strategi-skd.webp', // halaman pertama PDF (pdftoppm), 120×170
    halaman: 4,
  },
];

/** Awal alamat dokumen, dikenali client/lib/tautan.js. */
export const JALUR_DOKUMEN = '/dokumen/';
export const urlDokumen = (d) => `${JALUR_DOKUMEN}${d.file}`;
