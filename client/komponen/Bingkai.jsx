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
      className="sr-only z-50 rounded bg-korpri-700 px-4 py-2 font-display font-bold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
    >
      Lewati ke konten
    </a>
  );
}

const NAV = [
  { id: 'beranda', label: 'Beranda', href: '/', ikon: 'rumah' },
  { id: 'twk', label: 'TWK', href: url.subtes('twk'), ikon: 'bendera' },
  { id: 'tiu', label: 'TIU', href: url.subtes('tiu'), ikon: 'lampu' },
  { id: 'tkp', label: 'TKP', href: url.subtes('tkp'), ikon: 'orang' },
];

/**
 * Navigasi bawah di HP (di bawah md), seperti aplikasi: Beranda, tiga subtes, dan Kisi-Kisi.
 * Di layar md ke atas menu yang sama ada di header. Tinggi bar (3.5rem + garis + area aman
 * bawah iPhone) dicadangkan di bawah halaman lewat CSS (.nav-bawah di src/css/app.css), dan
 * tombol mengambang "Isi halaman" dinaikkan di atasnya.
 */
function NavBawah({ aktif, onKisi }) {
  // Tinggi tetap h-14 (3.5rem): sama dengan tinggi yang dicadangkan CSS untuk bar ini
  const item = 'flex h-14 w-full flex-col items-center justify-center gap-1 font-display text-xs font-bold leading-none transition focus:outline-hidden focus-visible:bg-korpri-50';
  const isi = (ikon, label, on) => (
    <>
      <span className={`grid h-7 w-12 place-items-center rounded transition ${on ? 'bg-korpri-100 text-korpri-800' : 'text-slate-500'}`}>
        <Ikon n={ikon} className="h-5 w-5" />
      </span>
      <span className={on ? 'text-korpri-800' : 'text-slate-600'}>{label}</span>
    </>
  );
  return (
    <nav aria-label="Navigasi utama" className="nav-bawah no-print fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <ul role="list" className="mx-auto grid max-w-lg grid-cols-5">
        {NAV.map((n) => {
          const on = n.id === aktif;
          return (
            <li key={n.id}>
              <Link to={n.href} aria-current={on ? 'page' : undefined} className={item}>{isi(n.ikon, n.label, on)}</Link>
            </li>
          );
        })}
        <li>
          <button type="button" onClick={onKisi} aria-haspopup="dialog" className={item}>{isi('tabel', 'Kisi-Kisi', false)}</button>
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
      <summary className="flex min-h-[44px] cursor-pointer list-none items-center gap-2 rounded px-1.5 py-1 hover:bg-slate-100 [&::-webkit-details-marker]:hidden" aria-label={`Menu akun ${pengguna.nama}`}>
        <span className="grid h-9 w-9 place-items-center rounded bg-emas-100 font-display text-sm font-extrabold text-emas-800 ring-1 ring-emas-300">{pengguna.nama.charAt(0)}</span>
        <span className="hidden text-sm font-semibold text-slate-700 lg:block">{pengguna.nama}</span>
        <Ikon n="chevronBawah" className="hidden h-4 w-4 text-slate-400 lg:block" />
      </summary>
      <div className="absolute right-0 top-full z-50 mt-2 w-64 rounded border border-slate-200 bg-white p-4 shadow-xl">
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
          <button type="button" onClick={pwa.pasang} className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded border border-korpri-200 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
            <Ikon n="unduh" className="h-4 w-4" /> Pasang aplikasi
          </button>
        )}
        {pwa.petunjukIos && (
          <p className="mt-3 rounded bg-korpri-50 px-3 py-2 text-xs leading-snug text-korpri-800 ring-1 ring-korpri-200">
            Pasang sebagai aplikasi: di Safari, ketuk <strong className="font-bold">Bagikan</strong> lalu <strong className="font-bold">Tambahkan ke Layar Utama</strong>.
          </p>
        )}
        {/* Keluar tetap lewat form biasa: server menghapus sesi lalu mengarahkan ke halaman masuk */}
        <form method="post" action="/keluar">
          <button type="submit" className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm font-bold text-red-700 hover:bg-red-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-300">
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
export function Header({ aktif = '', kisiSubtes, kisiTopik = '', onDaftar }) {
  const { pengguna, kisi } = useAwal();
  const bukaKisi = useBukaKisi();
  const kisiAwal = () => bukaKisi(kisiSubtes || kisi.subtes[0].id, { topik: kisiTopik });

  return (
    <>
      <header id="site-header" className="sticky top-0 z-40 min-h-[64px] border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
          <Link to="/" className="mr-auto flex items-center gap-2.5 rounded focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Materi SKD CPNS 2026 — Beranda">
            <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-11 w-11 shrink-0" />
            <span className="font-display leading-tight">
              <span className="block text-base font-extrabold text-korpri-900">Materi SKD</span>
              <span className="block text-xs font-bold tracking-wide text-emas-800">CPNS 2026</span>
            </span>
          </Link>
          {/* Di HP nav subtes dan Kisi-Kisi pindah ke navigasi bawah (NavBawah), supaya header tetap ringkas
              dan menu utama terjangkau jempol */}
          <nav aria-label="Subtes" className="hidden items-center gap-1 md:flex">
            {NAV.map((n) => {
              const on = n.id === aktif;
              return (
                <Link key={n.id} to={n.href} aria-current={on ? 'page' : undefined} className={`rounded px-3 py-2 font-display text-sm font-bold transition ${on ? 'bg-korpri-700 text-white shadow-xs' : 'text-slate-700 hover:bg-korpri-50 hover:text-korpri-800'}`}>
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <span className="mx-1 hidden h-6 w-px bg-slate-200 md:block" aria-hidden="true" />
          {onDaftar && (
            <button type="button" onClick={onDaftar} className="inline-flex min-h-[44px] items-center gap-2 rounded border border-korpri-200 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 transition hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 lg:hidden" aria-haspopup="dialog">
              <Ikon n="daftar" className="h-4 w-4" />
              <span>Daftar Materi</span>
            </button>
          )}
          <button type="button" onClick={kisiAwal} className="hidden min-h-[44px] items-center gap-2 rounded border border-emas-300 bg-emas-50 px-3 py-2 text-sm font-bold text-emas-800 transition hover:bg-emas-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-400 md:inline-flex" aria-haspopup="dialog">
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
                <Link to={c.href} className="-my-1.5 inline-flex min-h-[44px] items-center rounded underline-offset-4 hover:text-white hover:underline">{c.label}</Link>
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
    <button type="button" onClick={() => bukaKisi(subtes.id, { topik: kisiTopik })} className={`min-h-[44px] shrink-0 items-center justify-center gap-2 rounded bg-emas-500 py-2 text-sm font-bold text-korpri-950 transition hover:bg-emas-400 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-200 ${cls}`} aria-haspopup="dialog">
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
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded font-display text-base font-extrabold shadow-xs ${a.badge} ring-1 ring-white/20`}>{subtes.kode}</span>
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
