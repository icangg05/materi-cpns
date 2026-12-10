// Bingkai halaman: header, footer, pita subtes (breadcrumb), dan tautan lewati ke konten.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { useAwal } from '../data.js';
import { usePwa } from '../lib/pwa.js';
import { UKURAN_TEKS, aturUkuranTeks, useUkuranTeks } from '../lib/ukuranTeks.js';
import { PILIHAN_TEMA, aturTema, useTema } from '../lib/tema.js';
import { useBukaKisi } from './KisiDialog.jsx';
import { useBukaCari, siapkanCari } from './CariDialog.jsx';
import { Rangkai } from './Label.jsx';
import { url, totalSoal } from '../../shared/materi.js';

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
  // Mini Tryout: halaman /tryout. Di bar bawah menempati tempat yang dulu Kisi-Kisi (dipilih pengguna
  // 2026-12-07); Kisi-Kisi di HP dibuka dari kartu beranda dan chip kisi-kisi di halaman subbab.
  { id: 'tryout', label: 'Tryout', nama: 'Mini Tryout', href: url.tryout(), ikon: 'pewaktu' },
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
// di belakangnya. tema-asli: di tema gelap pil ini tetap memakai palet asli (src/css/app.css, "Tema gelap").
const KACA = 'tema-asli rounded-full bg-korpri-950/85 shadow-[0_12px_32px_-8px_rgb(5_12_25/0.6),inset_0_1px_0_rgb(255_255_255/0.12)] ring-1 ring-white/25 backdrop-blur-md';
const GERAK = 'duration-300 ease-out motion-reduce:transition-none';
const FOKUS_GELAP = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300 focus-visible:ring-offset-2 focus-visible:ring-offset-korpri-950';
const PIL_AKTIF = 'bg-white text-korpri-700 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.45)]';
const PIL_DIAM = 'bg-white/10 text-korpri-100 ring-1 ring-inset ring-white/15 hover:bg-white/20 hover:text-white active:bg-white/25';

/**
 * Navigasi bawah di HP (di bawah md), seperti aplikasi: Beranda, tiga subtes, dan Mini Tryout.
 * Pil kaca biru tua korpri-950 yang mengambang di atas halaman. Menu tidak aktif berupa lingkaran ikon
 * (nama lengkap di aria-label); menu aktif melebar jadi pil putih berisi ikon + nama menu, dengan
 * transisi lebar (flex-grow), warna, dan label yang memudar masuk (dimatikan bila gerak dikurangi).
 * Di layar md ke atas menu yang sama ada di header. Ruang bar (pil 3.5rem + jarak 0.75rem dari
 * bawah + area aman iPhone) dicadangkan di bawah halaman lewat CSS (.nav-bawah di
 * src/css/app.css), dan tombol mengambang "Isi halaman" dinaikkan di atasnya.
 *
 * Di halaman subtes, mengetuk pil subtes yang sedang aktif membuka Daftar Materi (`onDaftar`), seperti
 * aplikasi native: daftar materi selalu terjangkau jempol, tanpa meraih tombol di header.
 * Dirender lewat portal di akhir <body>, jadi urutan Tab: isi halaman dulu, bar ini setelahnya.
 */
function NavBawah({ aktif, onDaftar }) {
  const tampil = useMenuBergerak(aktif);

  // Tinggi pil 3.5rem: tombol h-11 + padding p-1.5 (di bawah 360px: h-10 + p-2 agar label menu aktif
  // tetap muat), sama dengan --tinggi-nav-bawah di CSS
  const tombol = (on) =>
    `flex h-11 w-full items-center justify-center overflow-hidden rounded-full font-display text-sm font-bold transition-[background-color,color,box-shadow] max-[359px]:h-10 ${GERAK} ${FOKUS_GELAP} ${on ? `px-3 ${PIL_AKTIF}` : PIL_DIAM}`;
  const sel = (on) => `min-w-0 shrink-0 basis-11 transition-[flex-grow] max-[359px]:basis-10 ${GERAK} ${on ? 'grow' : 'grow-0'}`;
  const adaAktif = NAV.some((n) => n.id === tampil);
  return (
    <nav aria-label="Navigasi utama" className={`nav-bawah teks-bawaan no-print fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto max-w-sm p-1.5 max-[359px]:inset-x-2 max-[359px]:p-2 md:hidden ${KACA}`}>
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
      </ul>
    </nav>
  );
}

/**
 * Pengatur ukuran teks seluruh situs di menu akun: perkecil, nilai sekarang, perbesar (langkah 5%, dari
 * 50% sampai 150%; 100% = ukuran bawaan). Tersimpan di perangkat ini (lib/ukuranTeks.js). Header dan
 * panel menu ini tidak ikut berubah ukuran (.teks-bawaan), jadi tombolnya tidak bergeser saat ditekan
 * berulang dan tetap terbaca di 50%.
 */
function PengaturUkuranTeks() {
  const persen = useUkuranTeks();
  const refBesar = useRef(null);
  const { min, maks, langkah, bawaan } = UKURAN_TEKS;
  // Di batas, tombol tetap bisa difokus (aria-disabled, bukan disabled) supaya fokus papan ketik tidak hilang
  const tombol = 'grid h-11 w-12 shrink-0 place-items-center text-korpri-800 transition-colors hover:bg-korpri-50 active:bg-korpri-100 aria-disabled:text-slate-400 aria-disabled:hover:bg-transparent aria-disabled:active:bg-transparent focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400';
  return (
    <div role="group" aria-labelledby="label-ukuran-teks" className="mt-4">
      <div className="flex items-center justify-between gap-2">
        <p id="label-ukuran-teks" className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">Ukuran teks</p>
        {/* Selalu ada di DOM (disembunyikan di 100%): baris tidak berubah tinggi, dan klik pada tombol yang
            lalu hilang tidak dianggap klik di luar menu */}
        <button
          type="button"
          onClick={() => {
            aturUkuranTeks(bawaan);
            refBesar.current?.focus();
          }}
          aria-label="Kembalikan ukuran teks ke 100%"
          className={`-my-1 inline-flex min-h-[32px] items-center rounded-md text-xs font-semibold text-korpri-700 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300 ${persen === bawaan ? 'invisible' : ''}`}
        >
          Atur ulang
        </button>
      </div>
      <div className="mt-1.5 flex overflow-hidden rounded-full border border-slate-300 bg-white">
        <button type="button" onClick={() => aturUkuranTeks(persen - langkah)} aria-disabled={persen <= min} aria-label="Perkecil teks" title="Perkecil teks" className={tombol}>
          <Ikon n="hurufA" className="h-3.5 w-3.5" />
        </button>
        <output className="grid flex-1 place-items-center border-x border-slate-200 font-display text-sm font-bold tabular-nums text-slate-900">{persen}%</output>
        <button ref={refBesar} type="button" onClick={() => aturUkuranTeks(persen + langkah)} aria-disabled={persen >= maks} aria-label="Perbesar teks" title="Perbesar teks" className={tombol}>
          <Ikon n="hurufA" className="h-[22px] w-[22px]" />
        </button>
      </div>
    </div>
  );
}

const LABEL_TEMA = { terang: 'Terang', gelap: 'Gelap', otomatis: 'Otomatis' };
const IKON_TEMA = { terang: 'matahari', gelap: 'bulan', otomatis: 'temaOtomatis' };

/**
 * Pilihan tema di menu akun: Terang, Gelap, atau Otomatis (ikut pengaturan perangkat). Grup radio:
 * panah kiri/kanan berpindah pilihan, seperti radio biasa. Tersimpan di perangkat ini (lib/tema.js).
 */
function PengaturTema() {
  const tema = useTema();
  const refs = useRef({});
  const pindah = (e, i) => {
    const arah = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!arah) return;
    e.preventDefault();
    const t = PILIHAN_TEMA[(i + arah + PILIHAN_TEMA.length) % PILIHAN_TEMA.length];
    aturTema(t);
    refs.current[t]?.focus();
  };
  return (
    <div className="mt-4">
      <p id="label-tema" className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">Tema</p>
      <div role="radiogroup" aria-labelledby="label-tema" className="mt-1.5 flex gap-1 rounded-full border border-slate-300 bg-white p-1">
        {PILIHAN_TEMA.map((t, i) => (
          <button
            key={t}
            ref={(el) => (refs.current[t] = el)}
            type="button"
            role="radio"
            aria-checked={tema === t}
            tabIndex={tema === t ? 0 : -1}
            onClick={() => aturTema(t)}
            onKeyDown={(e) => pindah(e, i)}
            className="flex min-h-[40px] flex-auto items-center justify-center gap-1 rounded-full px-1 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 aria-checked:bg-korpri-700 aria-checked:text-white aria-checked:hover:bg-korpri-700"
          >
            <Ikon n={IKON_TEMA[t]} className="h-3.5 w-3.5 shrink-0" />
            {LABEL_TEMA[t]}
          </button>
        ))}
      </div>
      {tema === 'otomatis' && <p className="mt-1.5 text-xs leading-snug text-slate-600">Mengikuti mode terang/gelap perangkat.</p>}
    </div>
  );
}

const TOMBOL_MENU = 'inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border px-3 py-2 text-sm font-bold focus:outline-hidden focus-visible:ring-2';

/**
 * Mode pantau di menu akun (hanya akun pemantau): pilih akun yang ingin dilihat, atau kembali ke akun
 * sendiri. Lewat form biasa: server memasang/menghapus cookie mode pantau lalu aplikasi dimuat ulang.
 */
function PilihPantau({ pengguna }) {
  const { pantau, bisaPantau } = pengguna;
  return (
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">Mode pantau</p>
      {!pantau && <p className="mt-0.5 text-xs leading-snug text-slate-600">Lihat aplikasi sebagai akun lain tanpa membuatnya keluar. Soal tidak bisa dikerjakan, dan tercatat di riwayat masuk.</p>}
      <div className="mt-2.5 space-y-1.5">
        {bisaPantau.map((t) => (
          <form key={t.id} method="post" action="/pantau">
            <input type="hidden" name="sebagai" value={t.id} />
            <button type="submit" disabled={t.aktif} className={`${TOMBOL_MENU} border-slate-300 bg-white text-slate-800 hover:border-korpri-300 hover:bg-korpri-50 focus-visible:ring-korpri-300 disabled:border-red-200 disabled:bg-red-50 disabled:text-red-800`}>
              <Ikon n="mata" className="h-4 w-4" /> {t.aktif ? `Sedang melihat ${t.nama}` : `Lihat sebagai ${t.nama}`}
            </button>
          </form>
        ))}
        {pantau && (
          <form method="post" action="/pantau/selesai">
            <button type="submit" className={`${TOMBOL_MENU} border-korpri-300 bg-korpri-50 text-korpri-800 hover:bg-korpri-100 focus-visible:ring-korpri-300`}>
              <Ikon n="panahKiri" className="h-4 w-4" /> Kembali ke akun {pantau.oleh}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Menu akun: <details> yang tertutup saat klik di luar, Esc, atau pindah halaman. */
function MenuAkun({ pengguna }) {
  const { pantau } = pengguna;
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
      <summary className={`flex h-11 cursor-pointer list-none items-center gap-2 rounded-full p-1 transition-colors lg:pr-3 [&::-webkit-details-marker]:hidden ${PIL_DIAM} ${FOKUS_GELAP}`} aria-label={pantau ? `Menu akun, mode pantau sebagai ${pengguna.nama}` : `Menu akun ${pengguna.nama}`}>
        {pantau ? (
          <span className="grid h-9 w-9 place-items-center rounded-full bg-red-600 text-white"><Ikon n="mata" className="h-5 w-5" /></span>
        ) : (
          <span className="grid h-9 w-9 place-items-center rounded-full bg-emas-300 font-display text-sm font-extrabold text-korpri-950">{pengguna.nama.charAt(0)}</span>
        )}
        <span className="hidden text-sm font-semibold text-white lg:block">{pantau ? `Pantau: ${pengguna.nama}` : pengguna.nama}</span>
        <Ikon n="chevronBawah" className="hidden h-4 w-4 text-korpri-200 lg:block" />
      </summary>
      {/* Di layar pendek (HP mendatar) panel digulir di dalam, tidak terpotong tepi bawah layar */}
      {/* tema-gelap: panel ini ada di dalam pil header (palet asli), tetapi permukaannya ikut tema gelap */}
      <div className="tema-gelap absolute right-0 top-full z-50 mt-3 max-h-[calc(100dvh-5.5rem)] w-64 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
        <p className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">{pantau ? 'Melihat sebagai' : 'Masuk sebagai'}</p>
        <p className="mt-0.5 text-base font-bold text-slate-900">{pengguna.nama}</p>
        {pantau ? (
          <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs leading-snug text-red-800 ring-1 ring-red-200">
            <strong className="font-bold">Mode pantau</strong> dari akun {pantau.oleh}. Hanya untuk melihat: soal tidak bisa dikerjakan, dan {pengguna.nama} tetap login di perangkatnya.
          </p>
        ) : (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
            <Ikon n="jam" className="h-3.5 w-3.5" /> {pengguna.ingat ? 'Perangkat ini diingat' : 'Sampai browser ditutup, maks. 12 jam'}
          </p>
        )}
        <Link to="/info-login" className="mt-3 inline-flex min-h-[32px] items-center gap-1 text-sm font-semibold text-korpri-700 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
          Lihat riwayat masuk <Ikon n="chevron" className="h-4 w-4" />
        </Link>
        {pengguna.bisaPantau?.length > 0 && <PilihPantau pengguna={pengguna} />}
        <PengaturTema />
        <PengaturUkuranTeks />
        {/* Muncul bila browser bisa memasang situs ini sebagai aplikasi (lib/pwa.js) */}
        {pwa.bisaPasang && (
          <button type="button" onClick={pwa.pasang} className="mt-4 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-korpri-300 bg-korpri-50 px-3 py-2 text-sm font-bold text-korpri-800 hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300">
            <Ikon n="unduh" className="h-4 w-4" /> Pasang aplikasi
          </button>
        )}
        {pwa.petunjukIos && (
          <p className="mt-4 rounded-lg bg-korpri-50 px-3 py-2 text-xs leading-snug text-korpri-800 ring-1 ring-korpri-200">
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
 * @param {string} p.aktif        'beranda' | id subtes | 'tryout' | ''
 * @param {string} [p.kisiSubtes] tab yang dibuka tombol Kisi-Kisi
 * @param {string} [p.kisiTopik]  poin kisi-kisi yang langsung dibuka
 * @param {() => void} [p.onDaftar] tampilkan tombol "Daftar Materi" (di bawah lg) yang membuka drawer
 */
/**
 * Header selalu tampil (dipilih pengguna 2026-12-06; sebelumnya menyingkir saat digulir ke bawah).
 * Hook ini hanya menandai kapan hero batik sudah lewat di belakang pil, supaya CSS memberi latar
 * memudar di belakangnya (data-lewat-hero).
 */
function useLewatHero(ref) {
  const [lewatHero, setLewatHero] = useState(false);
  useEffect(() => {
    let jadwal = 0;
    const periksa = () => {
      jadwal = 0;
      const hero = document.querySelector('.hero-atas');
      setLewatHero(hero ? hero.getBoundingClientRect().bottom < (ref.current?.offsetHeight || 64) : scrollY > 0);
    };
    const saatGulir = () => {
      if (!jadwal) jadwal = requestAnimationFrame(periksa);
    };
    periksa();
    addEventListener('scroll', saatGulir, { passive: true });
    return () => {
      removeEventListener('scroll', saatGulir);
      cancelAnimationFrame(jadwal);
    };
  }, [ref]);
  return lewatHero;
}

export function Header({ aktif = '', kisiSubtes, kisiTopik = '', onDaftar }) {
  const { pengguna, kisi } = useAwal();
  const refHeader = useRef(null);
  const lewatHero = useLewatHero(refHeader);
  const tampil = useMenuBergerak(aktif);
  const bukaKisi = useBukaKisi();
  const bukaCari = useBukaCari();
  const kisiAwal = () => bukaKisi(kisiSubtes || kisi.subtes[0].id, { topik: kisiTopik });

  return (
    <>
      {/* Pil kaca mengambang seperti bar bawah: setinggi 3.5rem (tombol h-11 + p-1.5), berjarak dari tepi
          layar. Pembungkusnya transparan dan tembus klik; hero batik di bawahnya (.hero-atas) ditarik
          naik ke belakang pil. Selalu tampil saat digulir. Tingginya tetap, jadi teksnya (termasuk panel
          menu akun) tidak ikut ukuran teks pilihan pengguna (.teks-bawaan), sama seperti bar bawah. */}
      <header
        id="site-header"
        ref={refHeader}
        data-lewat-hero={lewatHero ? '' : undefined}
        className="teks-bawaan pointer-events-none sticky top-0 z-40 px-2.5 pt-2 sm:px-4 md:pt-3 lg:px-6"
      >
        <div className={`pointer-events-auto mx-auto flex h-14 max-w-[69rem] items-center gap-1.5 p-1.5 ${KACA}`}>
          <Link to="/" className={`mr-auto flex min-w-0 items-center gap-2.5 rounded-full pr-2 ${FOKUS_GELAP}`} aria-label="Materi SKD CPNS 2026 — Beranda">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white/10 ring-1 ring-inset ring-white/15">
              <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-8 w-8" />
            </span>
            {/* Di HP sempit yang ada tombol Daftar Materi (dan tombol cari), nama situs cukup untuk pembaca
                layar: di bawah 400px tulisannya bertumpuk dengan tombol Daftar Materi */}
            <span className={`whitespace-nowrap font-display leading-tight ${onDaftar ? 'max-[400px]:sr-only' : ''}`}>
              <span className="block text-base font-extrabold text-white">Materi SKD</span>
              <span className="block text-xs font-bold tracking-wide text-emas-300">CPNS 2026</span>
            </span>
          </Link>
          {/* md–lg: pola bar bawah (lingkaran ikon, menu aktif pil putih berlabel); lg ke atas semua berlabel.
              Di HP menu ini pindah ke bar bawah (NavBawah), supaya terjangkau jempol.
              Di md–lg jaraknya dirapatkan: lima menu + "Daftar Materi" + "Kisi-Kisi" harus muat sebaris
              di lebar 768 px, dan label tombol tidak boleh melipat jadi dua baris (whitespace-nowrap). */}
          <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex lg:gap-1.5">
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
          <span className="hidden h-6 w-px shrink-0 bg-white/15 md:block lg:mx-1" aria-hidden="true" />
          {onDaftar && (
            <button type="button" onClick={onDaftar} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-white/10 px-3.5 font-display text-sm font-bold text-white ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/20 md:px-3 lg:hidden ${FOKUS_GELAP}`} aria-haspopup="dialog">
              <Ikon n="daftar" className="h-4 w-4 shrink-0" />
              <span>Daftar Materi</span>
            </button>
          )}
          <button type="button" onClick={kisiAwal} className={`hidden h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-emas-400 px-3.5 font-display text-sm font-bold text-korpri-950 shadow-[0_6px_16px_-8px_rgb(0_0_0/0.5)] transition-colors hover:bg-emas-300 md:inline-flex lg:px-4 ${FOKUS_GELAP}`} aria-haspopup="dialog">
            <Ikon n="tabel" className="h-4 w-4" />
            <span>Kisi-Kisi</span>
          </button>
          {/* Cari materi (CariDialog): juga lewat tombol / atau Ctrl+K */}
          <button type="button" onClick={bukaCari} onPointerEnter={siapkanCari} onFocus={siapkanCari} aria-haspopup="dialog" aria-label="Cari materi" title="Cari materi (/)" className={`grid h-11 w-11 shrink-0 place-items-center rounded-full transition-colors ${PIL_DIAM} ${FOKUS_GELAP}`}>
            <Ikon n="cari" className="h-5 w-5" />
          </button>
          <MenuAkun pengguna={pengguna} />
        </div>
      </header>
      {createPortal(<NavBawah aktif={aktif} onDaftar={onDaftar} />, document.body)}
    </>
  );
}

/**
 * @param {object} p
 * @param {string} [p.className] kelas tambahan untuk <footer>
 * @param {string} [p.kelasIsi]  kelas tambahan untuk pembungkus teksnya (beranda merapatkannya di HP)
 */
export function Footer({ className = '', kelasIsi = '' }) {
  return (
    <footer id="site-footer" className={`border-t border-slate-200 bg-white ${className}`}>
      <div className={`mx-auto max-w-6xl px-4 py-4 text-center text-xs text-slate-600 sm:px-6 sm:text-sm ${kelasIsi}`}>
        <p>
          <span className="font-bold text-korpri-800">Materi SKD CPNS 2026</span> · Dikembangkan oleh <span className="font-semibold text-slate-800">Ilmi Faizan</span>
        </p>
      </div>
    </footer>
  );
}

/** Pita batik berjudul untuk halaman di luar subtes (Mini Tryout): h1 halaman dan satu baris keterangan. */
export function PitaJudul({ judul, ket }) {
  return (
    <section id="pita" className="hero-atas bg-batik text-white">
      <div className="mx-auto max-w-3xl px-4 pb-6 pt-3 sm:px-6 sm:pb-8 sm:pt-4">
        <h1 tabIndex={-1} className="text-2xl font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl">{judul}</h1>
        {ket && <p className="mt-1 text-sm text-korpri-100">{ket}</p>}
      </div>
    </section>
  );
}

/**
 * Pita subtes di atas batik.
 * - Ringkasan (jejak kosong): satu blok identitas: nama subtes sebagai h1 halaman, jumlah soal & poin,
 *   dan deskripsi (sm+), tanpa lencana singkatan (TWK/TIU/TKP). Di HP breadcrumb disembunyikan (logo &
 *   bar bawah sudah ke beranda), supaya poin kisi-kisi pertama cepat terlihat.
 * - Halaman lain: satu baris breadcrumb, supaya layar pertama di HP langsung berisi isinya. Di HP
 *   remah terakhir (halaman ini sendiri) disembunyikan bila jejaknya lebih dari satu, karena sudah
 *   menjadi h1; halaman yang jejaknya satu saja (Mini Tryout, Referensi) tetap menampilkannya, supaya
 *   terbaca "TWK › Mini Tryout", bukan "TWK" saja. Remah bertanda `tampil` juga tetap tampil di HP
 *   (halaman satu latihan: "TWK › Mini Tryout › Latihan 1 TWK", diminta pengguna 2026-12-07).
 * Tombol Kisi-Kisi sengaja tidak ada di sini: di md+ ada di header (langsung membuka poin yang sedang
 * dibaca); di HP kisi-kisi dibuka dari kartu beranda dan chip kisi-kisi di halaman subbab.
 * @param {object} p
 * @param {Array<{label: string, href?: string, tampil?: boolean}>} p.jejak setelah "Beranda › KODE";
 *   kosong = ringkasan. `tampil`: remah terakhir ini tetap tampil di HP
 */
export function Pita({ subtes, jejak = [] }) {
  const ringkas = jejak.length > 0;
  const crumbs = [{ label: 'Beranda', href: '/' }, { label: subtes.kode, href: ringkas ? url.subtes(subtes.id) : null }, ...jejak];
  const chev = <Ikon n="chevron" className="h-3.5 w-3.5 text-korpri-300" />;

  const breadcrumb = (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol role="list" className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-korpri-100">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          // Di pita ringkas (HP), "Beranda" disembunyikan agar jejak muat satu baris (logo tetap ke beranda),
          // dan judul halaman di ujung jejak yang panjang (mis. judul subbab) hanya untuk pembaca layar
          // karena sudah menjadi h1 tepat di bawahnya
          const sembunyi = ringkas && i === 0 ? 'hidden sm:flex' : ringkas && last && jejak.length > 1 && !c.tampil ? 'sr-only sm:not-sr-only sm:flex' : 'flex';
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
          <h1 tabIndex={-1} className="text-2xl font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl">{subtes.nama}</h1>
          <p className="mt-1 text-sm text-korpri-100">
            <Rangkai bagian={[`${totalSoal(subtes)} soal di ujian`, `${subtes.topik.length} poin kisi-kisi`]} />
          </p>
          {subtes.deskripsi && <p className="mt-4 hidden max-w-baca text-korpri-100 sm:block">{subtes.deskripsi}</p>}
        </div>
      )}
    </section>
  );
}
