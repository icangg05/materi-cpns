// Dokumen PDF yang ditampilkan apa adanya (bukan diketik ulang jadi materi), dipakai bersama
// server (server/app.js: rute /dokumen/<file>, hanya file di daftar ini) dan klien (kartu di beranda).
// File-nya ada di materi/dokumen/ dan ikut dilindungi sesi masuk.
export const DOKUMEN = [
  {
    file: 'strategi-60-hari-skd-cpns-2026.pdf',
    judul: 'Strategi 60 Hari Menuju SKD',
    ket: 'Jadwal belajar, target skor, dan strategi waktu saat ujian',
    halaman: 5,
  },
];

export const urlDokumen = (d) => `/dokumen/${d.file}`;
