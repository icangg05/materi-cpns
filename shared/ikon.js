// Isi SVG ikon, dipakai bersama: server (views/*.eta lewat server/helpers.js) dan klien React
// (client/komponen/Ikon.jsx). Ikon garis memakai kanvas 24×24, stroke currentColor, tebal 2.
export const PATH_IKON = {
  panahKanan: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  panahKiri: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  kurang: '<path d="M5 12h14"/>',
  tambah: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  chevronBawah: '<path d="m6 9 6 6 6-6"/>',
  tabel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M9 4v16"/>',
  buku: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7"/>',
  daftar: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  // Isi halaman: baris teks berbeda panjang (daftar bagian), beda dengan ikon `daftar` (Daftar Materi)
  isiHalaman: '<path d="M21 5H3"/><path d="M15 12H3"/><path d="M17 19H3"/>',
  tutup: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  // Huruf A: pengatur ukuran teks di menu akun (digambar kecil = perkecil, besar = perbesar)
  hurufA: '<path d="m5 19 7-14 7 14"/><path d="M7.5 14h9"/>',
  cek: '<path d="m5 12 5 5 9-10"/>',
  cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.3-4.3"/>',
  // Tema tampilan (menu akun): terang, gelap, ikuti perangkat (lingkaran setengah terisi)
  matahari: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.9 4.9 1.4 1.4"/><path d="m17.7 17.7 1.4 1.4"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.3 17.7-1.4 1.4"/><path d="m19.1 4.9-1.4 1.4"/>',
  bulan: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  temaOtomatis: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>',
  ulang: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/>',
  // Tanda memuat di dalam tombol (diputar dengan kelas animate-spin), sama dengan tombol di halaman masuk
  pemutar: '<circle cx="12" cy="12" r="9" stroke-opacity="0.3"/><path d="M21 12a9 9 0 0 0-9-9"/>',
  silang: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  mata: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mataTutup: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10.6 10.6 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1"/><path d="M6.6 6.6A17.6 17.6 0 0 0 2 12s3.5 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  penting: '<path d="M12 3 2 20h20z"/><path d="M12 10v4"/><path d="M12 17h.01"/>',
  jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  // Pewaktu (stopwatch): Mini Tryout di bar bawah, header, ringkasan subtes, dan daftar materi
  pewaktu: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5"/><path d="M9.5 3h5"/><path d="M12 3v3"/>',
  keluar: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/>',
  rumah: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>',
  soal: '<path d="M9 9a3 3 0 1 1 4 2.8c-.7.3-1 .9-1 1.7v.5"/><path d="M12 17h.01"/><circle cx="12" cy="12" r="9"/>',
  video: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  // Pemutar video (client/komponen/Pemutar.jsx)
  putar: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  jeda: '<path d="M8 5v14"/><path d="M16 5v14"/>',
  mundur10: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5"/><path d="m8.4 10.9 1.5-1V15" stroke-width="1.6"/><rect x="12.4" y="9.9" width="3.4" height="5.1" rx="1.7" stroke-width="1.6"/>',
  maju10: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/><path d="m8.4 10.9 1.5-1V15" stroke-width="1.6"/><rect x="12.4" y="9.9" width="3.4" height="5.1" rx="1.7" stroke-width="1.6"/>',
  suara: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15 9.5a3.5 3.5 0 0 1 0 5"/><path d="M18 6.5a8 8 0 0 1 0 11"/>',
  bisu: '<path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m15.5 9.5 5 5"/><path d="m20.5 9.5-5 5"/>',
  subtitle: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 11.5h3"/><path d="M13 11.5h4"/><path d="M7 15h6"/><path d="M16 15h1"/>',
  subtitleMati: '<path d="M8 5h11a2 2 0 0 1 2 2v10a2 2 0 0 1-.4 1.2"/><path d="M17 19H5a2 2 0 0 1-2-2V7a2 2 0 0 1 1-1.7"/><path d="M7 11.5h2.5"/><path d="M15 11.5h2"/><path d="M7 15h5"/><path d="m3 3 18 18"/>',
  layarPenuh: '<path d="M4 9V4h5"/><path d="M20 9V4h-5"/><path d="M4 15v5h5"/><path d="M20 15v5h-5"/>',
  layarBiasa: '<path d="M9 4v5H4"/><path d="M15 4v5h5"/><path d="M9 20v-5H4"/><path d="M15 20v-5h5"/>',
  kecilkan: '<rect x="3" y="5" width="18" height="14" rx="2"/><rect x="12" y="11.5" width="6" height="4.5" rx="0.5" fill="currentColor"/>',
  besarkan: '<path d="M14 4h6v6"/><path d="m20 4-7 7"/><path d="M10 20H4v-6"/><path d="m4 20 7-7"/>',
  luar: '<path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/>',
  kalender: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M8 3v4"/><path d="M16 3v4"/>',
  unduh: '<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  // Salin materi (dua lembar bertumpuk)
  salin: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  gembok: '<rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  hp: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  laptop: '<rect x="4" y="4" width="16" height="12" rx="1"/><path d="M2 20h20"/>',
  lokasi: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  // Tombol rincian di kartu referensi (tiga titik tegak)
  titikTiga: '<g fill="currentColor" stroke="none"><circle cx="12" cy="5" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="12" cy="19" r="1.9"/></g>',
  // Dokumen PDF di beranda (shared/dokumen.js)
  dokumen: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/>',
  // Referensi subtes (rak buku: kumpulan video dan bacaan)
  pustaka: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
  // Materi khusus (di luar poin kisi-kisi)
  bintang: '<path d="m12 3 2.8 5.6 6.2.9-4.5 4.4 1.1 6.1L12 17.1 6.4 20l1.1-6.1L3 9.5l6.2-.9z"/>',
  // Navigasi bawah HP (hanya ikon): Beranda, TWK (wawasan kebangsaan → bendera), TIU (intelegensia
  // → otak), TKP (karakteristik pribadi → profil), Kisi-Kisi (papan klip berdaftar)
  beranda: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9v11a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9"/>',
  bendera: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4.5L18 13H5"/>',
  simpan: '<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"/><path d="M7 3v4a1 1 0 0 0 1 1h7"/>',
  lewati: '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
  // Acak: dua panah bersilang (urutan opsi Mini Tryout diacak)
  acak: '<path d="m18 14 4 4-4 4"/><path d="m18 2 4 4-4 4"/><path d="M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-7.6a4 4 0 0 1 3.3-1.7H22"/><path d="M2 6h1.972a4 4 0 0 1 3.6 2.2"/><path d="M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"/>',
  otak: '<path d="M12 18V5"/><path d="M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"/><path d="M17.6 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.6 1.5"/><path d="M18 5.13a4 4 0 0 1 2.52 5.77"/><path d="M18 18a4 4 0 0 0 2-7.46"/><path d="M19.97 17.48A4 4 0 1 1 12 18a4 4 0 1 1-7.97-.52"/><path d="M6 18a4 4 0 0 1-2-7.46"/><path d="M6 5.13a4 4 0 0 0-2.52 5.77"/>',
  profil: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="4"/><path d="M18 20a6 6 0 0 0-12 0"/>',
  // TWK: perisai berbintang (perisai Pancasila + bintang sila pertama; bukan Lambang Negara, yang
  // pemakaiannya dibatasi UU 24/2009). TKP: hati berjabat tangan (sikap melayani & bekerja sama).
  perisaiBintang: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path fill="currentColor" stroke="none" d="M12 7.3l1.18 2.98 3.2.2-2.47 2.04.8 3.1L12 13.9l-2.71 1.72.8-3.1-2.47-2.04 3.2-.2z"/>',
  hatiTangan: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M12 5 9.04 7.96a2.17 2.17 0 0 0 0 3.08c.82.82 2.13.85 3 .07l2.07-1.9a2.82 2.82 0 0 1 3.79 0l2.96 2.66"/><path d="m18 15-2-2"/><path d="m15 18-2-2"/>',
  papanKlip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
};

// ---------- Ikon merek untuk tautan referensi (warna asli, bukan currentColor) ----------
const BADAN_YOUTUBE = 'M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5C28 14.7 28 10 28 10s0-4.7-.6-6.9Z';
const SEGITIGA_YOUTUBE = 'M11.2 14.3 18.5 10 11.2 5.7Z';

/** Isi ikon YouTube (viewBox 0 0 28 20). `putih`: badan putih + segitiga dilubangi, untuk di atas tombol merah. */
export const isiYouTube = (putih = false) => (putih
  ? `<path fill="#fff" fill-rule="evenodd" d="${BADAN_YOUTUBE}${SEGITIGA_YOUTUBE}"/>`
  : `<path fill="#FF0000" d="${BADAN_YOUTUBE}"/><path fill="#fff" d="${SEGITIGA_YOUTUBE}"/>`);

/** Isi ikon Google Drive, segitiga tiga warna (viewBox 0 0 87.3 78). */
export const ISI_DRIVE = '<path fill="#0066da" d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8H0c0 1.55.4 3.1 1.2 4.5z"/><path fill="#00ac47" d="M43.65 25 29.9 1.2c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44A9.06 9.06 0 0 0 0 53h27.5z"/><path fill="#ea4335" d="M73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5H59.8l5.85 11.5z"/><path fill="#00832d" d="M43.65 25 57.4 1.2C56.05.4 54.5 0 52.9 0H34.4c-1.6 0-3.15.45-4.5 1.2z"/><path fill="#2684fc" d="M59.8 53H27.5L13.75 76.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"/><path fill="#ffba00" d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3L43.65 25 59.8 53h27.45c0-1.55-.4-3.1-1.2-4.5z"/>';
