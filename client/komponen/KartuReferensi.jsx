// Kartu satu tautan referensi (YouTube, Google Drive, atau tautan lain), dipakai di bagian Referensi
// Materi halaman subbab dan di halaman Referensi subtes. Tautan selalu dibuka di tab baru.
import { useState } from 'react';
import { Ikon, IkonYouTube, IkonDrive } from './Ikon.jsx';

const BARU = <span className="sr-only"> (membuka tab baru)</span>;
const KARTU = 'group flex rounded-xl border border-slate-300 bg-white shadow-xs transition hover:border-korpri-300 hover:bg-slate-50 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200';

/** Kartu referensi. Video YouTube bergaya daftar video: thumbnail 16:9 di kiri, judul + sumber di kanan. */
export function KartuReferensi({ r }) {
  const { jenis, ket, idVideo } = r.info;
  const [thumb, setThumb] = useState(true);
  if (jenis === 'youtube' && idVideo) {
    return (
      <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${KARTU} items-start gap-3 p-2.5`}>
        <span className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-[#0f0f0f] sm:w-44">
          {/* Gagal dimuat (offline/diblokir): sisakan kotak gelap + logo */}
          {thumb && <img src={`https://i.ytimg.com/vi_webp/${idVideo}/mqdefault.webp`} alt="" width="320" height="180" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setThumb(false)} className="absolute inset-0 h-full w-full object-cover" />}
          <span className="absolute inset-0 grid place-items-center"><IkonYouTube className="h-6 w-[2.1rem] opacity-90 transition group-hover:opacity-100" /></span>
        </span>
        <span className="min-w-0 flex-1 py-0.5">
          <span className="line-clamp-3 font-display font-bold leading-snug text-slate-900">{r.judul || r.url}</span>
          <span className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600"><IkonYouTube className="h-3 w-[1.05rem] shrink-0" /> YouTube <Ikon n="luar" className="h-3.5 w-3.5 shrink-0 text-slate-500" />{BARU}</span>
        </span>
      </a>
    );
  }
  const ikon = jenis === 'youtube' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonYouTube className="h-5 w-7" /></span>
  ) : jenis === 'drive' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonDrive className="h-6 w-6" /></span>
  ) : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-korpri-50 text-korpri-700"><Ikon n="luar" className="h-5 w-5" /></span>
  );
  return (
    <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${KARTU} min-h-[64px] items-center gap-3 px-3 py-2.5`}>
      {ikon}
      <span className="min-w-0 flex-1">
        <span className="block font-display font-bold leading-snug text-slate-900">{r.judul || r.url}</span>
        <span className="mt-0.5 block text-sm text-slate-600">{ket}{BARU}</span>
      </span>
      <Ikon n="luar" className="h-4 w-4 shrink-0 text-slate-500" />
    </a>
  );
}
