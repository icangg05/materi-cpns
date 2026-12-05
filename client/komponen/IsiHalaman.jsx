// Isi halaman subbab: tombol mengambang di kanan bawah membuka panel daftar bagian (judul materi,
// Referensi Materi, Latihan Soal). Sengaja tidak di sidebar agar daftar materi tetap ringkas.
// Bagian yang sedang dibaca disorot saat panel dibuka.
import { useState } from 'react';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';

/** @param {{judulBagian: Array<{id: string, text: string}>}} p */
export function IsiHalaman({ judulBagian }) {
  const dialog = useDialog('isi');
  const [aktif, setAktif] = useState('');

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
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 py-1.5 pl-4 pr-1.5">
            <p id="isi-halaman-judul" className="font-display text-base font-extrabold text-korpri-900">Isi halaman</p>
            <button type="button" onClick={dialog.tutup} className="grid h-11 w-11 place-items-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup isi halaman">
              <Ikon n="tutup" />
            </button>
          </div>
          <nav aria-labelledby="isi-halaman-judul" className="min-h-0 overflow-y-auto overscroll-contain p-1.5">
            <ul role="list" className="space-y-px">
              {judulBagian.map((j) => (
                <li key={j.id}>
                  <a href={`#${j.id}`} aria-current={j.id === aktif ? 'location' : undefined} className="flex min-h-11 items-start gap-2.5 rounded-lg px-3 py-2.5 text-sm leading-snug text-slate-700 transition hover:bg-slate-100 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 aria-[current=location]:bg-korpri-50 aria-[current=location]:font-semibold aria-[current=location]:text-korpri-900">
                    <span className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
                    <span className="min-w-0">{j.text}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </Dialog>
    </>
  );
}
