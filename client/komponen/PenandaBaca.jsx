// Penanda di akhir rangkuman subbab (lib/dibaca.js): begitu baris ini terlihat, subbab ditandai sudah
// dibaca, lalu barisnya mengabarkan "Sudah dibaca" beserta tombol untuk membatalkannya. Setelah
// dibatalkan, subbab tidak langsung ditandai lagi selama halaman ini masih terbuka; tombolnya berganti
// menjadi "Tandai sudah dibaca". Tidak tampil saat mode pantau.
import { useEffect, useRef, useState } from 'react';
import { Ikon } from './Ikon.jsx';
import { useDibaca, tandaiDibaca } from '../lib/dibaca.js';

export function PenandaBaca({ subtes, bab, sub }) {
  const { ada, aktif } = useDibaca(subtes);
  const dibaca = ada(bab, sub);
  const ref = useRef(null);
  const [batal, setBatal] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !aktif || batal || dibaca) return;
    // Baris harus naik melewati bar bawah HP (±5rem), bukan sekadar menyentuh tepi bawah layar
    const amati = new IntersectionObserver((entri) => entri.some((e) => e.isIntersecting) && tandaiDibaca(subtes, bab, sub, true), { rootMargin: '0px 0px -96px 0px' });
    amati.observe(el);
    return () => amati.disconnect();
  }, [aktif, batal, dibaca, subtes, bab, sub]);

  if (!aktif) return null;

  const ubah = () => {
    tandaiDibaca(subtes, bab, sub, !dibaca);
    setBatal(dibaca);
  };

  return (
    <div ref={ref} className={`no-print mt-10 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border px-4 py-3 transition-colors ${dibaca ? 'border-green-200 bg-green-50' : 'border-slate-200 bg-white shadow-xs'}`}>
      <p className="flex min-w-0 flex-[1_1_15rem] items-center gap-3" aria-live="polite">
        {dibaca ? (
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-green-600 text-white" aria-hidden="true">
            <Ikon n="cek" className="h-4 w-4" />
          </span>
        ) : (
          <span className="h-8 w-8 shrink-0 rounded-full border-2 border-dashed border-slate-300" aria-hidden="true" />
        )}
        <span className="min-w-0">
          <span className={`block font-display font-bold ${dibaca ? 'text-green-900' : 'text-slate-900'}`}>{dibaca ? 'Sudah dibaca' : 'Belum ditandai dibaca'}</span>
          <span className={`block text-sm ${dibaca ? 'text-green-800' : 'text-slate-600'}`}>{dibaca ? 'Tanda centang tampil di Daftar Materi.' : 'Tandai bila materi ini sudah selesai dibaca.'}</span>
        </span>
      </p>
      <button
        type="button"
        onClick={ubah}
        className={
          dibaca
            ? 'inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-sm font-semibold text-green-800 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-green-300'
            : 'inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-korpri-700 px-4 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300'
        }
      >
        {dibaca ? 'Tandai belum dibaca' : <><Ikon n="cek" className="h-4 w-4" /> Tandai sudah dibaca</>}
      </button>
    </div>
  );
}
