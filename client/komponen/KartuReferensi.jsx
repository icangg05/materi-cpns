// Kartu satu tautan referensi, dipakai di bagian Referensi Materi halaman subbab dan di halaman
// Referensi subtes (gayanya diminta pengguna 2026-12-11).
// - Video seperti daftar video YouTube: gambar mini 16:9 lebar, durasi di sudutnya, lalu ikon video,
//   judul, dan keterangan. Diputar di dalam web (komponen/Pemutar.jsx). Video Drive dan file proyek punya tombol
//   unduh di kanan judul (diminta pengguna 2026-12-18, lib/unduhVideo.js); di halaman Referensi unduhannya di menu
//   ⋮, supaya judulnya tidak makin terpotong di HP.
// - PDF, dokumen, dan tautan lain seperti kisi file Google Drive: ikon jenis berkas + nama di atas,
//   pratinjau di bawahnya. PDF dibaca di dalam web (komponen/PenampilPdf.jsx), dengan halaman terakhirnya di
//   sudut pratinjau dan tombol unduh di kanan bawah (diminta pengguna 2026-12-17); yang lain dibuka di tab baru.
import { useState } from 'react';
import { Ikon, IkonBerkas } from './Ikon.jsx';
import { IkonSumber, usePutarVideo } from './Pemutar.jsx';
import { useBukaPdf } from './PenampilPdf.jsx';
import { bacaHalaman, IKON_UNDUH, KABAR_UNDUH, namaPdf, useUnduhPdf } from '../lib/pdf.js';
import { bacaPosisi, titikLanjut, useVideo } from '../lib/pemutar.js';
import { bisaDiunduh, IKON_UNDUH_VIDEO, useUnduhVideo } from '../lib/unduhVideo.js';
import { umurTerbit } from '../lib/waktu.js';
import { formatWaktu, waktuTerbaca } from '../../shared/latihan.js';

/** Susunan kartu: pasang di <ul> yang memuatnya. */
export const KISI_VIDEO = 'grid gap-x-4 gap-y-7 sm:grid-cols-2';
export const KISI_BERKAS = 'grid grid-cols-2 gap-2.5 sm:gap-4';

const TOMBOL = 'relative grid h-10 w-10 shrink-0 place-items-center rounded-full text-slate-700 transition-colors hover:bg-slate-900/10 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400';

/** Tombol ⋮ di kanan judul kartu. */
function TombolRincian({ r, onRincian, className = '' }) {
  return (
    <button type="button" onClick={() => onRincian(r)} aria-haspopup="dialog" aria-label={`Rincian: ${r.judul || r.info.ket}`} title="Rincian" className={`${TOMBOL} ${className}`}>
      <Ikon n="titikTiga" className="h-5 w-5" />
    </button>
  );
}

/** Tombol unduh video di kanan judul kartu; kabarnya ditampilkan kartu di bawah judul. */
function TombolUnduhVideo({ r, unduhan: { tahap, label, unduh }, className = '' }) {
  return (
    <button type="button" onClick={unduh} aria-label={`${label}: ${r.judul || r.info.ket}`} title={label} className={`${TOMBOL} ${className}`}>
      <Ikon n={IKON_UNDUH_VIDEO[tahap]} className={`h-5 w-5 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
    </button>
  );
}

/** Gambar mini dari sumbernya, dari yang terbaik; kosong bila sumbernya tidak punya. */
function gambarMini({ jenis, idVideo, idFile }, lebar) {
  if (idVideo) return ['hq720', 'mqdefault'].map((n) => `https://i.ytimg.com/vi_webp/${idVideo}/${n}.webp`);
  if (jenis === 'drive' && idFile) return [`https://lh3.googleusercontent.com/d/${idFile}=w${lebar}-h${Math.round((lebar * 9) / 16)}-n-rw`];
  return [];
}

/** Gambar mini 16:9 (induknya `relative`); gagal dimuat (offline/diblokir) → `ganti`. */
function Gambar({ info, lebar, ganti, className = '' }) {
  const [gagal, setGagal] = useState(0);
  const src = gambarMini(info, lebar)[gagal];
  if (!src) return <span className="absolute inset-0 grid place-items-center">{ganti}</span>;
  return <img key={src} src={src} alt="" width="640" height="360" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setGagal(gagal + 1)} className={`absolute inset-0 h-full w-full object-cover ${className}`} />;
}

/**
 * Seluruh kartu memutar video (tombol judulnya dibentangkan), kecuali tombol di kanan judul. Video
 * Drive tanpa tautan ke Drive: cukup diputar di sini (diminta pengguna 2026-12-11).
 */
function KartuVideo({ r, bab, onRincian }) {
  const { jenis, sumber, kunci } = r.info;
  const putar = usePutarVideo();
  useVideo(); // pemutar dibuka/ditutup: posisi terakhir dibaca ulang
  const posisi = bacaPosisi(kunci);
  const lanjut = titikLanjut(kunci);
  const tamat = Boolean(posisi) && posisi.t >= posisi.d - 20;
  const durasi = r.durasi || posisi?.d;
  const unduhan = useUnduhVideo(r);
  const bisaUnduh = bisaDiunduh(r.info);
  // Sumber (Google Drive) tidak disebut, diminta pengguna 2026-12-11
  const ket = [r.kanal || (jenis === 'youtube' ? sumber : !bab && 'Video'), bab, r.terbit && umurTerbit(r.terbit), tamat ? 'Selesai ditonton' : lanjut > 0 && `Sampai ${formatWaktu(lanjut)}`].filter(Boolean);
  return (
    <div className="group relative rounded-xl has-[[data-putar]:focus-visible]:ring-4 has-[[data-putar]:focus-visible]:ring-korpri-200">
      <span className="relative block aspect-video overflow-hidden rounded-xl bg-slate-200">
        <Gambar info={r.info} lebar={640} className="transition duration-300 group-hover:brightness-90" ganti={<span className="grid h-12 w-12 place-items-center rounded-full bg-black/60 pl-0.5 text-white"><Ikon n="putar" className="h-5 w-5" /></span>} />
        {durasi > 0 && (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-semibold leading-tight tabular-nums text-white">
            <span aria-hidden="true">{formatWaktu(durasi)}</span>
            <span className="sr-only">Durasi {waktuTerbaca(durasi)}</span>
          </span>
        )}
        {/* Garis kemajuan tonton (posisi terakhir di perangkat ini) */}
        {(lanjut > 0 || tamat) && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/40"><span className="block h-full bg-[#FF0000]" style={{ width: `${tamat ? 100 : (posisi.t / posisi.d) * 100}%` }} /></span>}
      </span>
      <div className="mt-3 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-korpri-700 ring-1 ring-slate-200"><IkonSumber jenis={jenis} className={jenis === 'youtube' ? 'h-3.5 w-5' : 'h-4.5 w-4.5'} /></span>
        <div className="min-w-0 flex-1">
          <button type="button" data-putar="" onClick={() => putar(r)} aria-haspopup="dialog" className="w-full cursor-pointer text-left before:absolute before:inset-0 before:rounded-xl focus:outline-hidden">
            <span className="sr-only">Putar video: </span>
            <span className="line-clamp-2 wrap-break-word font-display font-bold leading-snug text-slate-900">{r.judul || r.info.ket}</span>
          </button>
          <p className={`mt-0.5 line-clamp-2 text-sm leading-snug tabular-nums ${unduhan.tahap === 'gagal' ? 'text-red-800' : 'text-slate-600'}`}>{unduhan.kabar || ket.join(' · ')}</p>
          <span role="status" className="sr-only">{unduhan.kabar}</span>
        </div>
        {onRincian ? (
          <TombolRincian r={r} onRincian={onRincian} className="-mr-2.5 -mt-1.5" />
        ) : bisaUnduh ? (
          <TombolUnduhVideo r={r} unduhan={unduhan} className="-mr-2.5 -mt-1.5" />
        ) : jenis === 'youtube' ? (
          <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka di YouTube: ${r.judul} (membuka tab baru)`} title="Buka di YouTube" className={`${TOMBOL} -mr-2.5 -mt-1.5`}><Ikon n="luar" className="h-4.5 w-4.5" /></a>
        ) : null}
      </div>
    </div>
  );
}

function KartuBerkas({ r, bab, onRincian }) {
  const { jenis, sumber, tipe, ket, idPdf } = r.info;
  const bukaPdf = useBukaPdf(); // juga dirender ulang saat penampilnya ditutup: halaman terakhir dibaca ulang
  const posisi = idPdf && bacaHalaman(idPdf);
  const ikon = (className) => (jenis === 'youtube' ? <IkonSumber jenis="youtube" className={className} /> : <IkonBerkas tipe={tipe} className={className} />);
  const nama = namaPdf(r.judul || r.url);
  const { tahap, persen, unduh } = useUnduhPdf(idPdf, nama);
  const kabar = { muat: persen ? `Mengunduh ${persen}%` : 'Mengunduh…', selesai: 'Sudah diunduh', gagal: 'Gagal, coba lagi' }[tahap];
  const kaki = [bab, jenis === 'lain' && sumber].filter(Boolean).join(' · ') || ket;
  // Seluruh kartu membuka berkasnya: tautan atau tombol namanya dibentangkan
  const gaya = `min-w-0 flex-1 before:absolute before:inset-0 before:rounded-xl focus:outline-hidden ${onRincian ? '' : 'py-2 pr-1'}`;
  const teks = <span className="line-clamp-3 wrap-break-word text-[0.8125rem] font-semibold leading-tight sm:text-sm text-slate-900">{nama}</span>;
  return (
    <div className="group relative flex h-full flex-col rounded-xl bg-korpri-50 p-2 transition-colors hover:bg-korpri-100 has-[[data-buka]:focus-visible]:ring-4 has-[[data-buka]:focus-visible]:ring-korpri-200">
      {/* Nama berbaris berbeda dalam satu baris kisi: pratinjaunya tetap sejajar */}
      <div className="flex flex-1 items-center gap-1.5 pl-0.5 sm:gap-2 sm:pl-1">
        {ikon('h-5 w-5 shrink-0')}
        {idPdf ? (
          <button type="button" data-buka="" onClick={() => bukaPdf(r)} aria-haspopup="dialog" title={nama} className={`${gaya} cursor-pointer text-left`}>
            <span className="sr-only">Buka PDF: </span>
            {teks}
          </button>
        ) : (
          <a data-buka="" href={r.url} target="_blank" rel="noopener noreferrer" title={nama} className={gaya}>
            {teks}
            <span className="sr-only"> (membuka tab baru)</span>
          </a>
        )}
        {onRincian && <TombolRincian r={r} onRincian={onRincian} className="-mr-2 -ml-1 w-9!" />}
      </div>
      {/* Klik menembus gambarnya, ke tombol nama yang dibentangkan di baliknya */}
      <span className="pointer-events-none relative mt-1 block aspect-video overflow-hidden rounded-lg bg-white">
        <Gambar info={r.info} lebar={480} className="object-top" ganti={ikon('h-12 w-12')} />
        {posisi?.h > 1 && (
          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-black/80 px-1.5 py-0.5 text-xs font-semibold leading-tight tabular-nums text-white">
            <span aria-hidden="true">{posisi.h} / {posisi.n}</span>
            <span className="sr-only">Terakhir di halaman {posisi.h} dari {posisi.n}</span>
          </span>
        )}
      </span>
      <div className="mt-1.5 flex min-h-10 items-center gap-1 pl-1">
        <p className={`line-clamp-2 min-w-0 flex-1 wrap-break-word text-xs leading-tight tabular-nums ${tahap === 'gagal' ? 'text-red-800' : 'text-slate-600'}`}>{kabar || kaki}</p>
        {idPdf && (
          <button type="button" onClick={unduh} aria-label={`Unduh PDF: ${nama}`} title="Unduh PDF" className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-korpri-700 ring-1 ring-slate-200 transition-colors hover:bg-korpri-700 hover:text-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
            <Ikon n={IKON_UNDUH[tahap]} className={`h-4.5 w-4.5 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
          </button>
        )}
        <span role="status" className="sr-only">{KABAR_UNDUH[tahap]}</span>
      </div>
    </div>
  );
}

/**
 * @param {object} p
 * @param {object} p.r tautan referensi + `info` (lib/tautan.js)
 * @param {string} [p.bab] judul bab, ditulis di keterangan kartu
 * @param {(r: object) => void} [p.onRincian] tombol ⋮ (halaman Referensi)
 */
export function KartuReferensi(p) {
  return p.r.info.kunci ? <KartuVideo {...p} /> : <KartuBerkas {...p} />;
}
