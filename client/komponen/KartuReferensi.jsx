// Kartu satu tautan referensi, dipakai di bagian Referensi Materi halaman subbab dan di halaman
// Referensi subtes. Video (YouTube, Google Drive, file di proyek) diputar di dalam web
// (komponen/Pemutar.jsx); PDF, dokumen, dan tautan lain dibuka di tab baru.
import { useState } from 'react';
import { Ikon, IkonYouTube, IkonDrive } from './Ikon.jsx';
import { IkonSumber, usePutarVideo } from './Pemutar.jsx';
import { bacaPosisi, titikLanjut, useVideo } from '../lib/pemutar.js';
import { formatWaktu } from '../../shared/latihan.js';

const BARU = <span className="sr-only"> (membuka tab baru)</span>;
const KARTU = 'group flex rounded-xl border border-slate-300 bg-white shadow-xs transition hover:border-korpri-300 hover:bg-slate-50';

/** Gambar mini video dari sumbernya; file di proyek tidak punya. */
function gambarMini({ jenis, idVideo, idFile }) {
  if (jenis === 'youtube') return `https://i.ytimg.com/vi_webp/${idVideo}/mqdefault.webp`;
  if (jenis === 'drive') return `https://lh3.googleusercontent.com/d/${idFile}=w320`;
  return '';
}

/**
 * Kartu video bergaya daftar video: gambar mini 16:9 di kiri, judul + sumber di kanan. Seluruh kartu
 * memutar video (tombol judulnya dibentangkan), kecuali tautan kecil ke YouTube. Video Drive tanpa tautan
 * ke Drive: cukup diputar di sini (diminta pengguna 2026-12-11).
 */
function KartuVideo({ r }) {
  const { jenis, sumber, kunci } = r.info;
  const [thumb, setThumb] = useState(true);
  const putar = usePutarVideo();
  useVideo(); // pemutar dibuka/ditutup: posisi terakhir dibaca ulang
  const posisi = bacaPosisi(kunci);
  const lanjut = titikLanjut(kunci);
  const tamat = Boolean(posisi) && posisi.t >= posisi.d - 20;
  const gambar = gambarMini(r.info);
  return (
    <div className={`${KARTU} relative items-start gap-3 p-2.5 has-[button:focus-visible]:ring-4 has-[button:focus-visible]:ring-korpri-200`}>
      <span className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-[#0f0f0f] sm:w-44">
        {/* Gagal dimuat (offline/diblokir): sisakan kotak gelap + tombol putar */}
        {thumb && gambar && <img src={gambar} alt="" width="320" height="180" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setThumb(false)} className="absolute inset-0 h-full w-full object-cover" />}
        <span className="absolute inset-0 grid place-items-center">
          {jenis === 'youtube' ? (
            <IkonYouTube className="h-6 w-[2.1rem] opacity-90 transition group-hover:opacity-100" />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-black/65 pl-0.5 text-white transition group-hover:bg-black/80"><Ikon n="putar" className="h-4 w-4" /></span>
          )}
        </span>
        {/* Garis kemajuan tonton (posisi terakhir di perangkat ini) */}
        {(lanjut > 0 || tamat) && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/35"><span className="block h-full bg-[#FF0000]" style={{ width: `${tamat ? 100 : (posisi.t / posisi.d) * 100}%` }} /></span>}
      </span>
      <span className="min-w-0 flex-1 py-0.5">
        <button type="button" onClick={() => putar(r)} aria-haspopup="dialog" className="w-full text-left before:absolute before:inset-0 before:rounded-xl focus:outline-hidden">
          <span className="sr-only">Putar video: </span>
          <span className="line-clamp-3 wrap-break-word font-display font-bold leading-snug text-slate-900">{r.judul || r.info.ket}</span>
        </button>
        <span className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
          {jenis === 'youtube' ? (
            <a href={r.url} target="_blank" rel="noopener noreferrer" title={`Buka di ${sumber}`} className="relative inline-flex min-h-8 items-center gap-1.5 rounded-md underline-offset-4 hover:text-korpri-800 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              <IkonSumber jenis={jenis} className="h-3 w-[1.05rem] shrink-0" /> <span className="sr-only">Buka di </span>{sumber} <Ikon n="luar" className="h-3.5 w-3.5 shrink-0 text-slate-500" />{BARU}
            </a>
          ) : (
            <span className="inline-flex min-h-8 items-center gap-1.5"><IkonSumber jenis={jenis} className="h-3.5 w-4 shrink-0" /> {sumber || 'Video'}</span>
          )}
          {(lanjut > 0 || tamat) && <span className="tabular-nums">{tamat ? 'Selesai ditonton' : `Sampai ${formatWaktu(lanjut)}`}</span>}
        </span>
      </span>
    </div>
  );
}

export function KartuReferensi({ r }) {
  const { jenis, ket, kunci } = r.info;
  if (kunci) return <KartuVideo r={r} />;
  const ikon = jenis === 'youtube' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonYouTube className="h-5 w-7" /></span>
  ) : jenis === 'drive' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonDrive className="h-6 w-6" /></span>
  ) : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-korpri-50 text-korpri-700"><Ikon n="luar" className="h-5 w-5" /></span>
  );
  return (
    <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${KARTU} min-h-[64px] items-center gap-3 px-3 py-2.5 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200`}>
      {ikon}
      <span className="min-w-0 flex-1">
        <span className="block font-display font-bold leading-snug text-slate-900">{r.judul || r.url}</span>
        <span className="mt-0.5 block text-sm text-slate-600">{ket}{BARU}</span>
      </span>
      <Ikon n="luar" className="h-4 w-4 shrink-0 text-slate-500" />
    </a>
  );
}
