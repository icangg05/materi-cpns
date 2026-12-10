// Saran memasang situs sebagai aplikasi (PWA). Muncul setiap kali masuk (login), langsung di halaman
// mana pun yang terbuka, bila browser bisa memasang situs dan situs belum terpasang. Kartunya
// mengambang dan tidak menghalangi halaman (bukan modal, dan fokus tidak dipindahkan).
// Dipasang di Akar.jsx, jadi kartu tetap ada saat pindah halaman (dan saat halaman dimuat ulang) sampai
// salah satu tombolnya ditekan; sesudah itu baru muncul lagi setelah masuk berikutnya (lib/pwa.js).
// - Chrome/Edge: tombol "Pasang" memanggil dialog pasang bawaan browser; "Nanti saja" menutup.
// - iPhone/iPad: tidak ada dialog pasang, jadi kartunya berisi petunjuk Bagikan → Tambahkan ke Layar
//   Utama dengan tombol "Mengerti".
// Letaknya (di atas bar bawah HP, di atas tombol "Isi halaman", disembunyikan selama ujian Mini Tryout)
// diatur di src/css/app.css. Tombol "Pasang aplikasi" di menu akun tetap tersedia kapan saja.
import { Ikon } from './Ikon.jsx';
import { usePwa, usePerluSaranPasang, tutupSaranPasang } from '../lib/pwa.js';

const FOKUS = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300 focus-visible:ring-offset-2 focus-visible:ring-offset-korpri-950';

export function SaranPasang() {
  const pwa = usePwa();
  const perlu = usePerluSaranPasang();
  if (!perlu || !(pwa.bisaPasang || pwa.petunjukIos)) return null;

  return (
    <aside
      aria-labelledby="saran-pasang-judul"
      onKeyDown={(e) => e.key === 'Escape' && tutupSaranPasang()}
      className="saran-pasang tema-asli no-print fixed inset-x-3 z-30 mx-auto max-w-sm rounded-2xl bg-korpri-950/95 p-3.5 text-white shadow-[0_12px_32px_-8px_rgb(5_12_25/0.6),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/25 backdrop-blur-md md:inset-x-auto md:right-6 md:mx-0 md:w-[22rem] md:max-w-none md:p-4"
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
            <button type="button" onClick={tutupSaranPasang} className={`inline-flex min-h-[44px] items-center rounded-full px-3.5 font-display text-sm font-bold text-korpri-100 transition hover:bg-white/10 hover:text-white ${FOKUS}`}>
              Nanti saja
            </button>
            <button
              type="button"
              onClick={() => {
                pwa.pasang();
                tutupSaranPasang();
              }}
              className={`inline-flex min-h-[44px] items-center gap-2 rounded-full bg-emas-400 px-4 font-display text-sm font-bold text-korpri-950 shadow-xs transition hover:bg-emas-300 ${FOKUS}`}
            >
              <Ikon n="unduh" className="h-4 w-4 shrink-0" /> Pasang
            </button>
          </>
        ) : (
          <button type="button" onClick={tutupSaranPasang} className={`inline-flex min-h-[44px] items-center rounded-full bg-white/10 px-4 font-display text-sm font-bold text-white ring-1 ring-inset ring-white/20 transition hover:bg-white/20 ${FOKUS}`}>
            Mengerti
          </button>
        )}
      </div>
    </aside>
  );
}
