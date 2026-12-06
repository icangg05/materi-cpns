// Modal jadwal layar penuh: pita batik berisi judul dan hitung mundur SKD, lalu tabel jadwal yang
// meniru lampiran pengumuman resmi (garis kotak penuh, kolom No | Kegiatan | Jadwal, tanggal lengkap
// "25 November s.d. 09 Desember 2026"). Dipilih pengguna 2026-12-06. Harus muat di HP tanpa geser
// ke samping: teks 12px, kolom Jadwal patah rapi di "s.d.". Penanda status dibuat ringan agar tetap
// mirip lampiran: baris berjalan hijau muda dan baris SKD emas muda (dengan keterangan warna di bawah
// tabel dan teks status untuk pembaca layar), tahap yang lewat diredupkan.
import { useRef } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog } from './Dialog.jsx';
import { rentang } from '../lib/jadwal.js';
import { KACA_TERANG } from '../lib/halaman.js';

/** Garis sel tabel: kanan + bawah (kiri & atas dari tabel/kepala), supaya kepala menempel tetap bergaris. */
const SEL = 'border-b border-r border-slate-400 px-1.5 py-1.5 align-middle sm:px-2.5 sm:py-2';

// Teks bagian tabel = 0,85 × ukuran biasa (dipilih pengguna 2026-12-06, agar tabel lebih ringkas
// seperti lampiran cetak): 12px → 10,2px dan 14px → 11,9px; judul 14/15px → 11,9/12,75px.
const T_KECIL = 'text-[length:calc(0.75rem*0.85)]';
const T_TABEL = 'text-[length:calc(0.75rem*0.85)] sm:text-[length:calc(0.875rem*0.85)]';
const T_JUDUL = 'text-[length:calc(0.875rem*0.85)] sm:text-[length:calc(0.9375rem*0.85)]';

/** @param {{jadwal: ReturnType<import('../lib/jadwal.js').jadwalBeranda>, dialog: ReturnType<import('./Dialog.jsx').useDialog>}} p */
export function JadwalDialog({ jadwal, dialog }) {
  const { judul, catatan, kegiatan, skd, ringkas } = jadwal;
  const adaBerjalan = kegiatan.some((k) => k.status === 'berlangsung');
  const adaSelesai = kegiatan.some((k) => k.status === 'selesai');
  const isi = useRef(null);

  function saatBuka(dlg) {
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas (kepala tabel menempel ±32px)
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
            <h3 className={`mb-2 text-center font-display font-bold leading-snug text-slate-900 ${T_JUDUL}`}>
              Jadwal Seleksi Pengadaan Calon Pegawai Negeri Sipil TA 2026
            </h3>
            <table className={`w-full border-separate border-spacing-0 border-l border-slate-400 bg-white text-left leading-snug text-slate-900 ${T_TABEL}`}>
              <caption className="sr-only">{judul}</caption>
              <thead>
                <tr className="font-bold">
                  <th scope="col" className={`${SEL} sticky top-0 z-10 w-8 border-t bg-slate-200 text-center sm:w-11`}>No</th>
                  <th scope="col" className={`${SEL} sticky top-0 z-10 border-t bg-slate-200 text-center`}>Kegiatan</th>
                  <th scope="col" className={`${SEL} sticky top-0 z-10 border-t bg-slate-200 text-center`}>Jadwal</th>
                </tr>
              </thead>
              <tbody>
                {kegiatan.map((k) => {
                  const isSkd = skd && k.no === skd.no;
                  const selesai = k.status === 'selesai';
                  const berjalan = k.status === 'berlangsung';
                  const latar = isSkd ? 'bg-emas-100' : berjalan ? 'bg-green-50' : '';
                  return (
                    <tr key={k.no} data-status={k.status} className={`${latar} ${selesai ? 'text-slate-500' : ''}`}>
                      <td className={`${SEL} text-center tabular-nums`}>{k.no}</td>
                      <td className={`${SEL} ${isSkd ? 'font-bold' : ''}`}>
                        {k.nama}
                        <span className="sr-only">{isSkd ? ' (pelaksanaan SKD)' : ''}{berjalan ? ' (sedang berlangsung)' : selesai ? ' (sudah lewat)' : ''}</span>
                      </td>
                      <td className={`${SEL} tabular-nums sm:whitespace-nowrap`}>
                        {rentang(k.awal, k.akhir).map((p, j) => (typeof p === 'string' ? p : <span key={j} className="whitespace-nowrap">{p.utuh}</span>))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Keterangan warna baris (bagian dari tampilan, pembaca layar sudah dapat teks status di sel) */}
            <p className={`mt-2 flex flex-wrap gap-x-4 gap-y-1 leading-snug text-slate-600 ${T_KECIL}`} aria-hidden="true">
              {adaBerjalan && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 border border-slate-400 bg-green-50" /> Sedang berlangsung
                </span>
              )}
              {skd && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 border border-slate-400 bg-emas-100" /> Pelaksanaan SKD
                </span>
              )}
              {adaSelesai && (
                <span className="inline-flex items-center gap-1.5">
                  <span className="font-semibold text-slate-500">Teks abu-abu</span> sudah lewat
                </span>
              )}
            </p>

            {catatan && (
              <p className={`mt-4 flex items-start gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2.5 leading-relaxed text-slate-700 shadow-xs ${T_TABEL}`}>
                <Ikon n="info" className="mt-px h-3.5 w-3.5 shrink-0 text-korpri-700" />
                {catatan}
              </p>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
