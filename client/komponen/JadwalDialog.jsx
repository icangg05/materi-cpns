// Modal jadwal layar penuh: pita batik berisi judul dan hitung mundur SKD, lalu tabel jadwal bergaya
// tabel materi (kartu putih membulat, kepala biru tua yang menempel saat digulir, garis antarbaris saja).
// Tetap tabel No | Kegiatan | Jadwal dengan tanggal lengkap seperti pengumuman resmi ("25 November s.d.
// 09 Desember 2026"); gaya tiruan lampiran cetak (garis kotak penuh, teks 0,85×) diganti atas permintaan
// pengguna 2026-12-09. Teks ukuran biasa dan ikut pengaturan ukuran teks. Status ditulis di barisnya
// sendiri, jadi tidak perlu keterangan warna: tahap lewat bertanda centang dan diredupkan, tahap berjalan
// berpil "Berlangsung", baris SKD emas dengan sisa hari. Harus muat di HP tanpa geser ke samping.
import { useRef } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog } from './Dialog.jsx';
import { rentang } from '../lib/jadwal.js';
import { KACA_TERANG } from '../lib/halaman.js';

/** Penanda nomor tahap: centang bila sudah lewat, emas untuk SKD, hijau bila berjalan, garis bila nanti. */
function PenandaNo({ k, isSkd }) {
  const selesai = k.status === 'selesai';
  const warna = selesai
    ? 'bg-slate-100 text-slate-500'
    : isSkd
      ? 'bg-emas-400 text-korpri-950'
      : k.status === 'berlangsung'
        ? 'bg-green-600 text-white'
        : 'bg-white text-slate-600 ring-1 ring-inset ring-slate-300';
  return (
    <span className={`inline-grid h-[1.9em] min-w-[1.9em] place-items-center rounded-full px-1 font-display text-xs font-bold tabular-nums ${warna}`}>
      {selesai ? <><Ikon n="cek" className="h-[1.1em] w-[1.1em]" /><span className="sr-only">{k.no}</span></> : k.no}
    </span>
  );
}

const PIL = 'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-display text-xs font-bold';

/** @param {{jadwal: ReturnType<import('../lib/jadwal.js').jadwalBeranda>, dialog: ReturnType<import('./Dialog.jsx').useDialog>}} p */
export function JadwalDialog({ jadwal, dialog }) {
  const { judul, catatan, kegiatan, skd, ringkas } = jadwal;
  const isi = useRef(null);

  function saatBuka(dlg) {
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas (di bawah kepala tabel yang menempel)
    const w = isi.current;
    const baris = [...dlg.querySelectorAll('tr[data-status]')];
    const idx = baris.findIndex((r) => r.dataset.status !== 'selesai');
    w.scrollTop = 0;
    const kepala = dlg.querySelector('thead')?.offsetHeight || 0;
    if (idx > 3) w.scrollTop = baris[idx].getBoundingClientRect().top - w.getBoundingClientRect().top - kepala - 12;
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
          <div className="mx-auto max-w-3xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pt-6">
            {/* overflow-clip (bukan hidden): sudut tetap terpotong, tetapi kepala tabel masih bisa menempel
                pada wadah gulir di atasnya. @container (em = ukuran teks kartu): di bawah 25em (HP kecil
                atau teks besar) kolom Jadwal pindah ke bawah nama kegiatan, supaya tidak ada yang patah per kata. */}
            <div className="@container overflow-clip rounded-xl border border-slate-200 bg-white text-sm shadow-xs">
              <div className="flex items-baseline justify-between gap-3 px-3 py-3 sm:px-5">
                <h3 className="font-display font-bold leading-snug text-slate-900">Jadwal Seleksi Pengadaan Calon Pegawai Negeri Sipil TA 2026</h3>
                <p className="shrink-0 tabular-nums text-slate-500">{kegiatan.length} tahap</p>
              </div>
              <table className="w-full border-collapse text-left leading-snug text-slate-800">
                <caption className="sr-only">{judul}</caption>
                <thead className="font-display text-white">
                  <tr>
                    <th scope="col" className="sticky top-0 z-10 w-px whitespace-nowrap bg-korpri-800 py-2.5 pl-3 pr-2 text-center font-bold sm:pl-5 sm:pr-3">No</th>
                    <th scope="col" className="sticky top-0 z-10 bg-korpri-800 py-2.5 pr-3 font-bold">Kegiatan<span className="@min-[25em]:hidden"> &amp; jadwal</span></th>
                    <th scope="col" className="sticky top-0 z-10 hidden bg-korpri-800 py-2.5 pr-3 font-bold @min-[25em]:table-cell sm:pr-5">Jadwal</th>
                  </tr>
                </thead>
                <tbody>
                  {kegiatan.map((k) => {
                    const isSkd = skd && k.no === skd.no;
                    const selesai = k.status === 'selesai';
                    const berjalan = k.status === 'berlangsung';
                    const latar = isSkd ? 'bg-emas-50' : berjalan ? 'bg-green-50' : '';
                    const tanggal = rentang(k.awal, k.akhir).map((p, j) => (typeof p === 'string' ? p : <span key={j} className="whitespace-nowrap">{p.utuh}</span>));
                    return (
                      <tr key={k.no} data-status={k.status} className={`border-b border-slate-100 last:border-0 ${latar} ${selesai ? 'text-slate-500' : ''}`}>
                        <td className="py-2.5 pl-3 pr-2 text-center align-middle sm:pl-5 sm:pr-3"><PenandaNo k={k} isSkd={isSkd} /></td>
                        <td className="py-2.5 pr-3 align-middle">
                          <span className={isSkd ? 'font-bold text-slate-900' : ''}>{k.nama}</span>
                          <span className="sr-only">{selesai ? ' (sudah lewat)' : ''}</span>
                          {/* Kartu sempit dibanding ukuran teks: kolom Jadwal disembunyikan, tanggal di sini */}
                          <span className={`mt-0.5 block tabular-nums @min-[25em]:hidden ${selesai ? '' : 'text-slate-600'}`}>{tanggal}</span>
                          {(berjalan || (isSkd && ringkas.angka)) && (
                            <span className="mt-1.5 flex flex-wrap gap-1.5">
                              {berjalan && (
                                <span className={`${PIL} bg-green-100 text-green-800`}>
                                  <span className="h-1.5 w-1.5 rounded-full bg-green-600" aria-hidden="true" />Berlangsung
                                </span>
                              )}
                              {isSkd && !berjalan && ringkas.angka && <span className={`${PIL} bg-emas-200 text-emas-800`}>{ringkas.angka} hari lagi</span>}
                            </span>
                          )}
                        </td>
                        <td className={`hidden py-2.5 pr-3 align-middle tabular-nums @min-[25em]:table-cell sm:whitespace-nowrap sm:pr-5 ${selesai ? '' : 'text-slate-700'}`}>{tanggal}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {catatan && (
                <p className="flex items-start gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2.5 leading-relaxed text-slate-600 sm:px-5">
                  <Ikon n="info" className="mt-[0.2em] h-[1.1em] w-[1.1em] shrink-0 text-korpri-700" />
                  {catatan}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
