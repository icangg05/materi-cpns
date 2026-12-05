// Beranda: hitung mundur SKD (→ modal jadwal), dokumen strategi (PDF, tab baru), kartu pilihan subtes,
// dan kartu kisi-kisi.
import { useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Header, Footer, LewatiKonten } from '../komponen/Bingkai.jsx';
import { JadwalDialog } from '../komponen/JadwalDialog.jsx';
import { useDialog } from '../komponen/Dialog.jsx';
import { useBukaKisi } from '../komponen/KisiDialog.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { jadwalBeranda } from '../lib/jadwal.js';
import { url, aksen, totalSoal, statsMateri } from '../../shared/materi.js';
import { DOKUMEN, urlDokumen } from '../../shared/dokumen.js';

export default function Beranda() {
  useJudul(`${SITUS} | Kisi-Kisi & Latihan Soal`);
  const { kisi, materi, jadwal: dataJadwal } = useAwal();
  const bukaKisi = useBukaKisi();
  const dialogJadwal = useDialog('jadwal');
  const location = useLocation();
  const navigate = useNavigate();
  // Status jadwal & hitung mundur menurut tanggal di perangkat (mis. WITA/WIT lewat tengah malam)
  const jadwal = useMemo(() => jadwalBeranda(dataJadwal), [dataJadwal]);

  const kartu = kisi.subtes.map((s) => {
    const m = materi[s.id];
    const st = statsMateri(m);
    const siap = st.tersedia > 0;
    const info = [`${totalSoal(s)} soal di ujian`];
    if (siap) info.push(`${st.tersedia} materi`, ...(st.soal ? [`${st.soal} latihan`] : []));
    return { s, siap, gagal: Boolean(m?.gagal), info: info.join(' · ') };
  });
  const adaGagal = kartu.some((k) => k.gagal);
  const totalSemua = kisi.subtes.reduce((n, s) => n + totalSoal(s), 0);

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
    <div className="flex min-h-screen flex-col">
      <LewatiKonten ke="konten" />
      {/* Tombol Kisi-Kisi di header sama seperti halaman lain (membuka tab subtes pertama), selain kartu Kisi-Kisi di bawah */}
      <Header aktif="beranda" kisiSubtes={kisi.subtes[0].id} />

      <main id="konten" tabIndex={-1} className="flex-1 focus:outline-hidden">
        <section className="hero-atas bg-batik text-white">
          <div className="mx-auto max-w-5xl px-4 pb-20 pt-10 text-center sm:px-6 sm:pb-24 sm:pt-14">
            <h1 tabIndex={-1} className="text-[1.8rem] font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl/9">
              Materi Persiapan <span className="text-emas-300">CPNS 2026</span>
            </h1>
            <p className="mt-3 text-base text-korpri-100 sm:text-lg">Pilih subtes untuk mulai belajar.</p>
            {t && (
              <div className="mt-5">
                <button
                  type="button"
                  onClick={() => dialogJadwal.buka()}
                  aria-haspopup="dialog"
                  className="mx-auto flex w-full max-w-sm items-center gap-4 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-left transition hover:bg-white/15 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-300"
                >
                  {t.angka ? (
                    <span className="text-4xl font-extrabold tabular-nums leading-none text-emas-300">{t.angka}</span>
                  ) : (
                    <Ikon n="kalender" className="h-8 w-8 shrink-0 text-emas-300" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold text-white">{t.judul}</span>
                    <span className="block font-sans text-sm text-korpri-100">{t.ket}</span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-emas-300">
                    Jadwal <Ikon n="panahKanan" className="h-4 w-4" />
                  </span>
                </button>
              </div>
            )}
            {/* Dokumen PDF: tombol kecil bersampul miniatur PDF (tegak, di dalam lengkung pil), badge PDF merah,
                dan latar ilustrasi (.tombol-strategi di src/css/app.css); dibuka di tab baru dan ditampilkan
                browser (server mengirimnya "inline") */}
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {DOKUMEN.map((d) => (
                <a
                  key={d.file}
                  href={urlDokumen(d)}
                  target="_blank"
                  rel="noopener"
                  className="tombol-strategi inline-flex min-h-12 items-center gap-2.5 overflow-hidden rounded-full py-1 pl-3 pr-4 font-display text-sm font-bold text-korpri-950 shadow-[0_8px_20px_-10px_rgb(0_0_0/0.6)] ring-1 ring-inset ring-white/40 transition hover:brightness-105 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-white/60"
                >
                  <img src={d.sampul} alt="" width="120" height="170" className="h-9 w-[26px] shrink-0 rounded-[3px] bg-white object-cover object-top shadow-[0_1px_3px_rgb(0_0_0/0.3)] ring-1 ring-korpri-950/10" />
                  {d.label}
                  <span className="rounded-[4px] bg-red-600 px-1.5 py-px text-[11px] font-extrabold leading-4 tracking-wide text-white shadow-[0_1px_2px_rgb(0_0_0/0.25)]">PDF</span>
                  <Ikon n="luar" className="h-3.5 w-3.5 shrink-0" />
                  <span className="sr-only"> (membuka tab baru)</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="judul-pilih" className="relative mx-auto -mt-12 max-w-5xl px-4 pb-14 sm:px-6">
          <h2 id="judul-pilih" className="sr-only">Pilih subtes</h2>
          <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
            {adaGagal && (
              // Materi yang gagal dimuat dibedakan dari materi yang memang belum ada
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-900 md:col-span-3" role="alert">
                <p className="flex items-center gap-2 font-semibold">
                  <Ikon n="penting" className="h-5 w-5 shrink-0" /> Sebagian materi gagal dimuat. File materinya perlu diperiksa.
                </p>
              </div>
            )}
            {kartu.map(({ s, siap, gagal, info }) => {
              const a = aksen(s.id);
              return (
                <Link
                  key={s.id}
                  to={url.subtes(s.id)}
                  data-latar={s.id}
                  className="kartu-latar group flex items-center gap-4 rounded-2xl border border-slate-300 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-korpri-300 hover:shadow-md focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300 sm:p-5 md:flex-col md:items-start"
                >
                  <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-lg font-display text-base font-extrabold ${a.badge} ${siap ? '' : 'opacity-70'}`}>{s.kode}</span>
                  <span className="min-w-0 flex-1">
                    <span className={`block font-display text-lg font-bold leading-snug ${siap ? 'text-slate-900' : 'text-slate-700'}`}>{s.nama}</span>
                    <span className="mt-0.5 block text-sm text-slate-700">{info}</span>
                    {gagal ? (
                      <span className="mt-1.5 inline-block rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800 ring-1 ring-red-200">Gagal dimuat</span>
                    ) : !siap ? (
                      <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Segera hadir</span>
                    ) : null}
                  </span>
                  <span className={`inline-flex shrink-0 items-center gap-1 font-display text-sm font-bold ${siap ? 'text-korpri-700' : 'text-slate-500'} transition-all group-hover:gap-2 md:mt-1`}>
                    <span className="hidden md:inline">{siap ? 'Pelajari' : 'Lihat'}</span>
                    <Ikon n="panahKanan" className="h-5 w-5 md:h-4 md:w-4" />
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-3 sm:mt-4">
            <button
              type="button"
              onClick={() => bukaKisi(kisi.subtes[0].id)}
              aria-haspopup="dialog"
              data-latar="kisi"
              className="kartu-latar group flex w-full items-center gap-4 rounded-2xl border border-emas-300 bg-emas-50 p-4 text-left shadow-xs transition hover:bg-emas-100 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-200 sm:p-5"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-emas-500 text-korpri-950">
                <Ikon n="tabel" className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-bold leading-snug text-slate-900">{kisi.judul}</span>
                <span className="mt-0.5 block font-sans text-sm text-slate-700">{totalSemua} soal · poin, bentuk soal, dan daftar materinya</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-emas-800 transition-all group-hover:gap-2">
                <span className="hidden sm:inline">Lihat</span>
                <Ikon n="panahKanan" className="h-5 w-5 sm:h-4 sm:w-4" />
              </span>
            </button>
          </div>
        </section>
      </main>

      <Footer />
      {jadwal && <JadwalDialog jadwal={jadwal} dialog={dialogJadwal} />}
    </div>
  );
}
