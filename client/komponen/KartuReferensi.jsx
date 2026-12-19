// Kartu satu tautan referensi, dipakai di bagian Referensi Materi halaman subbab dan di halaman
// Referensi subtes (gayanya diminta pengguna 2026-12-11).
// - Video seperti daftar video YouTube: gambar mini 16:9 lebar, durasi di sudutnya, lalu ikon video,
//   judul, dan keterangan. Subbab dengan beberapa video memakai susunan `ringkas` (diminta pengguna
//   2026-12-20): satu baris per video, gambar mini kecil di kiri dan judul di kanannya. Diputar di dalam web (komponen/Pemutar.jsx). Video Drive dan file proyek punya tombol
//   unduh di kanan judul (diminta pengguna 2026-12-18, lib/unduhVideo.js); di halaman Referensi unduhannya di menu
//   ⋮, supaya judulnya tidak makin terpotong di HP.
// - PDF, dokumen, dan tautan lain seperti kisi file Google Drive: ikon jenis berkas + nama di atas,
//   pratinjau di bawahnya. PDF dibaca di dalam web (komponen/PenampilPdf.jsx), dengan halaman terakhirnya di
//   sudut pratinjau dan tombol unduh di kanan bawah (diminta pengguna 2026-12-17); yang lain dibuka di tab baru.
//   Di subbab yang videonya `ringkas`, berkas ikut satu baris seperti video (diminta pengguna 2026-12-20):
//   kartunya tidak lebih besar dari daftar video di atasnya.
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
// Kolom minmax(0,1fr): baris tidak melebar mengikuti kata terpanjang judulnya (HP 320px, teks diperbesar)
export const KISI_VIDEO_RINGKAS = 'grid grid-cols-[minmax(0,1fr)] gap-3';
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
 * `ringkas`: satu baris (gambar mini kecil di kiri), untuk subbab yang punya beberapa video.
 */
function KartuVideo({ r, bab, onRincian, ringkas = false }) {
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

  const mini = (
    <span className={`relative block aspect-video overflow-hidden bg-slate-200 ${ringkas ? 'w-[38%] max-w-48 shrink-0 rounded-lg' : 'rounded-xl'}`}>
      <Gambar
        info={r.info}
        lebar={ringkas ? 320 : 640}
        className="transition duration-300 group-hover:brightness-90"
        ganti={<span className={`grid place-items-center rounded-full bg-black/60 pl-0.5 text-white ${ringkas ? 'h-9 w-9' : 'h-12 w-12'}`}><Ikon n="putar" className={ringkas ? 'h-4 w-4' : 'h-5 w-5'} /></span>}
      />
      {durasi > 0 && (
        <span className={`absolute rounded-md bg-black/80 text-xs font-semibold leading-tight tabular-nums text-white ${ringkas ? 'bottom-1 right-1 px-1 py-px' : 'bottom-2 right-2 px-1.5 py-0.5'}`}>
          <span aria-hidden="true">{formatWaktu(durasi)}</span>
          <span className="sr-only">Durasi {waktuTerbaca(durasi)}</span>
        </span>
      )}
      {/* Garis kemajuan tonton (posisi terakhir di perangkat ini) */}
      {(lanjut > 0 || tamat) && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/40"><span className="block h-full bg-[#FF0000]" style={{ width: `${tamat ? 100 : (posisi.t / posisi.d) * 100}%` }} /></span>}
    </span>
  );
  const teks = (
    <div className={`min-w-0 flex-1 ${ringkas ? 'pt-0.5' : ''}`}>
      <button type="button" data-putar="" onClick={() => putar(r)} aria-haspopup="dialog" className="w-full cursor-pointer text-left before:absolute before:inset-0 before:rounded-xl focus:outline-hidden">
        <span className="sr-only">Putar video: </span>
        <span className={`${ringkas ? 'line-clamp-3' : 'line-clamp-2'} wrap-break-word font-display font-bold leading-snug text-slate-900`}>{r.judul || r.info.ket}</span>
      </button>
      <p className={`mt-0.5 line-clamp-2 text-sm leading-snug tabular-nums ${unduhan.tahap === 'gagal' ? 'text-red-800' : 'text-slate-600'}`}>{unduhan.kabar || ket.join(' · ')}</p>
      <span role="status" className="sr-only">{unduhan.kabar}</span>
    </div>
  );
  const geser = ringkas ? '-mr-2.5 -mt-1' : '-mr-2.5 -mt-1.5';
  const tombol = onRincian ? (
    <TombolRincian r={r} onRincian={onRincian} className={geser} />
  ) : bisaUnduh ? (
    <TombolUnduhVideo r={r} unduhan={unduhan} className={geser} />
  ) : jenis === 'youtube' ? (
    <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`Buka di YouTube: ${r.judul} (membuka tab baru)`} title="Buka di YouTube" className={`${TOMBOL} ${geser}`}><Ikon n="luar" className="h-4.5 w-4.5" /></a>
  ) : null;

  const bingkai = 'group relative rounded-xl has-[[data-putar]:focus-visible]:ring-4 has-[[data-putar]:focus-visible]:ring-korpri-200';
  if (ringkas) {
    return (
      <div className={`${bingkai} flex items-start gap-3`}>
        {mini}
        {teks}
        {tombol}
      </div>
    );
  }
  return (
    <div className={bingkai}>
      {mini}
      <div className="mt-3 flex items-start gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-korpri-700 ring-1 ring-slate-200"><IkonSumber jenis={jenis} className={jenis === 'youtube' ? 'h-3.5 w-5' : 'h-4.5 w-4.5'} /></span>
        {teks}
        {tombol}
      </div>
    </div>
  );
}

function KartuBerkas({ r, bab, onRincian, ringkas = false }) {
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
  const halaman = posisi?.h > 1 && (
    <span className={`absolute rounded-md bg-black/80 text-xs font-semibold leading-tight tabular-nums text-white ${ringkas ? 'bottom-1 right-1 px-1 py-px' : 'bottom-1.5 right-1.5 px-1.5 py-0.5'}`}>
      <span aria-hidden="true">{posisi.h} / {posisi.n}</span>
      <span className="sr-only">Terakhir di halaman {posisi.h} dari {posisi.n}</span>
    </span>
  );

  if (ringkas) {
    // Satu baris seperti video ringkas: gambar mini kecil di kiri, nama, lalu tombol unduh
    const gayaRingkas = 'w-full text-left before:absolute before:inset-0 before:rounded-xl focus:outline-hidden';
    const namaRingkas = <span className="line-clamp-3 wrap-break-word font-display font-bold leading-snug text-slate-900">{nama}</span>;
    return (
      <div className="group relative flex items-start gap-3 rounded-xl has-[[data-buka]:focus-visible]:ring-4 has-[[data-buka]:focus-visible]:ring-korpri-200">
        <span className="pointer-events-none relative block aspect-video w-[38%] max-w-48 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-inset ring-slate-200">
          <Gambar info={r.info} lebar={320} className="object-top transition duration-300 group-hover:brightness-90" ganti={ikon('h-9 w-9')} />
          {halaman}
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          {idPdf ? (
            <button type="button" data-buka="" onClick={() => bukaPdf(r)} aria-haspopup="dialog" title={nama} className={`${gayaRingkas} cursor-pointer`}>
              <span className="sr-only">Buka PDF: </span>
              {namaRingkas}
            </button>
          ) : (
            <a data-buka="" href={r.url} target="_blank" rel="noopener noreferrer" title={nama} className={`${gayaRingkas} block`}>
              {namaRingkas}
              <span className="sr-only"> (membuka tab baru)</span>
            </a>
          )}
          <p className={`mt-0.5 flex items-center gap-1.5 text-sm leading-snug tabular-nums ${tahap === 'gagal' ? 'text-red-800' : 'text-slate-600'}`}>
            {!kabar && ikon('h-4 w-4 shrink-0')}
            <span className="line-clamp-2 min-w-0 wrap-break-word">{kabar || kaki}</span>
          </p>
        </div>
        {idPdf && (
          <button type="button" onClick={unduh} aria-label={`Unduh PDF: ${nama}`} title="Unduh PDF" className={`${TOMBOL} -mr-2.5 -mt-1`}>
            <Ikon n={IKON_UNDUH[tahap]} className={`h-5 w-5 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
          </button>
        )}
        <span role="status" className="sr-only">{KABAR_UNDUH[tahap]}</span>
      </div>
    );
  }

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
        {halaman}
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
 * @param {boolean} [p.ringkas] satu baris, video maupun berkas (subbab dengan beberapa video)
 */
export function KartuReferensi(p) {
  return p.r.info.kunci ? <KartuVideo {...p} /> : <KartuBerkas {...p} />;
}
