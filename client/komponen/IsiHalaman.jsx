// Isi halaman subbab: tombol mengambang di kanan bawah membuka panel daftar bagian (judul materi,
// Referensi Materi, Latihan Soal). Sengaja tidak di sidebar agar daftar materi tetap ringkas.
// Bagian yang sedang dibaca disorot saat panel dibuka (nomor bagian + garis kemajuan baca).
import { useState } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';

/**
 * Bagian materi (judul H2) bernomor 01, 02, … dalam kotak; yang sudah dilewati diwarnai muda, yang
 * sedang dibaca biru penuh, dan garis kemajuan di bawah judul panel ikut terisi. Referensi Materi dan
 * Latihan Soal dipisah di bawahnya dengan ikon (Latihan Soal + jumlah soal).
 * @param {{judulBagian: Array<{id: string, text: string, ikon?: string, jumlah?: number}>}} p
 */
export function IsiHalaman({ judulBagian }) {
  const dialog = useDialog('isi');
  const [aktif, setAktif] = useState('');
  const materi = judulBagian.filter((j) => !j.ikon);
  const tambahan = judulBagian.filter((j) => j.ikon);
  const iAktif = materi.findIndex((j) => j.id === aktif);
  // Berapa bagian materi yang sudah sampai dibaca (sampai di Referensi/Latihan = semua)
  const sampai = tambahan.some((j) => j.id === aktif) ? materi.length : iAktif + 1;

  function buka() {
    // Sorot bagian yang sedang dibaca: judul terakhir yang sudah sampai di bawah header menempel
    let kini = '';
    for (const j of judulBagian) {
      const el = document.getElementById(j.id);
      if (el && el.getBoundingClientRect().top <= 120) kini = j.id;
    }
    setAktif(kini);
    dialog.buka();
  }

  function saatBuka(dlg) {
    const a = dlg.querySelector('a[aria-current="location"]');
    if (!a) return;
    a.focus();
    a.scrollIntoView({ block: 'nearest' });
  }

  const tautan = 'flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 text-sm leading-snug text-slate-700 transition hover:bg-slate-100 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 aria-[current=location]:bg-korpri-50 aria-[current=location]:font-semibold aria-[current=location]:text-korpri-900';
  const kotak = 'grid h-7 w-7 shrink-0 place-items-center rounded-md font-display text-xs font-bold tabular-nums transition-colors';

  return (
    <>
      <button
        type="button"
        onClick={buka}
        aria-haspopup="dialog"
        aria-label="Isi halaman"
        title="Isi halaman"
        className="tombol-isi no-print fixed right-4 z-30 grid h-12 w-12 place-items-center rounded-full bg-korpri-700 text-white shadow-[0_10px_24px_-8px_rgb(14_30_54/0.6)] transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300 sm:right-6 sm:h-14 sm:w-14"
      >
        <Ikon n="isiHalaman" className="h-6 w-6" />
      </button>
      <Dialog terbuka={dialog.terbuka} onTutup={dialog.tutup} onBuka={saatBuka} latar labelledBy="isi-halaman-judul" className="isi-halaman overflow-hidden rounded-2xl bg-white p-0 text-slate-800 shadow-2xl ring-1 ring-black/5">
        <div className="flex max-h-[min(70dvh,30rem)] flex-col">
          <div className="flex items-center justify-between gap-3 py-1.5 pl-4 pr-1.5">
            <div className="min-w-0">
              <p id="isi-halaman-judul" className="font-display text-base font-extrabold text-korpri-900">Isi halaman</p>
              {materi.length > 0 && (
                <p className="text-xs text-slate-600">
                  {sampai > 0 ? `Sampai bagian ${Math.min(sampai, materi.length)} dari ${materi.length}` : `${materi.length} bagian materi`}
                </p>
              )}
            </div>
            <button type="button" onClick={dialog.tutup} className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-slate-300 text-slate-600 shadow-xs hover:bg-slate-100 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup isi halaman">
              <Ikon n="tutup" />
            </button>
          </div>
          {/* Garis kemajuan baca (sekaligus pembatas judul panel) */}
          <div className="h-[3px] shrink-0 bg-slate-200" aria-hidden="true">
            <div className="h-full rounded-r-full bg-korpri-600 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: materi.length ? `${(Math.min(sampai, materi.length) / materi.length) * 100}%` : 0 }} />
          </div>
          <nav aria-labelledby="isi-halaman-judul" className="min-h-0 overflow-y-auto overscroll-contain p-1.5">
            {materi.length > 0 && (
              <ul role="list" className="space-y-0.5">
                {materi.map((j, i) => {
                  const on = j.id === aktif;
                  const lewat = i < iAktif || (iAktif < 0 && i < sampai);
                  return (
                    <li key={j.id}>
                      <a href={`#${j.id}`} aria-current={on ? 'location' : undefined} className={tautan}>
                        <span aria-hidden="true" className={`${kotak} ${on ? 'bg-korpri-700 text-white shadow-xs' : lewat ? 'bg-korpri-100 text-korpri-700' : 'bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200'}`}>
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="min-w-0 flex-1">{j.text}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
            {tambahan.length > 0 && (
              <ul role="list" className={`space-y-0.5 ${materi.length ? 'mt-1.5 border-t border-slate-200 pt-1.5' : ''}`}>
                {tambahan.map((j) => {
                  const on = j.id === aktif;
                  return (
                    <li key={j.id}>
                      <a href={`#${j.id}`} aria-current={on ? 'location' : undefined} className={tautan}>
                        <span aria-hidden="true" className={`${kotak} ${on ? 'bg-korpri-700 text-white shadow-xs' : 'bg-emas-100 text-emas-800 ring-1 ring-inset ring-emas-200'}`}>
                          <Ikon n={j.ikon} className="h-4 w-4" />
                        </span>
                        <span className="min-w-0 flex-1">{j.text}</span>
                        {j.jumlah > 0 && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 ring-1 ring-inset ring-slate-200">{j.jumlah} soal</span>}
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </nav>
        </div>
      </Dialog>
    </>
  );
}
