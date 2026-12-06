// Modal jadwal layar penuh, mengikuti tema aplikasi: pita batik berisi judul dan hitung mundur SKD,
// lalu linimasa tahap seleksi yang dikelompokkan per bulan (judul bulan menempel saat digulir).
// Tiap tahap: ubin tanggal mulai, nama, rentang tanggal, dan lama (hari). Status mudah dibedakan
// tanpa bergantung warna saja: tahap selesai diredupkan + tanda centang + teks "sudah lewat" untuk
// pembaca layar, tahap berjalan berlencana "Berlangsung", pelaksanaan SKD berlencana "SKD" emas.
import { useRef } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog } from './Dialog.jsx';
import { tgl, rentang, tglAngka, bulanPendek, bulanTahun, lamaHari } from '../lib/jadwal.js';
import { KACA_TERANG } from '../lib/halaman.js';

const LENCANA = 'shrink-0 whitespace-nowrap rounded-full px-2 py-px font-display text-xs font-bold uppercase tracking-wide';

/** Warna ubin tanggal dan kartu per status (SKD didahulukan). */
function gayaTahap(k, isSkd) {
  if (isSkd) return { ubin: 'bg-emas-500 text-korpri-950 shadow-xs', kartu: 'border-emas-400 bg-emas-50' };
  if (k.status === 'berlangsung') return { ubin: 'bg-green-700 text-white shadow-xs', kartu: 'border-green-500 bg-white ring-2 ring-green-100' };
  if (k.status === 'selesai') return { ubin: 'bg-slate-200 text-slate-600', kartu: 'border-slate-200 bg-white' };
  return { ubin: 'bg-white text-korpri-800 ring-1 ring-inset ring-slate-300', kartu: 'border-slate-300 bg-white' };
}

/** @param {{jadwal: ReturnType<import('../lib/jadwal.js').jadwalBeranda>, dialog: ReturnType<import('./Dialog.jsx').useDialog>}} p */
export function JadwalDialog({ jadwal, dialog }) {
  const { judul, catatan, kegiatan, skd, ringkas, kini } = jadwal;
  const isi = useRef(null);
  const berjalan = kegiatan.filter((k) => k.status === 'berlangsung');
  const nSelesai = kegiatan.filter((k) => k.status === 'selesai').length;
  // Kemajuan seleksi menurut tanggal (bukan kemajuan belajar): bar terisi sampai hari ini, dan
  // judulnya menyebut tahap yang sedang berjalan, bukan "0 tahap selesai" yang terbaca seperti nol
  const mulai = kegiatan[0]?.awal;
  const akhir = kegiatan.reduce((m, k) => (k.akhir > m ? k.akhir : m), mulai);
  const persen = mulai && akhir > mulai ? Math.min(100, Math.max(0, ((kini - mulai) / (akhir - mulai)) * 100)) : 0;
  const noBerjalan = berjalan.map((k) => k.no);
  const urut = noBerjalan.length > 1 && noBerjalan.every((n, i) => !i || n === noBerjalan[i - 1] + 1);
  const teksKemajuan = berjalan.length
    ? `Tahap ${urut ? `${noBerjalan[0]}–${noBerjalan.at(-1)}` : noBerjalan.join(', ')} dari ${kegiatan.length} sedang berjalan`
    : `${nSelesai} dari ${kegiatan.length} tahap selesai`;

  // Kelompok per bulan tanggal mulai (urutan tahap tetap seperti di jadwal)
  const grup = [];
  for (const k of kegiatan) {
    const kunci = `${k.awal.getUTCFullYear()}-${k.awal.getUTCMonth()}`;
    let g = grup.at(-1);
    if (!g || g.kunci !== kunci) grup.push((g = { kunci, label: bulanTahun(k.awal), isi: [] }));
    g.isi.push(k);
  }

  function saatBuka(dlg) {
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas (judul bulan menempel ±48px)
    const w = isi.current;
    const tahap = [...dlg.querySelectorAll('li[data-status]')];
    const idx = tahap.findIndex((r) => r.dataset.status !== 'selesai');
    w.scrollTop = 0;
    if (idx > 2) w.scrollTop = tahap[idx].getBoundingClientRect().top - w.getBoundingClientRect().top - 64;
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
          <div className="mx-auto max-w-3xl px-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6">
            {/* Kemajuan seleksi + tahap yang berjalan hari ini */}
            <section aria-label="Kemajuan seleksi" className="mt-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs">
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <p className="font-semibold text-slate-900">{teksKemajuan}</p>
                {skd && <p className="shrink-0 text-slate-600">SKD: tahap {skd.no}</p>}
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                <div className="h-full rounded-full bg-korpri-600" style={{ width: `${persen}%` }} />
              </div>
              <div className="mt-1 flex justify-between text-xs text-slate-600" aria-hidden="true">
                <span>{mulai && tgl(mulai)}</span>
                <span>{akhir && tgl(akhir)}</span>
              </div>
              {berjalan.length > 0 && (
                <div className="mt-3 border-t border-slate-200 pt-3">
                  <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-green-800">
                    <span className="h-2 w-2 rounded-full bg-green-600" aria-hidden="true" /> Sedang berlangsung
                  </p>
                  <ul role="list" className="mt-1.5 space-y-1 text-sm leading-snug">
                    {berjalan.map((k) => (
                      <li key={k.no}>
                        <span className="font-semibold text-slate-900">{k.nama}</span> <span className="whitespace-nowrap text-slate-600">· s.d. {tgl(k.akhir)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {grup.map((g) => (
              <section key={g.kunci} aria-labelledby={`jadwal-bulan-${g.kunci}`}>
                <h3 id={`jadwal-bulan-${g.kunci}`} className="sticky top-0 z-20 -mx-4 bg-latar px-4 pb-2 pt-5 font-display text-xs font-bold uppercase tracking-wider text-slate-600 sm:-mx-6 sm:px-6">
                  {g.label}
                </h3>
                <ol role="list">
                  {g.isi.map((k, i) => {
                    const isSkd = skd && k.no === skd.no;
                    const selesai = k.status === 'selesai';
                    const gaya = gayaTahap(k, isSkd);
                    return (
                      <li key={k.no} data-status={k.status} className="relative flex gap-3 pb-3">
                        {/* Garis linimasa ke tahap berikutnya di bulan yang sama */}
                        {i < g.isi.length - 1 && <span className="absolute bottom-0 left-[21px] top-12 w-0.5 bg-slate-300" aria-hidden="true" />}
                        <span className={`relative flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-xl font-display leading-none ${gaya.ubin}`} aria-hidden="true">
                          <span className="text-lg font-extrabold tabular-nums">{tglAngka(k.awal)}</span>
                          <span className="mt-0.5 text-xs font-bold uppercase">{bulanPendek(k.awal)}</span>
                        </span>
                        <div className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 shadow-xs ${gaya.kartu}`}>
                          {/* Lencana ikut membungkus: bila turun baris, rata kiri dengan nama (tanpa jorokan) */}
                          <p className={`flex flex-wrap items-center gap-x-1.5 gap-y-1 font-display font-bold leading-snug ${selesai ? 'text-slate-600' : 'text-slate-900'}`}>
                            <span>
                              {k.nama}
                              {selesai && <span className="sr-only"> (sudah lewat)</span>}
                            </span>
                            {isSkd && <span className={`${LENCANA} bg-emas-500 text-korpri-950`}>SKD</span>}
                            {k.status === 'berlangsung' && <span className={`${LENCANA} bg-green-700 text-white`}>Berlangsung</span>}
                          </p>
                          {/* Rentang tanggal sebaris sendiri (tidak terpotong di tengah tanggal), lalu nomor tahap & lamanya */}
                          <p className={`mt-1 text-sm font-semibold leading-snug tabular-nums ${selesai ? 'text-slate-500' : 'text-slate-800'}`}>
                            {rentang(k.awal, k.akhir).map((p, j) => (typeof p === 'string' ? p : <span key={j} className="whitespace-nowrap">{p.utuh}</span>))}
                          </p>
                          <p className={`mt-0.5 flex items-center gap-1.5 text-xs leading-snug ${selesai ? 'text-slate-500' : 'text-slate-600'}`}>
                            {selesai && <Ikon n="cek" className="h-3.5 w-3.5 shrink-0" />}
                            <span>{selesai ? 'Selesai · ' : ''}Tahap {k.no} · {lamaHari(k.awal, k.akhir)} hari</span>
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}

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
