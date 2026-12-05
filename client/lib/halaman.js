// Judul tab dan kelas <body> per halaman.
import { useEffect, useLayoutEffect } from 'react';

export const SITUS = 'Materi SKD CPNS 2026';

export const BODY_TERANG = 'bg-slate-50 font-sans text-[15.3px] text-slate-800 antialiased';
export const BODY_BATIK = 'bg-batik font-sans text-[15.3px] text-white antialiased selection:bg-emas-300/35 selection:text-white';

/** Pasang judul tab dan kelas <body> (latar di luar isi, mis. saat halaman ditarik melewati batas). */
export function useJudul(judul, kelasBody = BODY_TERANG) {
  useEffect(() => {
    document.title = judul;
  }, [judul]);
  useLayoutEffect(() => {
    document.body.className = kelasBody;
  }, [kelasBody]);
}
