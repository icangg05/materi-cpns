// Bingkai halaman: header, footer, pita subtes (breadcrumb), dan tautan lewati ke konten.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { useAwal } from '../data.js';
import { usePwa } from '../lib/pwa.js';
import { useBukaKisi } from './KisiDialog.jsx';
import { Rangkai } from './Label.jsx';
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

// Menu aktif yang terakhir digambar. Tiap halaman memasang Header (dan bar bawah) sendiri, jadi menu
// yang baru dimulai dari menu lama lalu bergeser ke menu baru: animasi pindah menu.
let aktifTerakhir = null;

/** Menu yang digambar: mulai dari menu halaman sebelumnya, satu frame kemudian menu halaman ini. */
function useMenuBergerak(aktif) {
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
  return tampil;
}

// Gaya bersama header & bar bawah: pil kaca biru tua korpri-950 yang mengambang; menu aktif pil putih,
// menu lain lingkaran/pil tembus pandang bergaris putih tipis. Sengaja lebih gelap dari batik hero
// (korpri-800) dan bergaris putih + kilap tipis di tepi atas, supaya pil tidak menyatu dengan latar biru
// di belakangnya.
const KACA = 'rounded-full bg-korpri-950/85 shadow-[0_12px_32px_-8px_rgb(5_12_25/0.6),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/25 backdrop-blur-md';
const GERAK = 'duration-300 ease-out motion-reduce:transition-none';
const FOKUS_GELAP = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300 focus-visible:ring-offset-2 focus-visible:ring-offset-korpri-950';
const PIL_AKTIF = 'bg-white text-korpri-700 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.45)]';
const PIL_DIAM = 'bg-white/10 text-korpri-100 ring-1 ring-inset ring-white/15 hover:bg-white/20 hover:text-white active:bg-white/25';

/**
 * Navigasi bawah di HP (di bawah md), seperti aplikasi: Beranda, tiga subtes, dan Kisi-Kisi.
 * Pil kaca biru tua korpri-950 yang mengambang di atas halaman. Menu tidak aktif berupa lingkaran ikon
 * (nama lengkap di aria-label); menu aktif melebar jadi pil putih berisi ikon + nama menu, dengan
 * transisi lebar (flex-grow), warna, dan label yang memudar masuk (dimatikan bila gerak dikurangi).
 * Di layar md ke atas menu yang sama ada di header. Ruang bar (pil 3.5rem + jarak 0.75rem dari
 * bawah + area aman iPhone) dicadangkan di bawah halaman lewat CSS (.nav-bawah di
 * src/css/app.css), dan tombol mengambang "Isi halaman" dinaikkan di atasnya.
 *
 * Di halaman subtes, mengetuk pil subtes yang sedang aktif membuka Daftar Materi (`onDaftar`), seperti
 * aplikasi native: daftar materi selalu terjangkau jempol walau header sedang menyingkir.
 * Dirender lewat portal di akhir <body>, jadi urutan Tab: isi halaman dulu, bar ini setelahnya.
 */
function NavBawah({ aktif, onKisi, onDaftar }) {
  const tampil = useMenuBergerak(aktif);

  // Tinggi pil 3.5rem: tombol h-11 + padding p-1.5 (di bawah 360px: h-10 + p-2 agar label menu aktif
  // tetap muat), sama dengan --tinggi-nav-bawah di CSS
  const tombol = (on) =>
    `flex h-11 w-full items-center justify-center overflow-hidden rounded-full font-display text-sm font-bold transition-[background-color,color,box-shadow] max-[359px]:h-10 ${GERAK} ${FOKUS_GELAP} ${on ? `px-3 ${PIL_AKTIF}` : PIL_DIAM}`;
  const sel = (on) => `min-w-0 shrink-0 basis-11 transition-[flex-grow] max-[359px]:basis-10 ${GERAK} ${on ? 'grow' : 'grow-0'}`;
  const adaAktif = NAV.some((n) => n.id === tampil);
  return (
    <nav aria-label="Navigasi utama" className={`nav-bawah no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto max-w-sm p-1.5 max-[359px]:inset-x-2 max-[359px]:p-2 md:hidden ${KACA}`}>
      <ul role="list" className={`flex items-center gap-1.5 max-[359px]:gap-1 ${adaAktif ? '' : 'justify-between'}`}>
        {NAV.map((n) => {
          const on = n.id === tampil;
          const daftar = onDaftar && n.id === aktif;
          return (
            <li key={n.id} className={sel(on)}>
              <Link
                to={n.href}
                aria-label={daftar ? `${n.nama}: buka daftar materi` : n.nama}
                title={daftar ? 'Daftar Materi' : n.nama}
                aria-current={n.id === aktif ? 'page' : undefined}
                aria-haspopup={daftar ? 'dialog' : undefined}
                onClick={
                  daftar
                    ? (e) => {
                        e.preventDefault();
                        onDaftar();
                      }
                    : undefined
                }
                className={tombol(on)}
              >
                <Ikon n={n.ikon} className="h-[22px] w-[22px] shrink-0" />
                {/* Label selalu ada (agar bisa memudar masuk/keluar); nama aksesibel dari aria-label */}
                <span aria-hidden="true" className={`label-nav overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] ${GERAK} ${on ? 'ml-2 max-w-24 opacity-100 max-[359px]:ml-1.5' : 'ml-0 max-w-0 opacity-0'}`}>{n.label}</span>
                {/* Penanda bahwa pil aktif membuka daftar materi */}
                {daftar && (
                  <span aria-hidden="true" className={`flex shrink-0 overflow-hidden transition-[max-width,margin,opacity] ${GERAK} ${on ? 'ml-1.5 max-w-6 opacity-100' : 'ml-0 max-w-0 opacity-0'}`}>
                    <Ikon n="daftar" className="h-4 w-4 shrink-0 text-korpri-500" />
                  </span>
                )}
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
      <summary className={`flex h-11 cursor-pointer list-none items-center gap-2 rounded-full p-1 transition-colors lg:pr-3 [&::-webkit-details-marker]:hidden ${PIL_DIAM} ${FOKUS_GELAP}`} aria-label={`Menu akun ${pengguna.nama}`}>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emas-300 font-display text-sm font-extrabold text-korpri-950">{pengguna.nama.charAt(0)}</span>
        <span className="hidden text-sm font-semibold text-white lg:block">{pengguna.nama}</span>
        <Ikon n="chevronBawah" className="hidden h-4 w-4 text-korpri-200 lg:block" />
      </summary>
      <div className="absolute right-0 top-full z-50 mt-3 w-64 rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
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
          <button type="button" onClick={pwa.pasang} className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-korpri-300 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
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
 * di dalamnya.
 *
 * Yang dihitung jarak tempuh searah: menyingkir setelah turun 12px, tetapi baru kembali setelah naik
 * terus-menerus 72px. Gulir HP yang turun sedikit-sedikit (tiap usapan jari ada sentakan kecil ke atas)
 * jadi tidak membuat header muncul-hilang. Posisi di luar batas halaman (pantulan karet di puncak atau
 * dasar halaman iPhone) dipotong ke batasnya, jadi pantulan juga tidak dihitung.
 */
const AMBANG_TURUN = 12;
const AMBANG_NAIK = 72;
function useSembunyiSaatGulir(ref) {
  const [sembunyi, setSembunyi] = useState(false);
  // Pil sudah di atas konten terang (hero batik sudah lewat): CSS memberi latar memudar di belakangnya
  const [lewatHero, setLewatHero] = useState(false);
  useEffect(() => {
    const posisi = () => Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
    let lalu = posisi();
    let arah = 0; // 1 turun, -1 naik
    let jarak = 0; // jarak tempuh searah arah sekarang
    let jadwal = 0;
    const periksa = () => {
      jadwal = 0;
      const y = posisi();
      const dy = y - lalu;
      lalu = y;
      const hero = document.querySelector('.hero-atas');
      setLewatHero(hero ? hero.getBoundingClientRect().bottom < (ref.current?.offsetHeight || 64) : y > 0);
      // Fokus keyboard (bukan sisa klik/fokus yang dikembalikan dialog) atau menu akun yang terbuka
      const tahan = ref.current?.querySelector(':focus-visible, details[open]');
      if (y < 80 || tahan) {
        setSembunyi(false);
        arah = 0;
        jarak = 0;
        return;
      }
      if (!dy) return;
      const a = dy > 0 ? 1 : -1;
      if (a !== arah) {
        arah = a;
        jarak = 0;
      }
      jarak += Math.abs(dy);
      if (arah > 0 && jarak >= AMBANG_TURUN) setSembunyi(true);
      else if (arah < 0 && jarak >= AMBANG_NAIK) setSembunyi(false);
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
  return [sembunyi, setSembunyi, lewatHero];
}

export function Header({ aktif = '', kisiSubtes, kisiTopik = '', onDaftar }) {
  const { pengguna, kisi } = useAwal();
  const refHeader = useRef(null);
  const [sembunyi, setSembunyi, lewatHero] = useSembunyiSaatGulir(refHeader);
  const tampil = useMenuBergerak(aktif);
  const bukaKisi = useBukaKisi();
  const kisiAwal = () => bukaKisi(kisiSubtes || kisi.subtes[0].id, { topik: kisiTopik });

  return (
    <>
      {/* Pil kaca mengambang seperti bar bawah: setinggi 3.5rem (tombol h-11 + p-1.5), berjarak dari tepi
          layar. Pembungkusnya transparan dan tembus klik; hero batik di bawahnya (.hero-atas) ditarik
          naik ke belakang pil. Menyingkir ke atas saat digulir ke bawah (useSembunyiSaatGulir);
          data-sembunyi dipakai CSS sidebar desktop. */}
      <header
        id="site-header"
        ref={refHeader}
        data-sembunyi={sembunyi ? '' : undefined}
        data-lewat-hero={lewatHero ? '' : undefined}
        onFocusCapture={() => setSembunyi(false)}
        className={`pointer-events-none sticky top-0 z-40 px-2.5 pt-2 transition-transform duration-300 ease-out motion-reduce:transition-none sm:px-4 md:pt-3 lg:px-6 ${sembunyi ? '-translate-y-[calc(100%+2.5rem)]' : ''}`}
      >
        <div className={`pointer-events-auto mx-auto flex h-14 max-w-[69rem] items-center gap-1.5 p-1.5 ${KACA}`}>
          <Link to="/" className={`mr-auto flex min-w-0 items-center gap-2.5 rounded-full pr-2 ${FOKUS_GELAP}`} aria-label="Materi SKD CPNS 2026 — Beranda">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15">
              <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-8 w-8" />
            </span>
            {/* Di HP sempit yang ada tombol Daftar Materi, nama situs cukup untuk pembaca layar */}
            <span className={`font-display leading-tight ${onDaftar ? 'max-[389px]:sr-only' : ''}`}>
              <span className="block text-base font-extrabold text-white">Materi SKD</span>
              <span className="block text-xs font-bold tracking-wide text-emas-300">CPNS 2026</span>
            </span>
          </Link>
          {/* md–lg: pola bar bawah (lingkaran ikon, menu aktif pil putih berlabel); lg ke atas semua berlabel.
              Di HP menu ini pindah ke bar bawah (NavBawah), supaya terjangkau jempol. */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1.5 md:flex">
            {NAV.map((n) => {
              const on = n.id === tampil;
              return (
                <Link
                  key={n.id}
                  to={n.href}
                  title={n.nama}
                  aria-current={n.id === aktif ? 'page' : undefined}
                  className={`flex h-11 items-center justify-center overflow-hidden rounded-full font-display text-sm font-bold transition-[background-color,color,box-shadow] ${GERAK} ${FOKUS_GELAP} ${on ? `px-3.5 ${PIL_AKTIF}` : `w-11 lg:w-auto lg:px-3.5 ${PIL_DIAM}`}`}
                >
                  <Ikon n={n.ikon} className="h-[18px] w-[18px] shrink-0" />
                  <span className={`overflow-hidden whitespace-nowrap transition-[max-width,margin,opacity] ${GERAK} ${on ? 'ml-2 max-w-24 opacity-100' : 'ml-0 max-w-0 opacity-0 lg:ml-2 lg:max-w-24 lg:opacity-100'}`}>{n.label}</span>
                </Link>
              );
            })}
          </nav>
          <span className="mx-1 hidden h-6 w-px bg-white/15 md:block" aria-hidden="true" />
          {onDaftar && (
            <button type="button" onClick={onDaftar} className={`inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white/10 px-3.5 font-display text-sm font-bold text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/20 lg:hidden ${FOKUS_GELAP}`} aria-haspopup="dialog">
              <Ikon n="daftar" className="h-4 w-4 shrink-0" />
              <span>Daftar Materi</span>
            </button>
          )}
          <button type="button" onClick={kisiAwal} className={`hidden h-11 items-center gap-2 rounded-full bg-emas-400 px-4 font-display text-sm font-bold text-korpri-950 shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)] transition-colors hover:bg-emas-300 md:inline-flex ${FOKUS_GELAP}`} aria-haspopup="dialog">
            <Ikon n="tabel" className="h-4 w-4" />
            <span>Kisi-Kisi</span>
          </button>
          <MenuAkun pengguna={pengguna} />
        </div>
      </header>
      {createPortal(<NavBawah aktif={aktif} onKisi={kisiAwal} onDaftar={onDaftar} />, document.body)}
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
 * Pita subtes di atas batik.
 * - Ringkasan (jejak kosong): satu blok identitas: kode, nama subtes sebagai h1 halaman, jumlah soal &
 *   poin, dan deskripsi (sm+). Di HP breadcrumb disembunyikan (logo & bar bawah sudah ke beranda),
 *   supaya poin kisi-kisi pertama cepat terlihat.
 * - Subbab & referensi: satu baris breadcrumb, supaya layar pertama di HP langsung berisi materi.
 * Tombol Kisi-Kisi sengaja tidak ada di sini: di HP sudah ada di bar bawah, di md+ di header (keduanya
 * langsung membuka poin yang sedang dibaca).
 * @param {object} p
 * @param {Array<{label: string, href?: string}>} p.jejak setelah "Beranda › KODE"; kosong = ringkasan
 */
export function Pita({ subtes, jejak = [] }) {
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

  return (
    <section id="pita" className="hero-atas bg-batik text-white">
      {ringkas ? (
        <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6">{breadcrumb}</div>
      ) : (
        <div className="mx-auto max-w-6xl px-4 pb-6 pt-3 sm:px-6 sm:pb-8 sm:pt-4">
          <div className="mb-3 hidden sm:block">{breadcrumb}</div>
          <div className="flex items-center gap-3.5">
            <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold shadow-xs ${a.pita}`} aria-hidden="true">{subtes.kode}</span>
            <div className="min-w-0">
              <h1 tabIndex={-1} className="text-2xl font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl">{subtes.nama}</h1>
              <p className="mt-1 text-sm text-korpri-100">
                <Rangkai bagian={[`${totalSoal(subtes)} soal di ujian`, `${subtes.topik.length} poin kisi-kisi`]} />
              </p>
            </div>
          </div>
          {subtes.deskripsi && <p className="mt-4 hidden max-w-baca text-korpri-100 sm:block">{subtes.deskripsi}</p>}
        </div>
      )}
    </section>
  );
}
