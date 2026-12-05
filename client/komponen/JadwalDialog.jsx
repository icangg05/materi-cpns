// Modal jadwal layar penuh. Isinya meniru lampiran pengumuman seleksi: judul kapital di tengah,
// tabel bergaris penuh (No, Kegiatan, Tanggal), lalu keterangan. Tanpa kop atau nomor surat,
// karena ini bukan dokumen resmi.
import { useRef } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog } from './Dialog.jsx';
import { tgl, rentang } from '../lib/jadwal.js';

const SEL = 'border border-slate-600 px-1.5 py-2 sm:px-3';
const LENCANA = 'ml-1 inline-block whitespace-nowrap px-1.5 py-px align-[1px] font-display text-[11px] font-bold uppercase tracking-wide';

/** @param {{jadwal: ReturnType<import('../lib/jadwal.js').jadwalBeranda>, dialog: ReturnType<import('./Dialog.jsx').useDialog>}} p */
export function JadwalDialog({ jadwal, dialog }) {
  const { judul, catatan, kegiatan, skd, ringkas } = jadwal;
  const isi = useRef(null);
  const berjalan = kegiatan.filter((k) => k.status === 'berlangsung');

  function saatBuka(dlg) {
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas
    const w = isi.current;
    const rows = [...dlg.querySelectorAll('tbody tr')];
    const idx = rows.findIndex((r) => r.dataset.status !== 'selesai');
    w.scrollTop = 0;
    if (idx > 3) w.scrollTop = rows[idx].getBoundingClientRect().top - w.getBoundingClientRect().top - 24;
  }

  return (
    <Dialog terbuka={dialog.terbuka} onTutup={dialog.tutup} onBuka={saatBuka} labelledBy="jadwal-dialog-judul" className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-latar p-0 text-slate-800">
      <div className="flex h-full flex-col">
        <header className="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-3 py-2.5 sm:px-6">
            <span className={`grid h-11 min-w-11 shrink-0 place-items-center rounded-lg bg-korpri-700 px-2 font-display text-emas-300 ${ringkas.angka ? 'text-xl font-extrabold tabular-nums' : ''}`} aria-hidden="true">
              {ringkas.angka || <Ikon n="kalender" className="h-6 w-6" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-bold leading-tight text-korpri-900">
                {ringkas.angka && <span className="sr-only">{ringkas.angka} </span>}
                {ringkas.judul}
              </p>
              <p className="text-sm leading-snug text-slate-600">{ringkas.ket}</p>
            </div>
            <button type="button" onClick={dialog.tutup} className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup jadwal">
              <Ikon n="tutup" className="h-5 w-5" />
              <span className="hidden sm:inline">Tutup</span>
            </button>
          </div>
        </header>
        <div ref={isi} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl px-3 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
            {berjalan.length > 0 && (
              <p className="mb-3 px-1 text-sm leading-relaxed text-slate-700">
                <span className="font-semibold text-slate-900">Sedang berlangsung:</span> {berjalan.map((k) => `${k.nama} (s.d. ${tgl(k.akhir)})`).join('; ')}.
              </p>
            )}
            <article className="border border-slate-300 bg-white px-3 py-6 shadow-[0_1px_3px_rgba(15,23,42,0.08),0_6px_16px_-8px_rgba(15,23,42,0.12)] sm:px-10 sm:py-10">
              <h2 id="jadwal-dialog-judul" className="text-center text-[15px] font-extrabold uppercase leading-snug tracking-[0.06em] text-slate-900 [text-wrap:balance] sm:text-lg/[1.575rem]">{judul}</h2>
              <table className="mt-5 w-full border-collapse border border-slate-600 text-left text-[13.5px] leading-snug sm:mt-7 sm:text-[15px]">
                <caption className="sr-only">{judul}</caption>
                <thead className="bg-slate-100 font-display text-xs uppercase tracking-wide text-slate-900 sm:text-[13px]">
                  <tr>
                    <th scope="col" className={`${SEL} w-9 text-center font-bold sm:w-12`}>No</th>
                    <th scope="col" className={`${SEL} text-center font-bold`}>Kegiatan</th>
                    <th scope="col" className={`${SEL} text-center font-bold md:w-[19rem]`}>Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {kegiatan.map((k) => {
                    const isSkd = skd && k.no === skd.no;
                    const selesai = k.status === 'selesai';
                    return (
                      <tr key={k.no} className={`align-top ${isSkd ? 'bg-emas-100' : ''} ${selesai ? 'text-slate-500' : 'text-slate-900'}`} data-status={k.status}>
                        <td className={`${SEL} text-center tabular-nums`}>{k.no}</td>
                        <td className={`${SEL} ${isSkd ? 'font-bold' : ''}`}>
                          {k.nama}
                          {selesai && <span className="sr-only"> (sudah lewat)</span>}
                          {isSkd && <span className={`${LENCANA} bg-emas-500 text-korpri-950`}>SKD</span>}
                          {k.status === 'berlangsung' && <span className={`${LENCANA} bg-green-700 text-white`}>Berlangsung</span>}
                        </td>
                        <td className={`${SEL} tabular-nums ${isSkd ? 'font-bold' : ''}`}>
                          {rentang(k.awal, k.akhir).map((p, i) => (typeof p === 'string' ? p : <span key={i} className="whitespace-nowrap">{p.utuh}</span>))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {(catatan || skd) && (
                <div className="mt-4 text-[13px] leading-relaxed text-slate-700 sm:mt-5 sm:text-sm/[1.2rem]">
                  <p className="font-bold text-slate-900">Keterangan:</p>
                  <ol className="mt-0.5 list-decimal space-y-0.5 pl-5">
                    {catatan && <li>{catatan}</li>}
                    {skd && (
                      <li>
                        Baris berwarna emas adalah pelaksanaan SKD; label <strong className="font-bold text-green-800">Berlangsung</strong> menandai tahap yang berjalan hari ini.
                      </li>
                    )}
                  </ol>
                </div>
              )}
            </article>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
