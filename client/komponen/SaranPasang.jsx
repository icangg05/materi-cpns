// Saran memasang situs sebagai aplikasi (PWA). Muncul sendiri di beranda bila browser bisa memasangnya
// dan situs belum terpasang, sebagai kartu mengambang yang tidak menghalangi halaman (bukan modal, dan
// fokus tidak dipindahkan). Muncul sekali setiap kali masuk (login): tandanya ditaruh halaman masuk dan
// dihapus lib/pwa.js begitu kartu tampil, jadi sampai masuk berikutnya kartu tidak muncul lagi.
// - Chrome/Edge: tombol "Pasang" memanggil dialog pasang bawaan browser.
// - iPhone/iPad: tidak ada dialog pasang, jadi kartunya berisi petunjuk Bagikan → Tambahkan ke Layar Utama.
// Kartu hilang saat ditutup, saat dialog pasang selesai, atau saat pindah dari beranda. Tombol
// "Pasang aplikasi" di menu akun tetap tersedia kapan saja.
import { useEffect, useState } from 'react';
import { Ikon } from './Ikon.jsx';
import { usePwa, bolehSaranPasang, catatSaranPasang } from '../lib/pwa.js';

/** Jeda setelah beranda tampil dan browser siap memasang, supaya kartu tidak muncul bersamaan dengan halaman. */
const TUNDA = 1500;

const FOKUS = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300 focus-visible:ring-offset-2 focus-visible:ring-offset-korpri-950';

export function SaranPasang() {
  const pwa = usePwa();
  const bisa = pwa.bisaPasang || pwa.petunjukIos;
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    if (!bisa || !bolehSaranPasang()) return undefined;
    const t = setTimeout(() => {
      // Diperiksa lagi saat akan tampil: tab lain bisa saja sudah menampilkannya lebih dulu
      // (tandanya dipakai bersama semua tab)
      if (bolehSaranPasang() && catatSaranPasang()) setTampil(true);
    }, TUNDA);
    return () => clearTimeout(t);
  }, [bisa]);

  if (!tampil || !bisa) return null;
  const tutup = () => setTampil(false);

  return (
    <aside
      aria-labelledby="saran-pasang-judul"
      onKeyDown={(e) => e.key === 'Escape' && tutup()}
      className="saran-pasang no-print fixed inset-x-3 bottom-[calc(var(--tinggi-nav-bawah)+0.75rem)] z-30 mx-auto max-w-sm rounded-2xl bg-korpri-950/95 p-3.5 text-white shadow-[0_12px_32px_-8px_rgb(5_12_25/0.6),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/25 backdrop-blur-md md:inset-x-auto md:bottom-6 md:right-6 md:mx-0 md:w-[22rem] md:max-w-none md:p-4"
    >
      <p className="sr-only" role="status">Saran: situs ini bisa dipasang sebagai aplikasi.</p>
      <div className="flex items-start gap-3">
        <img src="/assets/img/ikon-192.png" alt="" width="44" height="44" className="h-11 w-11 shrink-0 rounded-xl ring-1 ring-white/25" />
        <div className="min-w-0 flex-1">
          <p id="saran-pasang-judul" className="font-display font-bold leading-snug">Pasang Materi SKD sebagai aplikasi</p>
          {pwa.bisaPasang ? (
            <p className="mt-0.5 text-sm leading-snug text-korpri-100">Lebih cepat dibuka dan tampil penuh tanpa bilah browser.</p>
          ) : (
            <p className="mt-0.5 text-sm leading-snug text-korpri-100">
              Di Safari, ketuk <strong className="font-bold text-white">Bagikan</strong> lalu <strong className="font-bold text-white">Tambahkan ke Layar Utama</strong>.
            </p>
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-1.5">
        {pwa.bisaPasang ? (
          <>
            <button type="button" onClick={tutup} className={`inline-flex min-h-[44px] items-center rounded-full px-3.5 font-display text-sm font-bold text-korpri-100 transition hover:bg-white/10 hover:text-white ${FOKUS}`}>
              Nanti saja
            </button>
            <button
              type="button"
              onClick={() => {
                tutup();
                pwa.pasang();
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full bg-emas-400 px-4 font-display text-sm font-bold text-korpri-950 shadow-xs transition hover:bg-emas-300 ${FOKUS}`}
            >
              <Ikon n="unduh" className="h-4 w-4 shrink-0" /> Pasang
            </button>
          </>
        ) : (
          <button type="button" onClick={tutup} className={`inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-4 font-display text-sm font-bold text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/20 ${FOKUS}`}>
            Mengerti
          </button>
        )}
      </div>
    </aside>
  );
}
