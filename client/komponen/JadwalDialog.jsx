// Modal jadwal layar penuh: pita batik berisi judul dan hitung mundur SKD, lalu satu tabel semua
// tahap seleksi (No, Tahapan, Tanggal) supaya seluruh jadwal terlihat sekilas (dipilih pengguna
// 2026-12-06, menggantikan linimasa per bulan). Status tidak bergantung warna saja: baris berjalan
// dan baris SKD diberi warna latar plus label teks "Berlangsung"/"SKD", tahap yang lewat diredupkan
// dengan label "Selesai" bertanda centang.
import { useRef } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog } from './Dialog.jsx';
import { rentangPendek } from '../lib/jadwal.js';
import { KACA_TERANG } from '../lib/halaman.js';

const LABEL = 'inline-flex items-center gap-1 whitespace-nowrap rounded-full py-px font-display text-xs font-bold';

/** @param {{jadwal: ReturnType<import('../lib/jadwal.js').jadwalBeranda>, dialog: ReturnType<import('./Dialog.jsx').useDialog>}} p */
export function JadwalDialog({ jadwal, dialog }) {
  const { judul, catatan, kegiatan, skd, ringkas } = jadwal;
  const isi = useRef(null);

  function saatBuka(dlg) {
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas (kepala tabel menempel ±40px)
    const w = isi.current;
    const baris = [...dlg.querySelectorAll('tr[data-status]')];
    const idx = baris.findIndex((r) => r.dataset.status !== 'selesai');
    w.scrollTop = 0;
    if (idx > 3) w.scrollTop = baris[idx].getBoundingClientRect().top - w.getBoundingClientRect().top - 48;
  }

  return (
    <Dialog terbuka={dialog.terbuka} onTutup={dialog.tutup} onBuka={saatBuka} labelledBy="jadwal-dialog-judul" className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-latar p-0 text-slate-800">
      <div className="flex h-full flex-col">
        <header className="shrink-0 bg-batik pt-[env(safe-area-inset-top)] text-white">
          <div className="mx-auto max-w-3xl px-4 pb-4 pt-3 sm:px-6 sm:pb-5 sm:pt-4">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/20" aria-hidden="true">
                <Ikon n="kalender" className="h-5 w-5 text-emas-300" />
              </span>
              <h2 id="jadwal-dialog-judul" className="min-w-0 flex-1 font-display text-lg font-extrabold leading-tight tracking-tight sm:text-xl">{judul}</h2>
              <button type="button" onClick={dialog.tutup} className="inline-flex h-11 min-w-11 shrink-0 items-center justify-center gap-2 rounded-full bg-white/10 px-3 text-sm font-bold text-white ring-1 ring-inset ring-white/25 transition-colors hover:bg-white/20 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300" aria-label="Tutup jadwal">
                <Ikon n="tutup" className="h-5 w-5" />
                <span className="hidden sm:inline">Tutup</span>
              </button>
            </div>
            <div className={`mt-3 flex items-center gap-4 rounded-2xl px-4 py-3 ${KACA_TERANG}`}>
              {ringkas.angka ? (
                <span className="font-display text-4xl font-extrabold tabular-nums leading-none text-emas-300" aria-hidden="true">{ringkas.angka}</span>
              ) : (
                <Ikon n="kalender" className="h-8 w-8 shrink-0 text-emas-300" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">
                  {ringkas.angka && <span className="sr-only">{ringkas.angka} </span>}
                  {ringkas.judul}
                </p>
                <p className="mt-0.5 text-sm leading-snug text-korpri-100">
                  {ringkas.ket} {ringkas.tanggal && <span className="whitespace-nowrap">{ringkas.tanggal}</span>}
                </p>
              </div>
            </div>
          </div>
        </header>

        <div ref={isi} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          <div className="mx-auto max-w-3xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-6">
            {/* overflow-clip (bukan hidden) agar sudut membulat tanpa mematikan kepala tabel yang menempel */}
            <div className="overflow-clip rounded-2xl border border-slate-300 bg-white shadow-xs">
              <table className="w-full border-separate border-spacing-0 text-left text-sm">
                <caption className="sr-only">Tahapan {judul}</caption>
                <thead>
                  <tr className="font-display text-xs font-bold text-slate-600">
                    <th scope="col" className="sticky top-0 z-10 w-10 border-b border-slate-300 bg-slate-50 py-2.5 pl-3 pr-1 text-center sm:w-12">No</th>
                    <th scope="col" className="sticky top-0 z-10 border-b border-slate-300 bg-slate-50 px-3 py-2.5">Tahapan</th>
                    <th scope="col" className="sticky top-0 z-10 border-b border-slate-300 bg-slate-50 py-2.5 pl-1 pr-3 sm:pl-3">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {kegiatan.map((k, i) => {
                    const isSkd = skd && k.no === skd.no;
                    const selesai = k.status === 'selesai';
                    const berjalan = k.status === 'berlangsung';
                    const latar = isSkd ? 'bg-emas-50' : berjalan ? 'bg-green-50' : '';
                    const garis = i ? 'border-t border-slate-200' : '';
                    const teks = selesai ? 'text-slate-500' : 'text-slate-900';
                    return (
                      <tr key={k.no} data-status={k.status} className={`align-top ${latar}`}>
                        <td className={`${garis} py-2.5 pl-3 pr-1 text-center font-display font-bold tabular-nums ${selesai ? 'text-slate-500' : 'text-korpri-800'}`}>{k.no}</td>
                        <td className={`${garis} px-3 py-2.5`}>
                          <p className={`font-medium leading-snug ${teks}`}>{k.nama}</p>
                          {(isSkd || berjalan || selesai) && (
                            <p className="mt-1 flex flex-wrap gap-1">
                              {isSkd && <span className={`${LABEL} bg-emas-500 px-1.5 text-korpri-950`}>SKD</span>}
                              {berjalan && <span className={`${LABEL} bg-green-700 px-1.5 text-white`}>Berlangsung</span>}
                              {selesai && (
                                <span className={`${LABEL} text-slate-500`}>
                                  <Ikon n="cek" className="h-3.5 w-3.5" /> Selesai
                                </span>
                              )}
                            </p>
                          )}
                        </td>
                        <td className={`${garis} py-2.5 pl-1 pr-3 leading-snug tabular-nums sm:whitespace-nowrap sm:pl-3 ${selesai ? 'text-slate-500' : 'text-slate-700'}`}>
                          {rentangPendek(k.awal, k.akhir).map((p, j) => (typeof p === 'string' ? p : <span key={j} className="whitespace-nowrap">{p.utuh}</span>))}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {catatan && (
              <p className="mt-4 flex gap-2.5 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-xs">
                <Ikon n="info" className="mt-0.5 h-4 w-4 shrink-0 text-korpri-700" />
                {catatan}
              </p>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
