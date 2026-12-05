// Riwayat masuk semua akun (/info-login). Bisa dibuka tanpa masuk, jadi isinya hanya waktu, nama
// perangkat, dan kota perkiraan (tanpa alamat IP). Tampilan "malam batik": seluruh halaman biru batik
// seperti halaman masuk, aksen emas, panel per akun berisi status sekarang + garis waktu login.
// Satu-satunya gerak: denyut titik hijau sesi aktif.
import { Link, useLoaderData } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { useJudul, SITUS, BODY_BATIK } from '../lib/halaman.js';
import { TEKS_WAKTU } from '../lib/waktu.js';

const STATUS = {
  aktif: { label: 'Sedang aktif', badge: 'bg-green-400/15 text-green-200 ring-green-300/35', titik: 'bg-green-400', selesai: 'Berlaku sampai' },
  digantikan: { label: 'Digantikan', badge: 'bg-amber-300/15 text-amber-100 ring-amber-200/35', titik: 'bg-amber-300', selesai: 'Digantikan login baru' },
  keluar: { label: 'Keluar', badge: 'bg-white/10 text-korpri-50 ring-white/25', titik: 'bg-korpri-200', selesai: 'Keluar' },
  berakhir: { label: 'Berakhir', badge: 'bg-white/5 text-korpri-100 ring-white/15', titik: 'bg-korpri-400', selesai: 'Berakhir' },
};

/** Waktu dalam jam perangkat. */
function Waktu({ ms, format = 'waktu', className }) {
  if (!ms) return null;
  return <time dateTime={new Date(ms).toISOString()} className={className}>{(TEKS_WAKTU[format] || TEKS_WAKTU.waktu)(ms)}</time>;
}

/** Titik status di garis waktu & kepala panel. Sesi aktif berdenyut (hanya bila gerak tidak dikurangi). */
function Titik({ kelas, denyut }) {
  return (
    <span className="relative inline-flex h-2.5 w-2.5 shrink-0">
      {denyut && <span className={`absolute inset-0 rounded-full ${kelas} opacity-60 motion-safe:animate-ping`} />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${kelas}`} />
    </span>
  );
}

function PanelAkun({ a, no }) {
  const kini = a.masuk.find((p) => p.status === 'aktif');
  const terakhir = a.masuk[0];
  const idJudul = `akun-${no}`;
  return (
    <section className="break-inside-avoid rounded border border-white/15 bg-korpri-950/60 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7)] lg:mb-5" aria-labelledby={idJudul}>
      <div className="flex items-center gap-3.5 border-b border-white/10 px-4 py-4 sm:px-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded bg-emas-300 font-display text-xl font-extrabold text-korpri-950" aria-hidden="true">{a.nama.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <h2 id={idJudul} className="text-xl font-extrabold leading-tight text-white">{a.nama}</h2>
          {a.aktif ? (
            <>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-green-200"><Titik kelas="bg-green-400" denyut />Sedang masuk</p>
              <p className="mt-0.5 break-words text-sm text-korpri-100">
                {kini ? <>{kini.perangkat || 'Perangkat tidak dikenal'} · sejak <Waktu ms={kini.t} format="jam" className="tabular-nums" /></> : 'Perangkatnya belum tercatat (masuk sebelum riwayat dicatat)'}
              </p>
            </>
          ) : (
            <>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-korpri-100"><Titik kelas="bg-korpri-400" />Tidak sedang masuk</p>
              {terakhir && <p className="mt-0.5 text-sm text-korpri-200">Terakhir masuk <Waktu ms={terakhir.t} format="relatif" /></p>}
            </>
          )}
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5">
        {a.galat ? (
          <p className="rounded bg-red-400/10 px-4 py-3 text-sm text-red-100 ring-1 ring-red-300/30">Riwayat akun ini gagal dimuat. Coba muat ulang halaman sebentar lagi.</p>
        ) : !a.masuk.length ? (
          <div className="flex items-center gap-3 rounded border border-dashed border-white/20 px-4 py-5 text-sm text-korpri-100">
            <Ikon n="jam" className="h-5 w-5 shrink-0 text-emas-300" />
            <span>Belum ada login yang tercatat. Login berikutnya akan muncul di sini.</span>
          </div>
        ) : (
          <ol className="space-y-6" aria-label={`Login terakhir ${a.nama}`}>
            {a.masuk.map((p, i) => {
              const s = STATUS[p.status] || STATUS.berakhir;
              const redup = p.status !== 'aktif';
              return (
                <li key={i} className="group relative pl-7">
                  {/* Garis waktu: ruas dari titik ini ke login berikutnya (tidak ada di login terakhir) */}
                  <span className="absolute bottom-[-1.5rem] left-[4.5px] top-5 w-px bg-white/15 group-last:hidden" aria-hidden="true" />
                  <span className="absolute left-0 top-[0.55rem]" aria-hidden="true"><Titik kelas={s.titik} denyut={p.status === 'aktif'} /></span>
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                    <Waktu ms={p.t} format="jam" className={`font-display text-xl font-extrabold tabular-nums leading-none ${redup ? 'text-korpri-50' : 'text-white'}`} />
                    <Waktu ms={p.t} format="tanggal" className="text-sm text-korpri-200" />
                    <span className={`ml-auto shrink-0 self-center rounded px-2 py-0.5 font-display text-xs font-bold ring-1 ${s.badge}`}>{s.label}</span>
                  </div>
                  <p className={`mt-2 flex items-start gap-2 break-words font-semibold ${redup ? 'text-korpri-50' : 'text-white'}`}>
                    <Ikon n={p.seluler ? 'hp' : 'laptop'} className="mt-0.5 h-4 w-4 shrink-0 text-emas-300" />
                    <span className="min-w-0">{p.perangkat || 'Perangkat tidak dikenal'}</span>
                  </p>
                  <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-korpri-200">
                    {p.lokasi && <span className="inline-flex items-center gap-1.5"><Ikon n="lokasi" className="h-3.5 w-3.5 shrink-0" />{p.lokasi}</span>}
                    <span className="inline-flex items-center gap-1.5"><Ikon n="jam" className="h-3.5 w-3.5 shrink-0" />{p.ingat ? 'Ingat saya (3 hari)' : 'Tanpa Ingat saya (maks. 12 jam)'}</span>
                  </p>
                  <p className="mt-1 text-sm text-korpri-200">{s.selesai} <Waktu ms={p.status === 'aktif' ? p.sampai : p.selesai} className="tabular-nums" /></p>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

export default function InfoLogin() {
  const { masuk, akun, tersedia } = useLoaderData();
  useJudul(`Riwayat Masuk | ${SITUS}`, BODY_BATIK);
  // Tombol kanan: "Lanjut belajar" bila sedang masuk (pindah di dalam aplikasi), selain itu ke halaman
  // masuk (halaman server, dimuat penuh)
  const tombol = 'inline-flex min-h-[44px] items-center gap-2 rounded bg-emas-300 px-4 py-2 font-display text-sm font-bold text-korpri-950 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)] transition hover:bg-emas-200 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-300/50';
  return (
    <div className="flex min-h-screen flex-col">
      {/* Header gelap sendiri (bukan Header putih), sama untuk yang sudah maupun belum masuk */}
      <header>
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4 sm:px-6">
          {masuk ? (
            <Link to="/" className="mr-auto flex items-center gap-2.5 rounded focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300" aria-label="Materi SKD CPNS 2026 — Beranda">
              <LogoGelap />
            </Link>
          ) : (
            <a href="/" className="mr-auto flex items-center gap-2.5 rounded focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300" aria-label="Materi SKD CPNS 2026 — Beranda">
              <LogoGelap />
            </a>
          )}
          {masuk ? (
            <Link to="/" className={tombol}>Lanjut belajar <Ikon n="panahKanan" className="h-4 w-4" /></Link>
          ) : (
            <a href="/masuk" className={tombol}>Masuk</a>
          )}
        </div>
      </header>
      <main className="flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-12">
        <div className="mx-auto max-w-5xl">
          <h1 tabIndex={-1} className="text-[1.8rem] font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl/10">Riwayat <span className="text-emas-300">Masuk</span></h1>
          <p className="mt-2 max-w-xl text-base text-korpri-100 sm:text-lg">Siapa yang sedang masuk dan dari perangkat apa. Satu akun hanya bisa masuk di satu perangkat; login baru mengeluarkan perangkat sebelumnya.</p>
          {!tersedia && (
            <p className="mt-6 flex max-w-xl items-start gap-2 rounded bg-amber-300/15 px-4 py-3 text-sm text-amber-100 ring-1 ring-amber-200/35">
              <Ikon n="penting" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Riwayat belum tercatat karena penyimpanan (Upstash Redis) belum disambungkan ke situs.</span>
            </p>
          )}
          {/* Kolom mengalir (bukan grid): panel akun yang riwayatnya pendek tidak meninggalkan ruang kosong */}
          <div className="mt-8 space-y-5 sm:mt-10 lg:columns-2 lg:gap-5 lg:space-y-0">
            {akun.map((a, i) => <PanelAkun key={i} a={a} no={i + 1} />)}
          </div>
          <p className="mt-8 max-w-2xl text-sm text-korpri-200">Lokasi adalah perkiraan dari jaringan internet dan bisa meleset, terutama di data seluler. Waktu ditampilkan sesuai jam di perangkatmu.</p>
        </div>
      </main>
    </div>
  );
}

function LogoGelap() {
  return (
    <>
      <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-11 w-11 shrink-0 drop-shadow" />
      <span className="font-display leading-tight">
        <span className="block text-base font-extrabold text-white">Materi SKD</span>
        <span className="block text-xs font-bold tracking-wide text-emas-300">CPNS 2026</span>
      </span>
    </>
  );
}
