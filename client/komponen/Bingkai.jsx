// Bingkai halaman: header, footer, pita subtes (breadcrumb), dan tautan lewati ke konten.
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { useAwal } from '../data.js';
import { usePwa } from '../lib/pwa.js';
import { useBukaKisi } from './KisiDialog.jsx';
import { url, aksen, totalSoal } from '../../shared/materi.js';

/** Lewati ke konten: memindah fokus tanpa menambah entri riwayat. */
export function LewatiKonten({ ke }) {
  return (
    <a
      href={`#${ke}`}
      onClick={(e) => {
        e.preventDefault();
        const el = document.getElementById(ke);
        el?.focus({ preventScroll: true });
        el?.scrollIntoView({ block: 'start' });
      }}
      className="sr-only z-50 rounded-full bg-korpri-700 px-4 py-2 font-display font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
    >
      Lewati ke konten
    </a>
  );
}

const NAV = [
  { id: 'beranda', label: 'Beranda', nama: 'Beranda', href: '/', ikon: 'beranda' },
  { id: 'twk', label: 'TWK', nama: 'TWK: Tes Wawasan Kebangsaan', href: url.subtes('twk'), ikon: 'perisaiBintang' },
  { id: 'tiu', label: 'TIU', nama: 'TIU: Tes Intelegensia Umum', href: url.subtes('tiu'), ikon: 'otak' },
  { id: 'tkp', label: 'TKP', nama: 'TKP: Tes Karakteristik Pribadi', href: url.subtes('tkp'), ikon: 'hatiTangan' },
];

// Menu aktif yang terakhir digambar bar bawah. Tiap halaman memasang Header (dan bar ini) sendiri,
// jadi bar yang baru dimulai dari menu lama lalu bergeser ke menu baru: animasi pindah menu.
let aktifTerakhir = null;

/**
 * Navigasi bawah di HP (di bawah md), seperti aplikasi: Beranda, tiga subtes, dan Kisi-Kisi.
 * Pil kaca biru korpri-800 yang mengambang di atas halaman. Menu tidak aktif berupa lingkaran ikon
 * (nama lengkap di aria-label); menu aktif melebar jadi pil putih berisi ikon + nama menu, dengan
 * transisi lebar (flex-grow), warna, dan label yang memudar masuk (dimatikan bila gerak dikurangi).
 * Di layar md ke atas menu yang sama ada di header. Ruang bar (pil 3.5rem + jarak 0.75rem dari
 * bawah + area aman iPhone) dicadangkan di bawah halaman lewat CSS (.nav-bawah di
 * src/css/app.css), dan tombol mengambang "Isi halaman" dinaikkan di atasnya.
 */
function NavBawah({ aktif, onKisi }) {
  // Yang digambar: mulai dari menu halaman sebelumnya, lalu satu frame kemudian ke menu halaman ini
  const [tampil, setTampil] = useState(() => aktifTerakhir ?? aktif);
  useEffect(() => {
    aktifTerakhir = aktif;
    if (tampil === aktif) return;
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setTampil(aktif));
    });
    return () => cancelAnimationFrame(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aktif]);

  // Tinggi pil 3.5rem: tombol h-11 + padding p-1.5 (di bawah 360px: h-10 + p-2 agar label menu aktif
  // tetap muat), sama dengan --tinggi-nav-bawah di CSS
  const gerak = 'duration-300 ease-out motion-reduce:transition-none';
  const fokus = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300 focus-visible:ring-offset-2 focus-visible:ring-offset-korpri-800';
  const tombol = (on) =>
    `flex h-11 w-full items-center justify-center overflow-hidden rounded-full font-display text-sm font-bold transition-[background-color,color,box-shadow] max-[359px]:h-10 ${gerak} ${fokus} ${
      on
        ? 'bg-white px-3 text-korpri-700 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.45)]'
        : 'bg-white/10 text-korpri-100 ring-1 ring-inset ring-white/15 hover:bg-white/20 hover:text-white active:bg-white/25'
    }`;
  const sel = (on) => `min-w-0 shrink-0 basis-11 transition-[flex-grow] max-[359px]:basis-10 ${gerak} ${on ? 'grow' : 'grow-0'}`;
  const adaAktif = NAV.some((n) => n.id === tampil);
  return (
    <nav aria-label="Navigasi utama" className="nav-bawah no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto max-w-sm rounded-full bg-korpri-800/90 p-1.5 shadow-[0_12px_32px_-8px_rgb(14_30_54/0.55)] ring-1 ring-white/15 backdrop-blur-md max-[359px]:inset-x-2 max-[359px]:p-2 md:hidden">
      <ul role="list" className={`flex items-center gap-1.5 max-[359px]:gap-1 ${adaAktif ? '' : 'justify-between'}`}>
        {NAV.map((n) => {
          const on = n.id === tampil;
          return (
            <li key={n.id} className={sel(on)}>
              <Link to={n.href} aria-label={n.nama} title={n.nama} aria-current={n.id === aktif ? 'page' : undefined} className={tombol(on)}>
                <Ikon n={n.ikon} className="h-[22px] w-[22px] shrink-0" />
                {/* Label selalu ada (agar bisa memudar masuk/keluar); nama aksesibel dari aria-label */}
                <span aria-hidden="true" className={`label-nav overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] ${gerak} ${on ? 'ml-2 max-w-24 opacity-100 max-[359px]:ml-1.5' : 'ml-0 max-w-0 opacity-0'}`}>{n.label}</span>
              </Link>
            </li>
          );
        })}
        <li className={sel(false)}>
          <button type="button" onClick={onKisi} aria-haspopup="dialog" aria-label="Kisi-Kisi SKD CPNS 2026" title="Kisi-Kisi SKD CPNS 2026" className={tombol(false)}>
            <Ikon n="papanKlip" className="h-[22px] w-[22px] shrink-0" />
          </button>
        </li>
      </ul>
    </nav>
  );
}

/** Menu akun: <details> yang tertutup saat klik di luar, Esc, atau pindah halaman. */
function MenuAkun({ pengguna }) {
  const [buka, setBuka] = useState(false);
  const ref = useRef(null);
  const location = useLocation();
  const pwa = usePwa();

  useEffect(() => setBuka(false), [location.pathname]);
  useEffect(() => {
    if (!buka) return;
    const saatKlik = (e) => !ref.current?.contains(e.target) && setBuka(false);
    const saatTombol = (e) => {
      if (e.key !== 'Escape') return;
      setBuka(false);
      ref.current?.querySelector('summary')?.focus();
    };
    document.addEventListener('click', saatKlik);
    document.addEventListener('keydown', saatTombol);
    return () => {
      document.removeEventListener('click', saatKlik);
      document.removeEventListener('keydown', saatTombol);
    };
  }, [buka]);

  return (
    <details ref={ref} className="relative" open={buka} onToggle={(e) => setBuka(e.currentTarget.open)}>
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-full p-1 hover:bg-slate-100 md:min-h-[44px] lg:pr-2.5 [&::-webkit-details-marker]:hidden" aria-label={`Menu akun ${pengguna.nama}`}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-emas-100 md:h-9 md:w-9 font-display text-sm font-extrabold text-emas-800 ring-1 ring-emas-300">{pengguna.nama.charAt(0)}</span>
        <span className="hidden text-sm font-semibold text-slate-700 lg:block">{pengguna.nama}</span>
        <Ikon n="chevronBawah" className="hidden h-4 w-4 text-slate-400 lg:block" />
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
        <p className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">Masuk sebagai</p>
        <p className="mt-0.5 text-base font-bold text-slate-900">{pengguna.nama}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <Ikon n="jam" className="h-3.5 w-3.5" /> {pengguna.ingat ? 'Perangkat ini diingat' : 'Sampai browser ditutup, maks. 12 jam'}
        </p>
        <Link to="/info-login" className="mt-3 inline-flex min-h-[32px] items-center gap-1 text-sm font-semibold text-korpri-700 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
          Lihat riwayat masuk <Ikon n="chevron" className="h-4 w-4" />
        </Link>
        {/* Muncul bila browser bisa memasang situs ini sebagai aplikasi (lib/pwa.js) */}
        {pwa.bisaPasang && (
          <button type="button" onClick={pwa.pasang} className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-korpri-200 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
            <Ikon n="unduh" className="h-4 w-4" /> Pasang aplikasi
          </button>
        )}
        {pwa.petunjukIos && (
          <p className="mt-3 rounded-lg bg-korpri-50 px-3 py-2 text-xs leading-snug text-korpri-800 ring-1 ring-korpri-200">
            Pasang sebagai aplikasi: di Safari, ketuk <strong className="font-bold">Bagikan</strong> lalu <strong className="font-bold">Tambahkan ke Layar Utama</strong>.
          </p>
        )}
        {/* Keluar tetap lewat form biasa: server menghapus sesi lalu mengarahkan ke halaman masuk */}
        <form method="post" action="/keluar">
          <button type="submit" className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-300">
            <Ikon n="keluar" className="h-4 w-4" /> Keluar
          </button>
        </form>
      </div>
    </details>
  );
}

/**
 * @param {object} p
 * @param {string} p.aktif        'beranda' | id subtes | ''
 * @param {string} [p.kisiSubtes] tab yang dibuka tombol Kisi-Kisi
 * @param {string} [p.kisiTopik]  poin kisi-kisi yang langsung dibuka
 * @param {() => void} [p.onDaftar] tampilkan tombol "Daftar Materi" (di bawah lg) yang membuka drawer
 */
/**
 * Header menyingkir saat halaman digulir ke bawah (ruang baca lebih luas) dan kembali saat digulir
 * ke atas. Tetap tampil di dekat puncak halaman, saat menu akun terbuka, dan saat fokus keyboard ada
 * di dalamnya. Gerak kecil (< 8px) diabaikan agar tidak berkedip saat jari bergetar.
 */
function useSembunyiSaatGulir(ref) {
  const [sembunyi, setSembunyi] = useState(false);
  useEffect(() => {
    let patokan = scrollY;
    let jadwal = 0;
    const periksa = () => {
      jadwal = 0;
      const y = scrollY;
      const h = ref.current;
      // Fokus keyboard (bukan sisa klik/fokus yang dikembalikan dialog) atau menu akun yang terbuka
      const tahan = h?.querySelector(':focus-visible, details[open]');
      if (y < 80 || tahan) setSembunyi(false);
      else if (y > patokan + 8) setSembunyi(true);
      else if (y < patokan - 8) setSembunyi(false);
      else return;
      patokan = y;
    };
    const saatGulir = () => {
      if (!jadwal) jadwal = requestAnimationFrame(periksa);
    };
    addEventListener('scroll', saatGulir, { passive: true });
    return () => {
      removeEventListener('scroll', saatGulir);
      cancelAnimationFrame(jadwal);
    };
  }, [ref]);
  return [sembunyi, setSembunyi];
}

export function Header({ aktif = '', kisiSubtes, kisiTopik = '', onDaftar }) {
  const { pengguna, kisi } = useAwal();
  const refHeader = useRef(null);
  const [sembunyi, setSembunyi] = useSembunyiSaatGulir(refHeader);
  const bukaKisi = useBukaKisi();
  const kisiAwal = () => bukaKisi(kisiSubtes || kisi.subtes[0].id, { topik: kisiTopik });

  return (
    <>
      {/* HP: 56px dengan logo 36px supaya ruang baca lebih lega; md ke atas 64px. Menyingkir ke atas
          saat digulir ke bawah (useSembunyiSaatGulir); data-sembunyi dipakai CSS sidebar desktop. */}
      <header
        id="site-header"
        ref={refHeader}
        data-sembunyi={sembunyi ? '' : undefined}
        onFocusCapture={() => setSembunyi(false)}
        className={`sticky top-0 z-40 border-b border-slate-200 bg-white transition-transform duration-300 ease-out motion-reduce:transition-none ${sembunyi ? '-translate-y-full' : ''}`}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6 md:h-16">
          <Link to="/" className="mr-auto flex items-center gap-2 rounded-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 md:gap-2.5" aria-label="Materi SKD CPNS 2026 — Beranda">
            <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-9 w-9 shrink-0 md:h-11 md:w-11" />
            <span className="font-display leading-tight">
              <span className="block text-[15px] font-extrabold text-korpri-900 md:text-base">Materi SKD</span>
              <span className="block text-[11px] font-bold tracking-wide text-emas-800 md:text-xs">CPNS 2026</span>
            </span>
          </Link>
          {/* Di HP nav subtes dan Kisi-Kisi pindah ke navigasi bawah (NavBawah), supaya header tetap ringkas
              dan menu utama terjangkau jempol */}
          <nav aria-label="Subtes" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const on = n.id === aktif;
              return (
                <Link key={n.id} to={n.href} aria-current={on ? 'page' : undefined} className={`rounded-full px-3 py-2 font-display text-sm font-bold transition ${on ? 'bg-korpri-700 text-white shadow-xs' : 'text-slate-700 hover:bg-korpri-50 hover:text-korpri-800'}`}>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <span className="mx-1 hidden h-6 w-px bg-slate-200 md:block" aria-hidden="true" />
          {onDaftar && (
            <button type="button" onClick={onDaftar} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-korpri-200 bg-korpri-50 px-3.5 py-1.5 text-sm font-bold text-korpri-800 transition hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 lg:hidden" aria-haspopup="dialog">
              <Ikon n="daftar" className="h-4 w-4" />
              <span>Daftar Materi</span>
            </button>
          )}
          <button type="button" onClick={kisiAwal} className="hidden min-h-[44px] items-center gap-2 rounded-full border border-emas-300 bg-emas-50 px-3 py-2 text-sm font-bold text-emas-800 transition hover:bg-emas-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-400 md:inline-flex" aria-haspopup="dialog">
            <Ikon n="tabel" className="h-4 w-4" />
            <span>Kisi-Kisi</span>
          </button>
          <MenuAkun pengguna={pengguna} />
        </div>
      </header>
      <NavBawah aktif={aktif} onKisi={kisiAwal} />
    </>
  );
}

export function Footer() {
  return (
    <footer id="site-footer" className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 text-center text-sm text-slate-600 sm:px-6">
        <p>
          <span className="font-bold text-korpri-800">Materi SKD CPNS 2026</span> · Dikembangkan oleh <span className="font-semibold text-slate-800">Ilmi Faizan</span>
        </p>
      </div>
    </footer>
  );
}

/**
 * Pita subtes. Ringkasan: identitas subtes + tombol Kisi-Kisi. Subbab: satu baris breadcrumb +
 * Kisi-Kisi, supaya layar pertama di HP langsung berisi materi.
 * @param {object} p
 * @param {Array<{label: string, href?: string}>} p.jejak setelah "Beranda › KODE"; kosong = ringkasan
 */
export function Pita({ subtes, adaBab, jejak = [], kisiTopik = '' }) {
  const bukaKisi = useBukaKisi();
  const a = aksen(subtes.id);
  const ringkas = jejak.length > 0;
  const crumbs = [{ label: 'Beranda', href: '/' }, { label: subtes.kode, href: ringkas ? url.subtes(subtes.id) : null }, ...jejak];
  const chev = <Ikon n="chevron" className="h-3.5 w-3.5 text-korpri-300" />;

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol role="list" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-korpri-100">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          // Di pita ringkas (HP), "Beranda" disembunyikan agar jejak muat satu baris (logo tetap ke beranda),
          // dan judul subbab hanya untuk pembaca layar karena sudah menjadi h1 tepat di bawahnya
          const sembunyi = ringkas && i === 0 ? 'hidden sm:flex' : ringkas && last ? 'sr-only sm:not-sr-only sm:flex' : 'flex';
          const pemisah = i && !(ringkas && i === 1) ? chev : i ? <span className="hidden sm:inline">{chev}</span> : null;
          return (
            <li key={i} className={`${sembunyi} items-center gap-1.5`}>
              {pemisah}
              {c.href && !last ? (
                <Link to={c.href} className="-my-1.5 inline-flex min-h-[44px] items-center rounded-md underline-offset-4 hover:text-white hover:underline">{c.label}</Link>
              ) : (
                <span className="font-semibold text-white" aria-current={last ? 'page' : undefined}>{c.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );

  // display & padding datang dari pemanggil: di Tailwind v4 kelas yang bertabrakan tidak bisa saling timpa lewat urutan
  const tombolKisi = (cls) => adaBab && (
    <button type="button" onClick={() => bukaKisi(subtes.id, { topik: kisiTopik })} className={`min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-emas-500 py-2 text-sm font-bold text-korpri-950 transition hover:bg-emas-400 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-200 ${cls}`} aria-haspopup="dialog">
      <Ikon n="tabel" className="h-4 w-4" /> Kisi-Kisi<span className="sr-only"> {subtes.kode}</span>
    </button>
  );

  return (
    <section id="pita" className="bg-batik text-white">
      {ringkas ? (
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          {breadcrumb}
          {tombolKisi('inline-flex px-3')}
        </div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
          {breadcrumb}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold shadow-xs ${a.badge} ring-1 ring-white/20`}>{subtes.kode}</span>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold leading-tight tracking-tight sm:text-xl/[1.575rem]">{subtes.nama}</p>
                <p className="text-sm text-korpri-100">{totalSoal(subtes)} soal di ujian · {subtes.topik.length} poin kisi-kisi</p>
              </div>
            </div>
            {tombolKisi('hidden px-4 sm:inline-flex')}
          </div>
          {tombolKisi('mt-4 inline-flex w-full px-4 sm:hidden')}
        </div>
      )}
    </section>
  );
}
