// Judul tab dan kelas <body> per halaman.
import { useEffect, useLayoutEffect } from 'react';

export const SITUS = 'Materi SKD CPNS 2026';

export const BODY_TERANG = 'bg-latar font-sans text-base text-slate-800 antialiased';
export const BODY_BATIK = 'bg-batik font-sans text-base text-white antialiased selection:bg-emas-300/35 selection:text-white';

/** Kartu kaca terang di atas batik (hitung mundur di beranda & modal jadwal): satu resep yang sama. */
export const KACA_TERANG = 'bg-white/10 ring-1 ring-inset ring-white/20 backdrop-blur-md';

/** Pasang judul tab dan kelas <body> (latar di luar isi, mis. saat halaman ditarik melewati batas). */
export function useJudul(judul, kelasBody = BODY_TERANG) {
  useEffect(() => {
    document.title = judul;
  }, [judul]);
  useLayoutEffect(() => {
    document.body.className = kelasBody;
  }, [kelasBody]);
}
