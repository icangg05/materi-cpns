// Riwayat masuk (/info-login). Butuh masuk: akun pemantau (icang) melihat semua akun, akun lain hanya
// akunnya sendiri. Isinya waktu, nama perangkat, dan kota perkiraan (tanpa alamat IP). Tampilan
// "malam batik": seluruh halaman biru batik
// seperti halaman masuk, aksen emas, panel per akun berisi status sekarang, akses terakhir (halaman
// apa dan kapan), lalu tombol ke modal berisi seluruh riwayat login. Data dimuat ulang tiap menit
// selama halaman terlihat, jadi status online tetap baru. Dua hal dibedakan: status login perangkat
// ("Masih login", titik diam) dan aktivitas ("Sedang membuka aplikasi"). Satu-satunya gerak: denyut titik
// hijau di kotak Aktivitas, hanya saat aplikasinya sedang dibuka. Halaman ini sendiri tidak dihitung
// sebagai aktivitas (di luar Akar, jadi tidak melapor ?hal=).
// Mode pantau (server/auth.js) hanya terlihat oleh pemantau: aktivitasnya berbunyi "Login sebagai
// <akun> → <halaman>", dan panel akun yang dipantau menyebut kapan terakhir dilihat dan di halaman apa.
// Akun yang dipantau tidak mendapat catatan itu dari server (server/api.js → infoLogin).
import { useEffect, useRef } from 'react';
import { Link, useLoaderData, useRevalidator } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Dialog, useDialog } from '../komponen/Dialog.jsx';
import { useJudul, SITUS, BODY_BATIK } from '../lib/halaman.js';
import { TEKS_WAKTU } from '../lib/waktu.js';

const STATUS = {
  aktif: { label: 'Masih login', badge: 'bg-green-400/15 text-green-200 ring-green-300/35', titik: 'bg-green-400', selesai: 'Login berlaku sampai' },
  digantikan: { label: 'Digantikan', badge: 'bg-amber-300/15 text-amber-100 ring-amber-200/35', titik: 'bg-amber-300', selesai: 'Digantikan login baru' },
  keluar: { label: 'Keluar', badge: 'bg-white/10 text-korpri-50 ring-white/25', titik: 'bg-korpri-200', selesai: 'Keluar' },
  berakhir: { label: 'Berakhir', badge: 'bg-white/5 text-korpri-100 ring-white/15', titik: 'bg-korpri-400', selesai: 'Berakhir' },
};

/** Waktu dalam jam perangkat. */
function Waktu({ ms, format = 'waktu', className }) {
  if (!ms) return null;
  return <time dateTime={new Date(ms).toISOString()} className={className}>{(TEKS_WAKTU[format] || TEKS_WAKTU.waktu)(ms)}</time>;
}

/** Titik status. Berdenyut hanya saat aplikasinya sedang dibuka (dan bila gerak tidak dikurangi). */
function Titik({ kelas, denyut }) {
  return (
    <span className="relative inline-flex h-2.5 w-2.5 shrink-0">
      {denyut && <span className={`absolute inset-0 rounded-full ${kelas} opacity-60 motion-safe:animate-ping`} />}
      <span className={`relative inline-flex h-2.5 w-2.5 rounded-full ${kelas}`} />
    </span>
  );
}

// Aplikasi melapor tiap menit selama terbuka di layar (server mencatat paling sering sekali per
// menit), jadi akses dalam 3 menit terakhir berarti halamannya masih terbuka sekarang
const BATAS_ONLINE_MS = 3 * 60 * 1000;
/** Jeda polling data halaman ini. */
const MUAT_ULANG_MS = 60 * 1000;
/** Akses ini masih baru: aplikasinya sedang terbuka. */
const sedangBuka = (akses) => Boolean(akses?.t && Date.now() - akses.t < BATAS_ONLINE_MS);

/** Satu login di garis waktu modal: info perangkat dan status loginnya saja (aktivitas ada di panel). */
function ItemLogin({ p }) {
  const s = STATUS[p.status] || STATUS.berakhir;
  const redup = p.status !== 'aktif';
  return (
    <li className="group relative pl-7">
      {/* Garis waktu: ruas dari titik ini ke login berikutnya (tidak ada di login terakhir) */}
      <span className="absolute bottom-[-1.5rem] left-[4.5px] top-5 w-px bg-white/15 group-last:hidden" aria-hidden="true" />
      <span className="absolute left-0 top-[0.55rem]" aria-hidden="true"><Titik kelas={s.titik} /></span>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <Waktu ms={p.t} format="jam" className={`font-display text-xl font-extrabold tabular-nums leading-none ${redup ? 'text-korpri-50' : 'text-white'}`} />
        <Waktu ms={p.t} format="tanggal" className="text-sm text-korpri-200" />
        <span className={`ml-auto shrink-0 self-center rounded-full px-2.5 py-0.5 font-display text-xs font-bold ring-1 ${s.badge}`}>{s.label}</span>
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
}

/** "Login sebagai Imam → TWK › Pancasila" (aktivitas pemantau) atau "Halaman: …". */
function HalamanAkses({ akses, online }) {
  const hal = <span className="break-words font-semibold text-white">{akses.hal}</span>;
  if (!akses.sebagai) return <>{online ? 'Halaman' : 'Halaman terakhir'}: {hal}</>;
  return (
    <>
      <Ikon n="mata" className="mr-1.5 inline h-3.5 w-3.5 align-[-0.15em] text-emas-300" />
      {online ? 'Login sebagai' : 'Terakhir login sebagai'} <span className="font-semibold text-white">{akses.sebagai}</span>
      <Ikon n="panahKanan" className="mx-1.5 inline h-3.5 w-3.5 align-[-0.15em] text-emas-300" />
      <span className="sr-only">halaman </span>{hal}
    </>
  );
}

/** Akun ini terakhir dilihat lewat mode pantau: siapa, kapan, dan halaman apa. */
function Dipantau({ d }) {
  const sedang = sedangBuka(d);
  return (
    <div className="mt-3 border-t border-white/10 pt-3 text-sm">
      <p className="flex items-center gap-2 font-semibold text-emas-200">
        <Ikon n="mata" className="h-4 w-4 shrink-0" />
        {sedang ? `Sedang dilihat ${d.oleh} lewat mode pantau` : `Terakhir dilihat ${d.oleh} lewat mode pantau`}
      </p>
      <p className="mt-0.5 text-korpri-200">
        <span className="break-words font-semibold text-korpri-50">{d.hal}</span> · {!sedang && <><Waktu ms={d.t} format="relatif" /> · </>}<Waktu ms={d.t} className="tabular-nums" />
      </p>
    </div>
  );
}

/** Kotak "Aktivitas": sedang membuka aplikasi atau tidak, kapan terakhir, dan halaman apa. */
function AksesTerakhir({ akses, online, dipantau }) {
  return (
    <div className="mb-4 rounded-xl bg-white/[0.06] px-4 py-3 ring-1 ring-white/10">
      <p className="font-display text-xs font-bold uppercase tracking-wide text-emas-300">Aktivitas</p>
      {akses ? (
        <>
          {online ? (
            <p className="mt-1 flex items-center gap-2 font-semibold text-green-200"><Titik kelas="bg-green-400" denyut />Sedang membuka aplikasi</p>
          ) : (
            <p className="mt-1 flex items-center gap-2 font-semibold text-korpri-50"><Titik kelas="bg-korpri-400" />Tidak sedang membuka aplikasi</p>
          )}
          <p className="mt-1.5 text-sm text-korpri-100">
            <HalamanAkses akses={akses} online={online} />
          </p>
          <p className="mt-0.5 text-sm text-korpri-200">
            {online ? 'Tercatat ' : <>Terakhir dibuka <Waktu ms={akses.t} format="relatif" /> · </>}
            <Waktu ms={akses.t} className="tabular-nums" />
          </p>
        </>
      ) : (
        <p className="mt-1 text-sm text-korpri-100">Belum tercatat. Aktivitas dicatat saat akun ini membuka halaman materi.</p>
      )}
      {dipantau && <Dipantau d={dipantau} />}
    </div>
  );
}

function PanelAkun({ a, no }) {
  const kini = a.masuk.filter((p) => p.status === 'aktif'); // bisa dua (DUA_PERANGKAT di server/sesi.js)
  const terakhir = a.masuk[0];
  const idJudul = `akun-${no}`;
  const dialog = useDialog(`riwayat-${no}`);
  const online = kini.some((p) => sedangBuka(p.akses));
  return (
    <section className="rounded-2xl border border-white/15 bg-korpri-950/60 shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7)]" aria-labelledby={idJudul}>
      <div className="flex items-center gap-3.5 border-b border-white/10 px-4 py-4 sm:px-5">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emas-300 font-display text-xl font-extrabold text-korpri-950" aria-hidden="true">{a.nama.charAt(0)}</span>
        <div className="min-w-0 flex-1">
          <h2 id={idJudul} className="text-xl font-extrabold leading-tight text-white">{a.nama}</h2>
          {a.aktif ? (
            <>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-green-200"><Titik kelas="bg-green-400" />Masih login{kini.length > 1 && ` di ${kini.length} perangkat`}</p>
              {kini.map((p) => (
                <p key={p.t} className="mt-0.5 break-words text-sm text-korpri-100">
                  di {p.perangkat || 'perangkat tidak dikenal'} · sejak <Waktu ms={p.t} format="jam" className="tabular-nums" />
                </p>
              ))}
              {!kini.length && <p className="mt-0.5 text-sm text-korpri-100">Perangkatnya belum tercatat (login sebelum riwayat dicatat)</p>}
            </>
          ) : (
            <>
              <p className="mt-1 flex items-center gap-2 text-sm font-bold text-korpri-100"><Titik kelas="bg-korpri-400" />Tidak login</p>
              {terakhir && <p className="mt-0.5 text-sm text-korpri-200">Terakhir login <Waktu ms={terakhir.t} format="relatif" /></p>}
            </>
          )}
        </div>
      </div>

      <div className="px-4 py-5 sm:px-5">
        {a.galat ? (
          <p className="rounded-xl bg-red-400/10 px-4 py-3 text-sm text-red-100 ring-1 ring-red-300/30">Riwayat akun ini gagal dimuat. Coba muat ulang halaman sebentar lagi.</p>
        ) : (
          <>
            <AksesTerakhir akses={a.akses} online={online} dipantau={a.dipantau} />
            {!a.masuk.length ? (
              <div className="flex items-center gap-3 rounded-xl border border-dashed border-white/20 px-4 py-5 text-sm text-korpri-100">
                <Ikon n="jam" className="h-5 w-5 shrink-0 text-emas-300" />
                <span>Belum ada login yang tercatat.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => dialog.buka()}
                aria-haspopup="dialog"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/35 bg-white/5 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-white/10 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-300/40"
              >
                Lihat riwayat login ({a.masuk.length}) <Ikon n="chevron" className="h-4 w-4" />
              </button>
            )}
          </>
        )}
      </div>

      {a.masuk.length > 0 && (
        <Dialog terbuka={dialog.terbuka} onTutup={dialog.tutup} latar labelledBy={`judul-riwayat-${no}`} className="tema-asli m-auto w-[min(calc(100vw-2rem),34rem)] max-w-none overflow-hidden rounded-2xl bg-korpri-950 p-0 text-white shadow-2xl ring-1 ring-white/15">
          <div className="flex max-h-[min(88dvh,48rem)] flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-white/10 py-2 pl-5 pr-2">
              <div className="min-w-0">
                <p id={`judul-riwayat-${no}`} className="font-display text-lg font-extrabold leading-tight">Riwayat masuk {a.nama}</p>
                <p className="text-sm text-korpri-200">{a.masuk.length} login terakhir, terbaru di atas</p>
              </div>
              <button type="button" onClick={dialog.tutup} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-korpri-100 hover:bg-white/10 hover:text-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300" aria-label="Tutup riwayat">
                <Ikon n="tutup" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 py-5">
              <ol className="space-y-6" aria-label={`Semua login ${a.nama}`}>
                {a.masuk.map((p, i) => <ItemLogin key={i} p={p} />)}
              </ol>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}

export default function InfoLogin() {
  // semua = akun pemantau (melihat semua akun beserta catatan mode pantau)
  const { semua: pemantau, akun, tersedia } = useLoaderData();
  useJudul(`Riwayat Masuk | ${SITUS}`, BODY_BATIK);
  // Polling: muat ulang data tiap menit selama tab terlihat dan saat tab dibuka lagi (tanpa bilah
  // muat; posisi gulir tetap). Tiap muat ulang 2 query database untuk semua akun.
  const { revalidate } = useRevalidator();
  const muatUlang = useRef(revalidate);
  muatUlang.current = revalidate;
  useEffect(() => {
    const segarkan = () => !document.hidden && muatUlang.current();
    const t = setInterval(segarkan, MUAT_ULANG_MS);
    document.addEventListener('visibilitychange', segarkan);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', segarkan);
    };
  }, []);
  const tombol = 'inline-flex min-h-10 items-center gap-2 rounded-full bg-emas-300 px-4 py-2 md:min-h-[44px] font-display text-sm font-bold text-korpri-950 shadow-[0_6px_16px_-6px_rgb(0_0_0/0.5)] transition hover:bg-emas-200 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-emas-300/50';
  return (
    <div className="flex min-h-screen flex-col">
      {/* Header gelap sendiri (bukan Header putih). Tingginya tetap, jadi teksnya tidak ikut ukuran teks
          pilihan pengguna (.teks-bawaan). */}
      <header className="teks-bawaan">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-3 px-4 sm:px-6 md:h-16">
          <Link to="/" className="mr-auto flex items-center gap-2.5 rounded-lg focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300" aria-label="Materi SKD CPNS 2026 — Beranda">
            <LogoGelap />
          </Link>
          <Link to="/" className={tombol}>Lanjut belajar <Ikon n="panahKanan" className="h-4 w-4" /></Link>
        </div>
      </header>
      <main className="flex-1 px-4 pb-14 pt-8 sm:px-6 sm:pb-20 sm:pt-12">
        <div className="mx-auto max-w-5xl">
          <h1 tabIndex={-1} className="text-3xl font-extrabold leading-tight tracking-tight focus:outline-hidden sm:text-4xl">Riwayat <span className="text-emas-300">Masuk</span></h1>
          <p className="mt-2 max-w-xl text-base text-korpri-100 sm:text-lg">
            {pemantau ? 'Siapa yang masih login, di perangkat apa, dan kapan terakhir membuka aplikasi.' : 'Akunmu masih login atau tidak, di perangkat apa, dan kapan terakhir membuka aplikasi.'}
          </p>
          {!tersedia && (
            <p className="mt-6 flex max-w-xl items-start gap-2 rounded-xl bg-amber-300/15 px-4 py-3 text-sm text-amber-100 ring-1 ring-amber-200/35">
              <Ikon n="penting" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>Riwayat belum tercatat karena database (Neon) belum disambungkan ke situs.</span>
            </p>
          )}
          {/* Grid baris per baris: tinggi panel hampir sama karena riwayat login ada di modal. Satu akun
              (bukan pemantau): satu panel selebar teks pembuka, tidak setengah layar dengan sisi kosong. */}
          <div className={`mt-8 grid gap-5 sm:mt-10 ${akun.length > 1 ? 'lg:grid-cols-2 lg:items-start' : 'max-w-xl'}`}>
            {akun.map((a, i) => <PanelAkun key={i} a={a} no={i + 1} />)}
          </div>
          <p className="mt-8 max-w-2xl text-sm text-korpri-200">
            <strong className="font-semibold text-korpri-100">Masih login</strong>: perangkat belum keluar.{' '}
            <strong className="font-semibold text-korpri-100">Sedang membuka aplikasi</strong>: aplikasi terbuka di layar dalam 3 menit terakhir (halaman ini tidak dihitung).{' '}
            {pemantau && <><strong className="font-semibold text-korpri-100">Mode pantau</strong>: akun dilihat dari akun lain tanpa membuatnya keluar, hanya untuk melihat (soal tidak bisa dikerjakan). Catatannya hanya tampil untukmu. </>}
            Data diperbarui tiap menit; lokasi hanya perkiraan, waktu mengikuti jam perangkatmu.
          </p>
        </div>
      </main>
    </div>
  );
}

function LogoGelap() {
  return (
    <>
      <img src="/assets/img/logo-pns.webp" alt="" width="44" height="44" className="h-9 w-9 shrink-0 drop-shadow md:h-11 md:w-11" />
      <span className="font-display leading-tight">
        <span className="block text-base font-extrabold text-white">Materi SKD</span>
        <span className="block text-xs font-bold tracking-wide text-emas-300">CPNS 2026</span>
      </span>
    </>
  );
}
