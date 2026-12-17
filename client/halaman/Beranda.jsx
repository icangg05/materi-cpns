// Beranda: hitung mundur SKD sebagai judul utama (→ modal jadwal), dokumen strategi (PDF, penampil di dalam web),
// kartu subtes (besar bila sudah berisi, ringkas bila "Segera hadir"), dan kartu kisi-kisi.
// Ilustrasi garis tiap kartu punya tempat sendiri di tata letak (tidak menjadi latar di bawah teks).
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Header, Footer, LewatiKonten } from '../komponen/Bingkai.jsx';
import { JadwalDialog } from '../komponen/JadwalDialog.jsx';
import { useDialog } from '../komponen/Dialog.jsx';
import { useBukaKisi } from '../komponen/KisiDialog.jsx';
import { SegeraHadir, Rangkai } from '../komponen/Label.jsx';
import { useBukaPdf } from '../komponen/PenampilPdf.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS, KACA_TERANG } from '../lib/halaman.js';
import { jadwalBeranda } from '../lib/jadwal.js';
import { useUkuranTeks } from '../lib/ukuranTeks.js';
import { url, aksen, totalSoal, statsMateri, bagianJumlah } from '../../shared/materi.js';
import { DOKUMEN, urlDokumen } from '../../shared/dokumen.js';

const FOKUS_KARTU = 'focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300';

// Tingkat perapat beranda di HP, dari paling longgar: nilai data-hp yang menyalakan varian hp-* (lihat
// src/css/app.css). Tingkat menurut tinggi layar (media query) sudah cukup pada ukuran teks bawaan.
const TINGKAT_HP = ['', 'rapat', 'rapat padat', 'rapat padat pendek', 'rapat padat pendek mini'];
const LEBAR_HP = 768; // di bawah md

/**
 * Beranda di HP muat satu layar juga saat teks diperbesar di menu akun (atau di HP yang sedikit berbeda
 * dari ukuran uji). Setelah digambar, pembungkus beranda diukur: selama isinya lebih tinggi dari layar
 * (tingginya melebihi min-height 100dvh), tingkat perapat dinaikkan satu, sebelum sempat tampil. Diukur
 * ulang dari tingkat terlonggar saat ukuran layar, ukuran teks, atau font berubah. Di tingkat terakhir
 * halaman dibiarkan bisa digulir.
 * @returns {[import('react').RefObject<HTMLDivElement>, string | undefined]} ref pembungkus dan nilai data-hp
 */
function useMuatSatuLayar() {
  const ref = useRef(null);
  const ukuranTeks = useUkuranTeks();
  const [ulang, setUlang] = useState(0);
  const kunci = `${ukuranTeks}/${ulang}`;
  const [naik, setNaik] = useState({ kunci, tingkat: 0 });
  // Pemicu berubah → mulai lagi dari tingkat terlonggar (tanpa menunggu state)
  const tingkat = naik.kunci === kunci ? naik.tingkat : 0;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || innerWidth >= LEBAR_HP || tingkat >= TINGKAT_HP.length - 1) return;
    const tinggiLayar = parseFloat(getComputedStyle(el).minHeight) || innerHeight;
    if (el.getBoundingClientRect().height > tinggiLayar + 0.5) setNaik({ kunci, tingkat: tingkat + 1 });
  }, [kunci, tingkat]);

  useEffect(() => {
    let hidup = true;
    const ukurUlang = () => hidup && setUlang((n) => n + 1);
    addEventListener('resize', ukurUlang);
    document.fonts?.ready.then(ukurUlang);
    return () => {
      hidup = false;
      removeEventListener('resize', ukurUlang);
    };
  }, []);

  return [ref, TINGKAT_HP[tingkat] || undefined];
}

/**
 * Kartu subtes yang sudah berisi: kode, ilustrasi di sampingnya, lalu nama dan jumlah materi.
 * Di HP kartu setinggi isinya saja (tidak melar, tanpa ruang kosong di dalamnya):
 * - layar pendek (hp-padat): satu baris: ubin kode, nama + jumlah, panah; tanpa ilustrasi
 * - selain itu: ilustrasi 72px menempel di pojok kanan atas, di samping ubin kode dan nama (nama diberi
 *   jarak kanan supaya tidak pernah tertimpa); deskripsi subtes hanya tampil di layar lebar
 */
function KartuBesar({ k, kelas }) {
  const { s, gagal, info } = k;
  const a = aksen(s.id);
  return (
    <Link
      to={url.subtes(s.id)}
      data-latar={s.id}
      className={`kartu-latar group relative flex flex-col rounded-2xl border border-slate-300 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-korpri-300 hover:shadow-md motion-reduce:hover:translate-y-0 sm:p-5 hp-padat:flex-row hp-padat:items-center hp-padat:gap-3 hp-padat:p-3.5 ${FOKUS_KARTU} ${kelas}`}
    >
      <span className="flex items-start justify-between gap-3 hp-padat:contents">
        <span className={`teks-bawaan grid h-12 w-12 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold hp-padat:h-11 hp-padat:w-11 ${a.badge}`}>{s.kode}</span>
        <img src={`/assets/img/latar-${s.id}.svg`} alt="" width="100" height="120" className="-mr-1 -mt-1 h-28 w-auto shrink-0 max-md:absolute max-md:right-3 max-md:top-3 max-md:m-0 max-md:h-18 hp-padat:hidden" />
      </span>
      <span className="mt-auto flex items-end gap-3 pt-1 max-md:pt-2.5 hp-padat:mt-0 hp-padat:min-w-0 hp-padat:flex-1 hp-padat:items-center hp-padat:pt-0">
        <span className="min-w-0 flex-1">
          {/* HP: jarak kanan selebar ilustrasi di pojok kartu (hilang saat ilustrasi disembunyikan) */}
          <span className="block font-display text-lg font-bold leading-snug text-slate-900 max-md:pr-16 hp-padat:pr-0">{s.nama}</span>
          {/* md+: kartu setinggi dua kartu ringkas, jadi ada ruang untuk deskripsi subtes */}
          {s.deskripsi && <span className="mt-1.5 hidden max-w-sm text-sm text-slate-600 md:block">{s.deskripsi}</span>}
          <span className="mt-1 block text-sm text-slate-700 md:mt-3"><Rangkai bagian={info} /></span>
          {gagal && <span className="mt-2 inline-flex rounded-full bg-red-50 px-2 py-0.5 font-display text-xs font-bold text-red-800 ring-1 ring-inset ring-red-200">Gagal dimuat</span>}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 pb-0.5 font-display text-sm font-bold text-korpri-700">
          {/* Panah digeser dengan transform: bila jaraknya yang diubah, kolom teks menyempit dan barisnya bergeser */}
          <span className="hidden md:inline">Pelajari</span>
          <Ikon n="panahKanan" className="h-5 w-5 md:h-4 md:w-4 transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" />
        </span>
      </span>
    </Link>
  );
}

/** Kartu subtes yang belum berisi: ringkas, bergaris putus-putus, dengan pil "Segera hadir". */
function KartuRingkas({ k, kelas }) {
  const { s, info } = k;
  return (
    <Link
      to={url.subtes(s.id)}
      className={`group flex flex-col rounded-2xl border border-dashed border-slate-300 bg-white p-3.5 transition hover:border-slate-400 hover:bg-slate-50 sm:p-4 hp-padat:p-3 ${FOKUS_KARTU} ${kelas}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className={`teks-bawaan grid h-10 w-10 shrink-0 place-items-center rounded-lg font-display text-sm font-extrabold hp-padat:h-9 hp-padat:w-9 ${aksen(s.id).badge}`}>{s.kode}</span>
        <SegeraHadir />
      </span>
      {/* Di HP dua kartu ringkas sebaris sama tinggi; bila nama salah satunya dua baris, nama menempel di bawah */}
      <span className="block pt-2.5 max-md:mt-auto hp-padat:pt-2">
        <span className="block font-display text-base font-bold leading-snug text-slate-800">{s.nama}</span>
        <span className="mt-0.5 block text-sm text-slate-600 hp-mini:hidden">{info[0]}</span>
      </span>
    </Link>
  );
}

export default function Beranda() {
  useJudul(`${SITUS} | Kisi-Kisi & Latihan Soal`);
  const { kisi, materi, jadwal: dataJadwal } = useAwal();
  const bukaKisi = useBukaKisi();
  const bukaPdf = useBukaPdf();
  const dialogJadwal = useDialog('jadwal');
  const location = useLocation();
  const navigate = useNavigate();
  // Status jadwal & hitung mundur menurut tanggal di perangkat (mis. WITA/WIT lewat tengah malam)
  const jadwal = useMemo(() => jadwalBeranda(dataJadwal), [dataJadwal]);
  const [refHalaman, tingkatHp] = useMuatSatuLayar();

  const kartu = kisi.subtes.map((s) => {
    const m = materi[s.id];
    const st = statsMateri(m);
    const siap = st.tersedia > 0;
    const info = [`${totalSoal(s)} soal di ujian`, ...(siap ? bagianJumlah(st) : [])];
    return { s, siap, gagal: Boolean(m?.gagal), info };
  });
  const adaGagal = kartu.some((k) => k.gagal);
  const totalSemua = kisi.subtes.reduce((n, s) => n + totalSoal(s), 0);
  // Subtes yang sudah berisi (atau gagal dimuat) tampil sebagai kartu besar; yang belum berisi sebagai
  // kartu ringkas "Segera hadir". Bila hanya satu yang berisi, di md+ kartunya selebar dua kolom dan
  // kartu ringkas bertumpuk di kolom ketiga, supaya Kisi-Kisi tetap masuk layar pertama.
  const besar = kartu.filter((k) => k.siap || k.gagal);
  const ringkas = kartu.filter((k) => !k.siap && !k.gagal);
  const asimetris = besar.length === 1 && ringkas.length > 0;
  // Tautan lama ke /#kisi-kisi → buang hash-nya, lalu buka modal di entri riwayat baru
  // (Kembali menutup modal dan tetap di beranda)
  useEffect(() => {
    if (location.hash !== '#kisi-kisi') return;
    (async () => {
      await navigate('/', { replace: true });
      await navigate('/', { state: { dialog: 'kisi', tab: kisi.subtes[0].id } });
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash]);

  const t = jadwal?.ringkas;
  return (
    // min-h-dvh (bukan 100vh): di HP tinggi halaman mengikuti area yang benar-benar terlihat, jadi bilah
    // alamat browser tidak membuat halaman bisa digulir. data-hp: tingkat perapat tambahan (useMuatSatuLayar)
    <div ref={refHalaman} data-hp={tingkatHp} className="flex min-h-dvh flex-col">
      <LewatiKonten ke="konten" />
      {/* Tombol Kisi-Kisi di header sama seperti halaman lain (membuka tab subtes pertama), selain kartu Kisi-Kisi di bawah */}
      <Header aktif="beranda" kisiSubtes={kisi.subtes[0].id} />

      <main id="konten" tabIndex={-1} className="flex flex-1 flex-col focus:outline-hidden">
        {/* Nama situs sudah ada di header, jadi judul halaman hanya untuk pembaca layar; yang pertama
            terlihat adalah hitung mundur SKD dan kartu subtes.
            HP: beranda muat satu layar. Kartu di bawah setinggi isinya, dan hero batik inilah yang
            mengisi sisa tinggi layar (isinya di tengah), jadi ruang kosong tidak masuk ke dalam kartu. */}
        <section className="hero-atas bg-batik text-white max-md:flex max-md:flex-1 max-md:flex-col max-md:justify-center">
          <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pb-20 sm:pt-10 hp-rapat:pb-[3.25rem] hp-rapat:pt-3 hp-pendek:pt-2 hp-mini:pb-12 hp-mini:pt-1.5">
            <h1 tabIndex={-1} className="sr-only">{SITUS}</h1>
            {t && (
              <button
                type="button"
                onClick={() => dialogJadwal.buka()}
                aria-haspopup="dialog"
                className={`mx-auto flex w-full max-w-md items-center gap-4 rounded-2xl px-5 py-4 text-left transition hover:bg-white/15 hp-rapat:px-4 hp-rapat:py-3 hp-pendek:py-2.5 hp-mini:py-2 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-300 ${KACA_TERANG}`}
              >
                {t.angka ? (
                  <span className="font-display text-5xl font-extrabold tabular-nums tracking-tight text-emas-300 hp-pendek:text-4xl">{t.angka}</span>
                ) : (
                  <Ikon n="kalender" className="h-9 w-9 shrink-0 text-emas-300" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-lg font-bold leading-snug text-white">{t.judul}</span>
                  <span className="mt-0.5 block font-sans text-sm text-korpri-100">
                    {/* Layar pendek: cukup tanggalnya (keterangannya tetap dibacakan pembaca layar) */}
                    <span className={t.tanggal ? 'hp-pendek:sr-only' : ''}>{t.ket}</span> {t.tanggal && <span className="whitespace-nowrap">{t.tanggal}</span>}
                  </span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 self-center font-display text-sm font-bold text-emas-300">
                  {/* Di layar sempit cukup panah, supaya keterangan tanggal tidak terpotong jadi tiga baris */}
                  <span className="max-[389px]:sr-only">Jadwal</span> <Ikon n="panahKanan" className="h-4 w-4" />
                </span>
              </button>
            )}
            {/* Dokumen PDF: pil emas bersampul miniatur PDF dan lencana PDF merah; dibuka di penampil PDF */}
            <div className="mt-3 flex flex-wrap justify-center gap-2 hp-rapat:mt-2.5 hp-pendek:mt-2">
              {DOKUMEN.map((d) => (
                <button
                  key={d.file}
                  type="button"
                  onClick={() => bukaPdf({ url: urlDokumen(d), judul: d.judul })}
                  aria-haspopup="dialog"
                  className="tombol-strategi inline-flex min-h-12 items-center gap-2.5 rounded-full py-1 pl-2 pr-4 font-display text-sm font-bold text-korpri-950 shadow-[0_8px_20px_-10px_rgb(0_0_0/0.6)] ring-1 ring-inset ring-white/40 transition hover:brightness-105 focus:outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-white hp-pendek:min-h-11"
                >
                  <img src={d.sampul} alt="" width="120" height="170" className="h-9 w-[26px] shrink-0 rounded-[3px] bg-white object-cover object-top shadow-[0_1px_3px_rgb(0_0_0/0.3)] ring-1 ring-korpri-950/10" />
                  {d.label}
                  <span className="rounded-[4px] bg-red-600 px-1.5 py-px text-xs font-extrabold tracking-wide text-white shadow-[0_1px_2px_rgb(0_0_0/0.25)]">PDF</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="judul-pilih" className="relative mx-auto -mt-10 w-full max-w-5xl px-4 pb-5 sm:px-6 md:pb-14 hp-rapat:pb-3 hp-mini:pb-1">
          <h2 id="judul-pilih" className="sr-only">Pilih subtes</h2>
          {adaGagal && (
            // Materi yang gagal dimuat dibedakan dari materi yang memang belum ada
            <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900" role="alert">
              <p className="flex min-w-0 items-start gap-2">
                <Ikon n="penting" className="mt-0.5 h-5 w-5 shrink-0" />
                <span><span className="font-semibold">Sebagian materi gagal dimuat.</span> Coba muat ulang; kalau masih gagal, file materinya perlu diperiksa.</span>
              </p>
              <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-red-800 ring-1 ring-inset ring-red-300 transition hover:bg-red-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-red-400">
                <Ikon n="ulang" className="h-4 w-4" /> Muat ulang
              </button>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 hp-rapat:gap-2.5 hp-mini:gap-2">
            {besar.map((k) => (
              <KartuBesar key={k.s.id} k={k} kelas={asimetris ? `col-span-2 ${ringkas.length > 1 ? 'md:row-span-2' : ''}` : 'col-span-2 md:col-span-1'} />
            ))}
            {ringkas.map((k, i) => (
              // Kartu ringkas berdua satu baris di HP; yang tersisa sendirian selebar baris
              <KartuRingkas key={k.s.id} k={k} kelas={ringkas.length % 2 && i === ringkas.length - 1 ? 'col-span-2 md:col-span-1' : ''} />
            ))}

            {/* Kisi-Kisi: baris terakhir grid, selebar grid (jaraknya dari gap grid) */}
            <button
              type="button"
              onClick={() => bukaKisi(kisi.subtes[0].id)}
              aria-haspopup="dialog"
              data-latar="kisi"
              className="kartu-latar group col-span-2 flex w-full items-center gap-3 rounded-2xl border border-emas-300 bg-emas-50 p-4 text-left shadow-xs transition hover:bg-emas-100 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-200 sm:gap-4 sm:p-5 md:col-span-3 hp-padat:p-3.5"
            >
              <span className="hidden h-12 w-12 shrink-0 place-items-center rounded-lg bg-emas-500 text-korpri-950 sm:grid">
                <Ikon n="tabel" className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-snug text-slate-900">{kisi.judul}</span>
                <span className="mt-0.5 block font-sans text-sm text-slate-700 hp-mini:hidden">
                  <Rangkai bagian={[`${totalSemua} soal`, 'poin dan bentuk soal', 'daftar materi']} />
                </span>
              </span>
              <img src="/assets/img/latar-kisi.svg" alt="" width="100" height="120" className="h-12 w-auto shrink-0 sm:h-16 md:h-20 hp-mini:h-10" />
              <span className="inline-flex shrink-0 items-center gap-1 font-display text-sm font-bold text-emas-800">
                <span className="hidden md:inline">Lihat</span>
                <Ikon n="panahKanan" className="h-5 w-5 md:h-4 md:w-4 transition-transform group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0" />
              </span>
            </button>
          </div>
        </section>
      </main>

      {/* HP: footer dirapatkan; di layar pendek teksnya disembunyikan (ruang bar bawah tetap ada) */}
      <Footer className="hp-pendek:border-transparent hp-pendek:bg-transparent" kelasIsi="hp-rapat:py-2.5 hp-pendek:hidden" />
      {jadwal && <JadwalDialog jadwal={jadwal} dialog={dialogJadwal} />}
    </div>
  );
}
