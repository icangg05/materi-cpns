// Satu latihan Mini Tryout (/subtes/:id/latihan/:no): satu halaman dengan tiga tahap.
// 1. Persiapan: pilih durasi (rentang per subtes dari kisi-kisi.json), baca alokasi waktu SKD dan aturan.
//    Tautan kembali ke daftar latihan ada di atas dan di bawah. "Mulai latihan" meminta konfirmasi dulu
//    (modal), karena waktu langsung berjalan dan tidak bisa dijeda. "Ulangi latihan" di halaman hasil
//    memakai modal yang sama dan langsung memulai ujian dengan durasi pengerjaan itu.
//    Tombol setuju di modal mulai dan modal selesai menampilkan tanda memuat sebentar (JEDA_TOMBOL)
//    sebelum tahapnya berganti (diminta pengguna 2026-12-07).
// 2. Ujian: mode fokus tanpa header/navigasi situs, tata letaknya mengikuti struktur simulasi CAT BKN
//    (diminta pengguna 2026-12-21: "ikuti strukturnya saja", tampilannya tetap gaya situs ini): bilah atas
//    berisi nama latihan + peserta, kemajuan "x / n" berbatang, dan hitung mundur; panel Navigasi Soal
//    di kiri (di HP di bawah soal); kartu soal di kanan ("Soal 1 dari 30", label subtes, kotak
//    pertanyaan, opsi) dengan "Simpan dan Lanjutkan" dan "Lewatkan" di bawahnya. Seperti CAT, pilihan
//    baru tersimpan lewat "Simpan dan Lanjutkan"; "Lewatkan" dan pindah nomor membuang pilihan yang
//    belum disimpan. Tanda ragu-ragu tetap ada (tombol kecil di kartu soal). Urutan opsi tiap soal diacak setiap kali ujian dimulai
//    (acakOpsi); jawaban tetap disimpan dengan huruf aslinya, dan susunannya ikut disimpan di riwayat
//    supaya pembahasan tampil sama. Waktu habis → jawaban dikumpulkan otomatis. Selama tahap ini
//    memuat ulang/menutup tab memunculkan peringatan browser, dan pindah halaman di dalam aplikasi
//    (tombol Kembali, tautan) meminta konfirmasi, karena jawaban yang sedang dikerjakan tidak disimpan.
// 3. Hasil (?hasil=<id>): total skor (hijau bila mencapai ambang batas subtes, merah bila di bawahnya),
//    jumlah benar/salah/tidak dijawab, rincian per poin kisi-kisi, tautan pembahasan.
// Tiap pengerjaan yang selesai masuk riwayat akun (lib/penyimpanan.js → server, 5 terakhir per
// latihan). Halaman persiapan menampilkan riwayat itu; tiap entri membuka hasilnya (?hasil=<id>) dan
// pembahasannya, jadi keduanya tetap ada setelah halaman dimuat ulang, aplikasi ditutup, atau di
// perangkat lain. Entri
// yang soalnya sudah diubah sejak dikerjakan hanya menampilkan ringkasannya (riwayatCocok di Ujian.jsx).
// Mode pantau (lib/pantau.js): "Mulai latihan" dan "Ulangi latihan" dimatikan, jadi ujian tidak bisa
// dimulai dan tidak ada riwayat yang ditulis; riwayat akun yang dipantau, beserta hasil dan
// pembahasannya, tetap bisa dilihat.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useBlocker, useLoaderData, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Header, Footer, Pita, LewatiKonten } from '../komponen/Bingkai.jsx';
import { Dialog, useDialog } from '../komponen/Dialog.jsx';
import { Rangkai } from '../komponen/Label.jsx';
import { TOMBOL, IsiSoal, PilihanJawaban, PetaSoal, LabelPoin, AlokasiWaktu, SorotanWaktu, ringkasAlokasi, RekapJawaban, RincianTopik, RingkasanSelesai, WARNA_AMBANG, teksAmbang, riwayatCocok } from '../komponen/Ujian.jsx';
import { useAwal } from '../data.js';
import { usePantau } from '../lib/pantau.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { tutupVideo } from '../lib/pemutar.js';
import { tambahRiwayatLatihan, MAKS_RIWAYAT, kurangiGerak } from '../lib/penyimpanan.js';
import { TEKS_WAKTU } from '../lib/waktu.js';
import { url } from '../../shared/materi.js';
import { NILAI_BENAR, aspekSoal, pilihanDurasi, rekapHasil, ambangLatihan, statusAmbang, sidikSoal, acakOpsi, formatWaktu, waktuTerbaca } from '../../shared/latihan.js';

/** Tautan teks ke daftar latihan (atas dan bawah halaman persiapan, bawah halaman hasil). */
const TAUTAN_DAFTAR = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full text-sm font-bold text-korpri-700 underline-offset-4 hover:text-korpri-900 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400';

/** Lama tanda memuat di tombol "Mulai sekarang" dan "Selesai dan lihat hasil" sebelum tahap berganti (ms). */
const JEDA_TOMBOL = 700;

const PESAN_KELUAR = 'Latihan masih berjalan. Kalau keluar sekarang, semua jawabanmu hilang dan latihan harus diulang dari awal. Tetap keluar?';

/**
 * Bingkai halaman di luar mode ujian (persiapan, hasil, pembahasan, tidak ditemukan): header situs,
 * pita, footer. `lebar`: kolom isi selebar halaman subtes (pembahasan: kartu soal + peta nomor).
 */
export function BingkaiLatihan({ subtes, jejak, lebar = false, children }) {
  return (
    <div className="flex min-h-screen flex-col">
      <LewatiKonten ke="isi" />
      <Header aktif={subtes?.id || ''} kisiSubtes={subtes?.id} />
      <main className="flex-1">
        {subtes && <Pita subtes={subtes} jejak={jejak} />}
        <div id="isi" tabIndex={-1} className={`mx-auto px-4 py-6 focus:outline-hidden sm:px-6 lg:py-10 ${lebar ? 'max-w-6xl' : 'max-w-3xl'}`}>
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}

/** Latihan (atau subtes) di alamat ini tidak ada. */
export function LatihanTidakAda({ subtes }) {
  useJudul(`Latihan tidak ditemukan | ${SITUS}`);
  return (
    <BingkaiLatihan subtes={subtes} jejak={[{ label: 'Mini Tryout' }]}>
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs sm:p-8">
        <h1 tabIndex={-1} className="text-2xl font-extrabold text-korpri-900 focus:outline-hidden">Latihan tidak ditemukan</h1>
        <p className="mt-2 text-slate-700">Nomor latihan ini belum ada. Pilih latihan yang tersedia dari daftar.</p>
        <Link to={subtes ? url.latihan(subtes.id) : '/'} className={`mt-5 ${TOMBOL.dasar} ${TOMBOL.utama}`}>
          {subtes ? `Mini Tryout ${subtes.kode}` : 'Ke beranda'} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
        </Link>
      </div>
    </BingkaiLatihan>
  );
}

export default function LatihanBerwaktu() {
  const { id } = useParams();
  const { kisi } = useAwal();
  const data = useLoaderData();
  const location = useLocation();
  // /subtes/TWK/latihan/1 → /subtes/twk/latihan/1
  if (id !== id.toLowerCase()) {
    return <Navigate replace to={location.pathname.replace(id, id.toLowerCase()) + location.search + location.hash} />;
  }
  const subtes = kisi.subtes.find((s) => s.id === id);
  if (!subtes || !data?.latihan?.soal?.length) return <LatihanTidakAda subtes={subtes} />;
  return <Sesi key={`${subtes.id}/${data.latihan.no}`} subtes={subtes} latihan={data.latihan} />;
}

/**
 * Hitung mundur sampai `batas` (cap waktu). Memanggil `onHabis` sekali saat waktu habis.
 * Sejak sisa 5 menit pilnya merah dan berkedip seperti CAT BKN (.kedip-waktu di src/css/app.css;
 * merah diam bila perangkat disetel mengurangi gerak). Sisa 5 menit dan 1 menit diumumkan ke pembaca
 * layar.
 */
function Pewaktu({ batas, onHabis }) {
  const hitung = () => Math.max(0, Math.ceil((batas - Date.now()) / 1000));
  const [sisa, setSisa] = useState(hitung);
  const [umum, setUmum] = useState('');
  const saatHabis = useRef(onHabis);
  saatHabis.current = onHabis;
  // Ambang yang sudah diumumkan (mulai dari sisa awal, supaya durasi pendek tidak langsung berbunyi)
  const lalu = useRef(sisa);

  useEffect(() => {
    let selesai = false;
    const perbarui = () => {
      const s = Math.max(0, Math.ceil((batas - Date.now()) / 1000));
      setSisa(s);
      for (const [ambang, teks] of [[300, 'Sisa waktu 5 menit.'], [60, 'Sisa waktu 1 menit.']]) {
        if (s <= ambang && lalu.current > ambang && s > 0) setUmum(teks);
      }
      lalu.current = s;
      if (s <= 0 && !selesai) {
        selesai = true;
        saatHabis.current();
      }
    };
    perbarui();
    // Dihitung dari jam, bukan dari jumlah detak: tab yang sempat di latar belakang tetap tepat
    const t = setInterval(perbarui, 250);
    document.addEventListener('visibilitychange', perbarui);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', perbarui);
    };
  }, [batas]);

  const warna = sisa <= 300 ? 'kedip-waktu bg-red-100 text-red-800 ring-red-300' : 'bg-korpri-50 text-korpri-900 ring-korpri-200';
  return (
    <>
      <p role="timer" aria-label={`Sisa waktu ${waktuTerbaca(sisa)}`} className={`inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-display text-xl font-extrabold tabular-nums ring-1 ring-inset transition-colors ${warna}`}>
        <Ikon n="jam" className="h-4 w-4 shrink-0" />
        <span aria-hidden="true">{formatWaktu(sisa)}</span>
      </p>
      <p className="sr-only" aria-live="assertive">{umum}</p>
    </>
  );
}

/**
 * Riwayat pengerjaan satu latihan (halaman persiapan): terbaru dulu, paling banyak MAKS_RIWAYAT.
 * Susunan satu kartu (diminta pengguna 2026-12-07): waktu selesai dengan skor di sampingnya, lalu rapat
 * di bawahnya hanya durasi pengerjaan dan durasi yang dipilih ("18 menit 25 detik dari 20 menit";
 * "Waktu habis · 20 menit" bila waktunya habis), dan tombol Pembahasan. Skor ditulis seperti di halaman
 * hasil: poin yang didapat besar dan berwarna menurut ambang batas (dengan ikon centang/silang),
 * "dari <total>" kecil. Skor tanpa bingkai pil supaya kedua baris teks bisa rapat.
 * Mengetuk kartu di luar tombol membuka hasil pengerjaannya: tautan hasil direntangkan ke seluruh
 * kartu (::after), dan tombol Pembahasan berada di atasnya.
 * Pengerjaan yang soalnya sudah diubah sejak dikerjakan (`utuh` = false) tampil tanpa tautan dan
 * berlabel "Soal versi lama": jawabannya tidak lagi bisa dipasangkan dengan soal sekarang.
 * Tata letak ikut lebar daftar (batas em, jadi ikut ukuran teks pilihan pengguna), dan sama untuk
 * semua kartu pada satu lebar supaya tingginya seragam:
 * - HP: dua baris, skor dan tombol rata kanan. Di bawah 24em tombol turun ke barisnya sendiri, dan di
 *   bawah 21em skor juga turun ke bawah waktu;
 * - mulai 32em: skor tepat di samping waktu, tombol di kanan setinggi kartu (kedua baris melebur ke
 *   grid kartu lewat `contents`).
 */
function Riwayat({ subtes, latihan, riwayat }) {
  const pantau = usePantau();
  const { pengguna } = useAwal();
  const aksi = '@min-[32em]:col-start-4 @min-[32em]:row-span-2 @min-[32em]:row-start-1 @min-[32em]:self-center @min-[32em]:justify-self-end';
  return (
    <section className="mt-6" aria-labelledby="judul-riwayat">
      <h2 id="judul-riwayat" className="text-xl font-extrabold tracking-tight text-korpri-900">Riwayat pengerjaan</h2>
      <ol role="list" className="@container mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {riwayat.map((r) => {
          const ambang = ambangLatihan(subtes, r.maks);
          const status = statusAmbang(r.skor, ambang);
          const w = WARNA_AMBANG[status];
          const kapan = TEKS_WAKTU.waktu(r.selesai);
          return (
            <li
              key={r.id}
              className={`relative px-4 py-3 sm:px-5 @min-[32em]:grid @min-[32em]:grid-cols-[auto_auto_minmax(0,1fr)_auto] @min-[32em]:items-baseline @min-[32em]:gap-x-3 @min-[32em]:gap-y-0.5 ${r.utuh ? 'transition hover:bg-slate-50' : ''}`}
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 @max-[21em]:flex-col @max-[21em]:items-start @min-[32em]:contents">
                {r.utuh ? (
                  <Link
                    to={url.hasilLatihan(subtes.id, latihan.no, r.id)}
                    className="font-semibold leading-5 text-slate-900 after:absolute after:inset-0 focus:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-korpri-400"
                  >
                    <span className="sr-only">Hasil pengerjaan </span>{kapan}
                  </Link>
                ) : (
                  <span className="font-semibold leading-5 text-slate-900">{kapan}</span>
                )}
                <span className={`inline-flex shrink-0 items-baseline gap-1 font-display tabular-nums ${w.teks}`}>
                  <Ikon n={w.ikon} className="h-3.5 w-3.5 shrink-0 self-center" />
                  <span className="sr-only">Skor </span>
                  <span className="text-xl font-extrabold leading-5">{r.skor}</span>
                  <span className="text-xs font-bold text-slate-600">dari {r.maks}</span>
                  {status && <span className="sr-only">, {teksAmbang(status, ambang)}</span>}
                </span>
              </div>
              <div className="mt-0.5 flex items-center justify-between gap-x-2 gap-y-1.5 @max-[24em]:flex-col @max-[24em]:items-start @min-[32em]:contents">
                {/* Dua bagian yang tidak terpotong di tengah: bila tetap tidak muat, patahnya di antara keduanya */}
                <span className="min-w-0 text-sm tabular-nums text-slate-600 @min-[32em]:col-span-3">
                  <span className="sr-only">Durasi pengerjaan </span>
                  {r.habis ? (
                    <Rangkai bagian={['Waktu habis', `${r.durasi} menit`]} />
                  ) : (
                    <>
                      <span className="whitespace-nowrap">{waktuTerbaca(r.pakai)}</span>{' '}
                      <span className="whitespace-nowrap">dari {r.durasi} menit</span>
                    </>
                  )}
                </span>
                {r.utuh ? (
                  // Tombol dibuat pendek supaya baris durasi tetap rapat dengan waktu selesai;
                  // after: memperluas bidang sentuhnya ke ±44px
                  <Link
                    to={url.pembahasan(subtes.id, latihan.no, r.id)}
                    aria-label={`Pembahasan pengerjaan ${kapan}`}
                    className={`${aksi} relative z-10 inline-flex shrink-0 items-center rounded-full border border-korpri-300 bg-korpri-50 px-2.5 py-0.75 font-display text-xs font-bold text-korpri-800 transition after:absolute after:-inset-x-2 after:-inset-y-3 hover:border-korpri-400 hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200 @min-[32em]:px-4 @min-[32em]:py-2 @min-[32em]:text-sm`}
                  >
                    Pembahasan
                  </Link>
                ) : (
                  <span className={`${aksi} inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.75 font-display text-xs font-bold text-slate-700`}>Soal versi lama</span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 max-w-baca text-sm text-slate-600">
        {pantau ? `Riwayat akun ${pengguna.nama}` : 'Tersimpan di akunmu'}, paling banyak {MAKS_RIWAYAT} pengerjaan terakhir.
        {riwayat.some((r) => !r.utuh) && ' Soal latihan ini sudah diperbarui sejak pengerjaan bertanda "Soal versi lama", jadi rincian dan pembahasannya tidak bisa dibuka lagi.'}
      </p>
    </section>
  );
}

/**
 * Tombol setuju di modal: saat `sibuk`, labelnya diganti tanda memuat tanpa mengubah lebar tombol
 * (label tetap menempati tempatnya, hanya disembunyikan). Tidak memakai `disabled` supaya fokus tidak
 * lepas dari tombol; kliknya ditahan oleh pemanggil.
 */
function TombolSetuju({ sibuk, teksSibuk, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-busy={sibuk || undefined} aria-disabled={sibuk || undefined} className={`${TOMBOL.dasar} ${TOMBOL.utama} relative aria-busy:cursor-progress`}>
      <span className={sibuk ? 'invisible' : ''} aria-hidden={sibuk || undefined}>{children}</span>
      {sibuk && (
        <span className="absolute inset-0 grid place-items-center">
          <Ikon n="pemutar" className="h-5 w-5 animate-spin" />
          <span className="sr-only" role="status">{teksSibuk}</span>
        </span>
      )}
    </button>
  );
}

/** Keterangan di atas tombol mulai saat mode pantau. */
function CatatanPantau() {
  return (
    <p className="mt-8 flex max-w-baca items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-200">
      <Ikon n="mata" className="mt-0.5 h-4 w-4 shrink-0" />
      <span><strong className="font-bold">Mode pantau:</strong> latihan hanya bisa dilihat, tidak bisa dikerjakan.</span>
    </p>
  );
}

/**
 * Modal konfirmasi sebelum ujian dimulai (dari "Mulai latihan" dan "Ulangi latihan"): waktu langsung
 * berjalan begitu disetujui. Bila riwayat sudah penuh, modal ini menyebut pengerjaan tertua yang akan
 * terbuang. `children`: tambahan di bawah tombol (mis. tautan ganti durasi).
 */
function KonfirmasiMulai({ dlg, idJudul, judul, teks, n, menit, terbuang, sibuk, onMulai, children }) {
  return (
    <Dialog terbuka={dlg.terbuka} onTutup={sibuk ? () => {} : dlg.tutup} labelledBy={idJudul} className="m-auto w-[min(calc(100vw-2rem),26rem)] rounded-2xl bg-white p-0 text-slate-800 shadow-2xl">
      <div className="p-5 sm:p-6">
        <h2 id={idJudul} className="font-display text-xl font-extrabold text-korpri-900">{judul}</h2>
        <p className="mt-1 text-slate-700">{teks}</p>
        <dl className="mt-4 grid grid-cols-2 divide-x divide-slate-200 rounded-xl border border-slate-200 text-center">
          {[['Soal', n], ['Menit', menit]].map(([label, nilai]) => (
            <div key={label} className="px-2 py-3">
              <dd className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">{nilai}</dd>
              <dt className="mt-1 text-xs leading-tight text-slate-600">{label}</dt>
            </div>
          ))}
        </dl>
        {terbuang && (
          <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <Ikon n="info" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>Riwayat sudah berisi {MAKS_RIWAYAT} pengerjaan. Setelah latihan ini selesai, pengerjaan tertua ({TEKS_WAKTU.waktu(terbuang.selesai)}) terhapus dari riwayat.</span>
          </p>
        )}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={sibuk ? undefined : dlg.tutup} aria-disabled={sibuk || undefined} className={`${TOMBOL.dasar} ${TOMBOL.garis} aria-disabled:opacity-50`}>Batal</button>
          <TombolSetuju sibuk={sibuk} teksSibuk="Memulai latihan…" onClick={onMulai}>Mulai sekarang</TombolSetuju>
        </div>
        {children}
      </div>
    </Dialog>
  );
}

function Sesi({ subtes, latihan }) {
  const { kisi, pengguna } = useAwal();
  const pantau = usePantau();
  const location = useLocation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const soal = latihan.soal;
  const n = soal.length;
  const nama = `${latihan.judul} ${subtes.kode}`;
  // Subtes tanpa `waktu` di kisi-kisi: satu menit per soal
  const pilihan = useMemo(() => {
    const p = pilihanDurasi(subtes.waktu);
    return p.length ? p : [Math.max(1, n)];
  }, [subtes.waktu, n]);

  const [riwayat, setRiwayat] = useState(() => riwayatCocok(subtes, latihan));
  const [ujian, setUjian] = useState(false);
  // Pengerjaan yang baru selesai: hasilnya tampil saat itu juga, tanpa menunggu alamatnya (?hasil=<id>)
  // menyusul. Begitu alamat berganti (ke mana pun), alamatlah yang menentukan lagi.
  const [idBaru, setIdBaru] = useState('');
  useEffect(() => setIdBaru(''), [location.key]);
  const idAlamat = params.get('hasil') || '';
  const dilihat = ujian ? null : riwayat.find((r) => r.utuh && r.id === (idBaru || idAlamat)) || null;
  const fase = ujian ? 'ujian' : dilihat ? 'hasil' : 'siap';
  // Durasi awal: yang dipakai di pengerjaan terakhir
  const [durasi, setDurasi] = useState(() => (riwayat[0] && pilihan.includes(riwayat[0].durasi) ? riwayat[0].durasi : pilihan[0]));
  const [jawab, setJawab] = useState(() => soal.map(() => ''));
  const [ragu, setRagu] = useState(() => soal.map(() => false));
  // Susunan opsi tiap soal selama ujian ini (huruf asli dalam urutan acak), dibuat ulang tiap mulai
  const [urutan, setUrutan] = useState(() => soal.map((q) => Object.keys(q.opsi || {})));
  const [aktif, setAktif] = useState(0);
  // Pilihan di soal aktif yang belum disimpan ("Simpan dan Lanjutkan"); null = sama dengan jawaban tersimpan
  const [draf, setDraf] = useState(null);
  const waktu = useRef({ mulai: 0, batas: 0 });
  const kini = useRef({ jawab, ragu, urutan });
  kini.current = { jawab, ragu, urutan };
  const dlg = useDialog('selesai-latihan');
  const tutupDlg = useRef(dlg);
  tutupDlg.current = dlg;
  const dlgMulai = useDialog('mulai-latihan');
  const dlgUlang = useDialog('ulangi-latihan');
  // Tanda memuat di tombol setuju: 'mulai' (modal mulai/ulangi) atau 'selesai' (modal selesai)
  const [sibuk, setSibuk] = useState('');
  const jeda = useRef(0);
  useEffect(() => () => clearTimeout(jeda.current), []);
  const sudahSelesai = useRef(false);

  useJudul(`${fase === 'hasil' ? 'Hasil ' : ''}${nama} · ${SITUS}`);

  // ---- Peringatan sebelum meninggalkan ujian ----
  // Muat ulang, tutup tab, atau pindah situs: dialog bawaan browser (teksnya tidak bisa diatur).
  useEffect(() => {
    if (fase !== 'ujian') return;
    const tahan = (e) => {
      e.preventDefault();
      e.returnValue = ''; // browser lama membutuhkan ini agar dialognya muncul
    };
    addEventListener('beforeunload', tahan);
    return () => removeEventListener('beforeunload', tahan);
  }, [fase]);
  // Pindah halaman di dalam aplikasi (tombol Kembali, tautan): konfirmasi. Membuka/menutup dialog
  // hanya mengubah state riwayat di alamat yang sama, jadi tidak ikut ditahan.
  const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }) => fase === 'ujian' && currentLocation.pathname !== nextLocation.pathname, [fase]));
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(PESAN_KELUAR)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  // Mode fokus: video yang sedang diputar (lib/pemutar.js) ditutup begitu ujian dimulai
  useEffect(() => {
    if (fase === 'ujian') tutupVideo();
  }, [fase]);

  // ---- Masuk/keluar mode ujian, pindah soal: mulai dari atas, fokus ke judulnya ----
  // Persiapan ↔ hasil berpindah lewat alamat, jadi gulir dan fokusnya diurus PengelolaGulir
  // (termasuk memulihkan posisi saat Kembali).
  const faseLalu = useRef(fase);
  useLayoutEffect(() => {
    const lalu = faseLalu.current;
    faseLalu.current = fase;
    if (lalu === fase || (lalu !== 'ujian' && fase !== 'ujian')) return;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('[data-fokus-tahap]')?.focus({ preventScroll: true });
  }, [fase]);
  const pindahSoal = useRef(false);
  useLayoutEffect(() => {
    if (!pindahSoal.current) return;
    pindahSoal.current = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.querySelector('[data-fokus-soal]')?.focus({ preventScroll: true });
  }, [aktif]);

  function mulai(menit) {
    // Dari modal konfirmasi: buang entri riwayatnya, supaya Kembali tidak membuka modal itu lagi
    if (dlgMulai.terbuka) dlgMulai.tutup();
    if (dlgUlang.terbuka) dlgUlang.tutup();
    setDurasi(menit);
    setJawab(soal.map(() => ''));
    setRagu(soal.map(() => false));
    setUrutan(soal.map((q) => acakOpsi(q)));
    setAktif(0);
    setDraf(null);
    // Waktu baru berjalan di sini, setelah tanda memuat tombol selesai
    const kiniMs = Date.now();
    waktu.current = { mulai: kiniMs, batas: kiniMs + menit * 60 * 1000 };
    sudahSelesai.current = false;
    setUjian(true);
  }

  /** `saat`: waktu latihan diakhiri (ms); bawaan sekarang. Hanya berjalan sekali per pengerjaan. */
  function selesaikan(habis, saat = Date.now()) {
    if (sudahSelesai.current) return;
    sudahSelesai.current = true;
    clearTimeout(jeda.current);
    setSibuk('');
    const { jawab: j, ragu: r, urutan: u } = kini.current;
    const total = durasi * 60;
    const pakai = habis ? total : Math.min(total, Math.max(0, Math.round((saat - waktu.current.mulai) / 1000)));
    const rekap = rekapHasil(soal, j);
    const idEntri = tambahRiwayatLatihan(pengguna.nama, subtes.id, latihan.no, { durasi, pakai, habis, skor: rekap.skor, maks: rekap.maks, sidik: soal.map(sidikSoal), jawab: j, ragu: r, urutan: u });
    setRiwayat(riwayatCocok(subtes, latihan));
    setIdBaru(idEntri);
    setUjian(false);
    // Alamat hasil: menggantikan entri dialog konfirmasi bila masih terbuka; bila tidak (waktu habis),
    // menjadi entri baru. Dua-duanya berakhir sama: Kembali dari hasil → halaman persiapan latihan ini.
    navigate(url.hasilLatihan(subtes.id, latihan.no, idEntri), { replace: tutupDlg.current.terbuka });
  }

  // Tombol setuju di modal: tanda memuat sebentar, lalu tahapnya berganti. Pemanggilan tertunda memakai
  // fungsi dan keadaan dialog TERBARU (lewat ref). Bila modalnya sudah ditutup lewat tombol Kembali
  // selama menunggu, tindakannya dibatalkan.
  const terbaru = useRef(null);
  terbaru.current = { mulai, selesaikan, dlg, dlgMulai, dlgUlang };
  function mintaMulai(menit) {
    if (sibuk || pantau) return;
    setSibuk('mulai');
    jeda.current = setTimeout(() => {
      const t = terbaru.current;
      setSibuk('');
      if (t.dlgMulai.terbuka || t.dlgUlang.terbuka) t.mulai(menit);
    }, JEDA_TOMBOL);
  }
  function mintaSelesai() {
    if (sibuk) return;
    const saat = Date.now(); // lama pengerjaan dihitung sampai tombol ditekan, bukan sampai tanda memuat selesai
    setSibuk('selesai');
    jeda.current = setTimeout(() => {
      const t = terbaru.current;
      setSibuk('');
      if (t.dlg.terbuka) t.selesaikan(false, saat);
    }, JEDA_TOMBOL);
  }

  const tampilkan = (ke) => {
    const i = Math.max(0, Math.min(n - 1, ke));
    if (i === aktif) return;
    // Pindah nomor = pilihan yang belum disimpan dibuang, seperti CAT
    setDraf(null);
    pindahSoal.current = true;
    setAktif(i);
  };
  /** Soal sesudah yang aktif; di soal terakhir: soal kosong pertama, atau modal selesai bila semua terisi. */
  const lanjut = (j) => {
    if (aktif < n - 1) return tampilkan(aktif + 1);
    const kosong = j.findIndex((x, i) => !x && i !== aktif);
    if (kosong >= 0) return tampilkan(kosong);
    setDraf(null);
    dlg.buka();
  };
  function simpanLanjut() {
    const j = draf === null ? jawab : jawab.map((x, i) => (i === aktif ? draf : x));
    if (draf !== null) setJawab(j);
    lanjut(j);
  }

  // =============== Tahap ujian ===============
  if (fase === 'ujian') {
    const q = soal[aktif];
    const dijawab = jawab.filter(Boolean).length;
    const nRagu = ragu.filter(Boolean).length;
    const pilihKini = draf ?? jawab[aktif];
    const belumDisimpan = draf !== null && draf !== jawab[aktif];
    const butir = soal.map((_, i) => ({ i, status: ragu[i] ? 'ragu' : jawab[i] ? 'dijawab' : 'kosong', dijawab: Boolean(jawab[i]) }));
    return (
      // sedang-ujian: saran pasang disembunyikan selama ujian berjalan (src/css/app.css)
      <div className="sedang-ujian min-h-screen">
        {/* Bilah atas gaya CAT: nama latihan + peserta | kemajuan | hitung mundur + Selesai.
            Di bawah lg kemajuan turun ke baris kedua selebar layar. */}
        <header className="tema-asli sticky top-0 z-30 bg-korpri-900 pt-[env(safe-area-inset-top)] text-white shadow-md">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2 sm:px-6 lg:h-16 lg:flex-nowrap lg:gap-x-6 lg:py-0">
            <div className="min-w-0 flex-1 lg:w-60 lg:flex-none">
              <p className="truncate font-display text-sm font-extrabold leading-tight sm:text-base">{nama}</p>
              <p className="truncate text-xs text-korpri-200">Peserta: {pengguna.nama}</p>
            </div>
            <div className="order-last w-full lg:order-none lg:w-auto lg:flex-1">
              <div className="mb-1 flex justify-between text-xs text-korpri-200">
                <span>Dijawab</span>
                <span className="tabular-nums"><span className="font-bold text-white">{dijawab}</span> / {n}</span>
              </div>
              <div role="progressbar" aria-label="Soal yang sudah dijawab" aria-valuemin={0} aria-valuemax={n} aria-valuenow={dijawab} aria-valuetext={`${dijawab} dari ${n} soal dijawab`} className="h-2 overflow-hidden rounded-full bg-white/15">
                <div className="h-full rounded-full bg-emas-400 transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(dijawab / n) * 100}%` }} />
              </div>
            </div>
            <Pewaktu batas={waktu.current.batas} onHabis={() => selesaikan(true)} />
            <button type="button" onClick={() => dlg.buka()} aria-haspopup="dialog" className={`${TOMBOL.dasar} ${TOMBOL.emas} h-11 shrink-0`}>Selesai</button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-3 pb-28 pt-4 sm:px-6 lg:pb-10 lg:pt-6">
          <h1 className="sr-only">{nama}: sedang dikerjakan</h1>
          <div className="lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:items-start lg:gap-6">
            {/* Kartu soal dulu di urutan baca (HP: di atas), panel navigasi tampil di kiri mulai lg */}
            <article className="teks-penuh min-w-0 rounded-xl border border-slate-200 bg-white shadow-xs lg:col-start-2" aria-labelledby="judul-soal">
              <div className="border-b border-slate-200 p-4 sm:px-6 sm:py-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 id="judul-soal" data-fokus-soal data-fokus-tahap tabIndex={-1} className="min-w-0 pt-1 font-display text-xl font-extrabold text-korpri-900 focus:outline-hidden sm:text-2xl">
                    Soal {aktif + 1} <span className="font-semibold text-slate-500">dari {n}</span>
                  </h2>
                  <button
                    type="button"
                    aria-pressed={ragu[aktif]}
                    onClick={() => setRagu((lama) => lama.map((x, i) => (i === aktif ? !x : x)))}
                    className={`${TOMBOL.bentuk} h-11 shrink-0 px-3 text-sm ${ragu[aktif] ? 'border border-amber-400 bg-amber-100 text-amber-900 hover:bg-amber-200 focus-visible:ring-amber-200' : TOMBOL.garis}`}
                  >
                    <Ikon n="bendera" className="h-4 w-4 shrink-0" />
                    Ragu-ragu
                  </button>
                </div>
                {/* Label subtes seperti di CAT; sudut kotak (bukan pil) supaya tetap rapi bila terlipat */}
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center rounded-md bg-korpri-700 px-2.5 py-1 font-display text-xs font-bold leading-snug text-white">{subtes.nama} ({subtes.kode})</span>
                  {/* Soal TKP: aspeknya ikut tampil, seperti label di soal asli */}
                  <LabelPoin teks={aspekSoal(q, subtes)} />
                </div>
              </div>

              <div className="p-4 sm:p-6">
                <div className="rounded-lg border-l-4 border-korpri-600 bg-slate-50 p-4 sm:p-5">
                  <IsiSoal q={q} />
                </div>
                <div className="mt-5">
                  <PilihanJawaban q={q} nomor={aktif + 1} pilih={pilihKini} urutan={urutan[aktif]} onPilih={(k) => setDraf(k === pilihKini ? '' : k)} />
                </div>
                <p aria-live="polite" className="mt-3 min-h-5 text-sm text-amber-900">
                  {belumDisimpan && (
                    <span className="inline-flex items-start gap-1.5"><Ikon n="info" className="mt-0.5 h-4 w-4 shrink-0" />Pilihan belum disimpan. Tekan Simpan dan Lanjutkan.</span>
                  )}
                </p>
              </div>

              {/* Tombol CAT. HP: menempel di bawah layar (terjangkau jempol), dengan tombol ke panel navigasi.
                  lg ke atas: kaki kartu, Simpan di kiri dan Lewatkan di kanan.
                  Bilah sempit (container query): ikon kedua tombol disembunyikan bila labelnya tidak muat
                  (HP 390px pada ukuran teks bawaan), lalu tombol navigasi (HP 320px; panelnya tetap ada di
                  bawah kartu). Batasnya = bagian tetap (rem: padding, ikon, tombol 44px, jarak) + label (em),
                  jadi ikut ukuran teks pilihan pengguna. */}
              <div className="@container fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 text-sm lg:static lg:z-auto lg:rounded-b-xl lg:px-6 lg:py-4">
                <div className="mx-auto flex max-w-7xl items-center gap-2">
                  <button type="button" onClick={simpanLanjut} className={`${TOMBOL.bentuk} ${TOMBOL.utama} min-h-11 min-w-0 flex-1 px-4 text-center text-sm leading-tight lg:flex-none`}>
                    <Ikon n="simpan" className="h-4 w-4 shrink-0 @max-[calc(11.25rem+15.5em)]:hidden" />
                    <span>Simpan dan Lanjutkan</span>
                  </button>
                  <a
                    href="#peta-soal"
                    onClick={(e) => {
                      e.preventDefault();
                      const el = document.getElementById('peta-soal');
                      el?.scrollIntoView({ block: 'start', behavior: kurangiGerak.matches ? 'auto' : 'smooth' });
                      el?.focus({ preventScroll: true });
                    }}
                    className={`${TOMBOL.bentuk} ${TOMBOL.garis} h-11 w-11 shrink-0 lg:hidden @max-[calc(8.25rem+15.5em)]:hidden`}
                  >
                    <Ikon n="daftar" className="h-4 w-4 shrink-0" />
                    <span className="sr-only">Navigasi soal</span>
                  </a>
                  <button type="button" onClick={() => { setDraf(null); lanjut(jawab); }} className={`${TOMBOL.bentuk} ${TOMBOL.garis} h-11 shrink-0 px-4 text-sm lg:ml-auto`}>
                    <Ikon n="lewati" className="h-4 w-4 shrink-0 @max-[calc(11.25rem+15.5em)]:hidden" />
                    Lewatkan
                  </button>
                </div>
              </div>
            </article>

            <section id="peta-soal" tabIndex={-1} aria-labelledby="judul-peta" className="mt-6 scroll-mt-28 rounded-xl border border-slate-200 bg-white p-4 shadow-xs focus:outline-hidden lg:sticky lg:top-22 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain">
              <h2 id="judul-peta" className="flex items-center gap-2 font-display text-base font-extrabold text-korpri-900">
                <Ikon n="daftar" className="h-4 w-4 shrink-0" /> Navigasi Soal
              </h2>
              <p className="mb-3 mt-0.5 text-sm tabular-nums text-slate-600">
                <Rangkai bagian={[`${dijawab} dijawab`, `${n - dijawab} belum`, ...(nRagu ? [`${nRagu} ragu-ragu`] : [])]} />
              </p>
              <PetaSoal butir={butir} aktif={aktif} onPilih={tampilkan} legenda={['dijawab', 'ragu', 'kosong']} label="Nomor soal" />
            </section>
          </div>
        </main>

        <Dialog terbuka={dlg.terbuka} onTutup={sibuk ? () => {} : dlg.tutup} labelledBy="selesai-judul" className="m-auto w-[min(calc(100vw-2rem),26rem)] rounded-2xl bg-white p-0 text-slate-800 shadow-2xl">
          <div className="p-5 sm:p-6">
            <h2 id="selesai-judul" className="font-display text-xl font-extrabold text-korpri-900">Selesaikan latihan?</h2>
            <p className="mt-1 text-slate-700">Setelah diselesaikan, jawaban tidak bisa diubah lagi dan hasilnya langsung dinilai.</p>
            <RingkasanSelesai dijawab={dijawab} ditandai={['Ragu-ragu', nRagu]} kosong={jawab.flatMap((p, i) => (p ? [] : [i + 1]))} />
            {belumDisimpan && (
              <p className="mt-3 flex items-start gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                <Ikon n="simpan" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>Pilihan di soal {aktif + 1} belum disimpan, jadi tidak ikut dinilai.</span>
              </p>
            )}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={sibuk ? undefined : dlg.tutup} aria-disabled={sibuk === 'selesai' || undefined} className={`${TOMBOL.dasar} ${TOMBOL.garis} aria-disabled:opacity-50`}>Kembali ke soal</button>
              <TombolSetuju sibuk={sibuk === 'selesai'} teksSibuk="Menilai jawaban…" onClick={mintaSelesai}>Selesai dan lihat hasil</TombolSetuju>
            </div>
          </div>
        </Dialog>
      </div>
    );
  }

  // Alamat menunjuk pengerjaan yang tidak bisa dibuka: sudah terbuang dari riwayat, dari perangkat
  // lain, atau soalnya sudah diubah sejak dikerjakan
  if (idAlamat && !dilihat) return <Navigate replace to={url.latihanNo(subtes.id, latihan.no)} />;

  // Remah latihan memakai nama lengkapnya ("Latihan 1 TWK") dan tetap tampil di HP di halaman persiapan
  const jejak = [{ label: 'Mini Tryout', href: url.latihan(subtes.id) }, { label: nama, tampil: true }];
  // Riwayat sudah penuh: pengerjaan baru membuang yang tertua (disebut di modal mulai)
  const terbuang = riwayat.length >= MAKS_RIWAYAT ? riwayat.at(-1) : null;

  // =============== Tahap hasil ===============
  if (dilihat) {
    const tersimpan = dilihat;
    // Ulangi latihan: durasi pengerjaan ini (bila masih termasuk pilihan)
    const menitUlang = pilihan.includes(tersimpan.durasi) ? tersimpan.durasi : pilihan[0];
    const rekap = rekapHasil(soal, tersimpan.jawab);
    const tkp = soal.some((q) => q.skor);
    // Ambang batas subtes (disesuaikan dengan nilai maksimal latihan ini): hijau bila tercapai, merah bila tidak
    const ambang = ambangLatihan(subtes, rekap.maks);
    const status = statusAmbang(rekap.skor, ambang);
    const warna = WARNA_AMBANG[status];
    return (
      <BingkaiLatihan subtes={subtes} jejak={[jejak[0], { label: nama, href: url.latihanNo(subtes.id, latihan.no) }, { label: 'Hasil' }]}>
        <h1 tabIndex={-1} data-fokus-tahap className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl">Hasil {nama}</h1>
        <p className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-slate-600">
          <Ikon n="jam" className="h-4 w-4 shrink-0" /> <span><span className="sr-only">Dikerjakan </span>{TEKS_WAKTU.waktu(tersimpan.selesai)}</span>
        </p>
        <p className="mt-1 text-slate-700">
          {tersimpan.habis
            ? `Waktu ${tersimpan.durasi} menit habis, jadi jawabanmu dikumpulkan otomatis.`
            : `Selesai dalam ${waktuTerbaca(tersimpan.pakai)} dari ${tersimpan.durasi} menit yang dipilih.`}
        </p>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6" aria-labelledby="judul-skor">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <h2 id="judul-skor" className="flex items-baseline gap-2 font-display">
              <span className="text-lg font-bold text-slate-700">Total skor</span>{' '}
              <span className={`text-5xl font-extrabold ${warna.teks}`}>{rekap.skor}</span>{' '}
              <span className="text-lg font-bold text-slate-600">dari {rekap.maks}</span>
            </h2>
            <p className="text-sm text-slate-600">{tkp ? 'Tiap opsi bernilai 1–5, kosong 0.' : `Benar ${NILAI_BENAR} poin, salah atau kosong 0.`}</p>
          </div>
          {status && (
            <p className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-sm font-bold ring-1 ring-inset ${warna.pil}`}>
              <Ikon n={warna.ikon} className="h-4 w-4 shrink-0" />
              {teksAmbang(status, ambang).replace(/^./, (h) => h.toUpperCase())}
            </p>
          )}
          <div className="mt-5">
            <RekapJawaban rekap={rekap} />
          </div>
        </section>

        {rekap.perTopik.length > 1 && (
          <section className="mt-8" aria-labelledby="judul-rincian">
            <h2 id="judul-rincian" className="text-xl font-extrabold tracking-tight text-korpri-900">Rincian per poin kisi-kisi</h2>
            <p className="mb-4 mt-0.5 text-sm text-slate-600">Poin dengan jawaban benar paling sedikit layak dibaca ulang lebih dulu.</p>
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
              <RincianTopik subtes={subtes} perTopik={rekap.perTopik} />
            </div>
          </section>
        )}

        <div className="mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <Link to={url.pembahasan(subtes.id, latihan.no, tersimpan.id)} className={`${TOMBOL.besar} ${TOMBOL.utama}`}>
            Lihat pembahasan <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
          </Link>
          <button type="button" onClick={() => dlgUlang.buka()} disabled={Boolean(pantau)} aria-haspopup="dialog" className={`${TOMBOL.besar} ${TOMBOL.garis} disabled:pointer-events-none disabled:opacity-50`}>
            <Ikon n="ulang" className="h-4 w-4 shrink-0" /> Ulangi latihan
          </button>
          <Link to={url.latihan(subtes.id)} className={`${TAUTAN_DAFTAR} justify-center px-3`}>
            Latihan lain
          </Link>
        </div>

        {/* Ulangi: langsung mulai dengan durasi pengerjaan ini; durasi lain dipilih di halaman persiapan
            (tautan di dalam dialog menutup dialognya dan menggantikan entri riwayatnya, lihat Dialog.jsx) */}
        <KonfirmasiMulai
          dlg={dlgUlang}
          idJudul="ulang-judul"
          judul={`Ulangi ${nama}?`}
          teks="Latihan diulang dari awal dengan soal yang sama. Waktu langsung berjalan dan tidak bisa dijeda. Jangan memuat ulang atau menutup halaman sampai selesai, karena jawaban tidak disimpan."
          n={n}
          menit={menitUlang}
          terbuang={terbuang}
          sibuk={sibuk === 'mulai'}
          onMulai={() => mintaMulai(menitUlang)}
        >
          {pilihan.length > 1 && (
            <p className="mt-3 text-center sm:text-right">
              <Link to={url.latihanNo(subtes.id, latihan.no)} className={`${TAUTAN_DAFTAR} px-1`}>Pilih durasi lain</Link>
            </p>
          )}
        </KonfirmasiMulai>
      </BingkaiLatihan>
    );
  }

  // =============== Tahap persiapan ===============
  const ideal = pilihan[0];
  const saatTombolDurasi = (ev) => {
    const i = pilihan.indexOf(durasi);
    const j = ['ArrowRight', 'ArrowDown'].includes(ev.key) ? i + 1 : ['ArrowLeft', 'ArrowUp'].includes(ev.key) ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? pilihan.length - 1 : null;
    if (j === null) return;
    ev.preventDefault();
    const m = pilihan[(j + pilihan.length) % pilihan.length];
    setDurasi(m);
    document.getElementById(`durasi-${m}`)?.focus();
  };
  const alokasi = ringkasAlokasi(kisi);
  return (
    <BingkaiLatihan subtes={subtes} jejak={jejak}>
      <Link to={url.latihan(subtes.id)} className={`${TAUTAN_DAFTAR} -mt-2 mb-2 pr-2`}>
        <Ikon n="panahKiri" className="h-4 w-4 shrink-0" /> Kembali ke daftar latihan
      </Link>
      <h1 tabIndex={-1} data-fokus-tahap className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl">{nama}</h1>
      <p className="mt-2 max-w-baca text-sm text-slate-600">
        {n} soal pilihan ganda. {soal.some((q) => q.skor) ? 'Tiap opsi bernilai 1–5.' : `Benar ${NILAI_BENAR} poin, salah atau kosong 0.`}
      </p>
      {latihan.sumber && <p className="mt-1 max-w-baca text-sm leading-relaxed text-slate-600">{latihan.sumber}</p>}

      {riwayat.length > 0 && <Riwayat subtes={subtes} latihan={latihan} riwayat={riwayat} />}

      {/* Disorot emas dan mendahului pilihan durasi: yang dilatih Mini Tryout adalah manajemen waktu */}
      <SorotanWaktu
        id="judul-waktu"
        kelas="mt-6"
        judul={<><mark className="stabilo">Manajemen waktu</mark> yang baik</>}
        teks={`${alokasi.kalimat} Totalnya ${alokasi.menit} menit, sama dengan waktu SKD untuk ${alokasi.soal} soal.`}
      >
        <AlokasiWaktu kisi={kisi} sorot={subtes.id} />
      </SorotanWaktu>

      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6" aria-labelledby="judul-durasi">
        <h2 id="judul-durasi" className="text-xl font-extrabold tracking-tight text-korpri-900">Pilih durasi</h2>
        <p className="mt-1 max-w-baca text-slate-700">
          {pilihan.length > 1
            ? `${ideal} menit adalah jatah ${subtes.kode} saat ujian. Selagi membiasakan tempo, boleh lebih longgar sampai ${pilihan.at(-1)} menit.`
            : `Waktu pengerjaan ${ideal} menit.`}
        </p>
        <div role="radiogroup" aria-labelledby="judul-durasi" onKeyDown={saatTombolDurasi} className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
          {pilihan.map((m) => {
            const on = m === durasi;
            return (
              <button
                key={m}
                type="button"
                role="radio"
                id={`durasi-${m}`}
                aria-checked={on}
                aria-label={`${m} menit${m === ideal && pilihan.length > 1 ? ', jatah saat ujian' : ''}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setDurasi(m)}
                className={`relative flex min-h-[60px] flex-col items-center justify-center rounded-lg border px-2 py-2 transition focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200 ${on ? 'border-korpri-700 bg-korpri-700 text-white shadow-xs' : 'border-slate-300 bg-white text-slate-800 hover:border-korpri-300 hover:bg-korpri-50'}`}
              >
                <span className="font-display text-2xl font-extrabold leading-none tabular-nums">{m}</span>
                <span className={`mt-1 text-xs leading-none ${on ? 'text-korpri-100' : 'text-slate-600'}`}>{m === ideal && pilihan.length > 1 ? 'menit · ideal' : 'menit'}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-8" aria-labelledby="judul-aturan">
        <h2 id="judul-aturan" className="text-xl font-extrabold tracking-tight text-korpri-900">Sebelum mulai</h2>
        <ul role="list" className="mt-3 space-y-2.5 text-slate-700">
          {[
            ['jam', <>Waktu berjalan begitu kamu menekan <strong className="font-semibold text-slate-900">Mulai latihan</strong> dan tidak bisa dijeda. Saat waktu habis, jawaban dikumpulkan otomatis.</>],
            ['bendera', <>Jawaban bisa diubah kapan saja sebelum selesai. Tandai <strong className="font-semibold text-slate-900">Ragu-ragu</strong> untuk soal yang ingin dicek lagi.</>],
            ['acak', <>Urutan pilihan jawaban diacak setiap kali latihan dimulai, seperti di CAT. Pembahasan memakai urutan yang sama dengan saat kamu mengerjakan.</>],
            ['penting', <><strong className="font-semibold text-slate-900">Jangan memuat ulang atau menutup halaman</strong> selama mengerjakan: jawaban tidak disimpan dan latihan harus diulang. Browser akan meminta konfirmasi dulu.</>],
            ['mata', <>Kunci dan pembahasan baru terbuka setelah latihan diselesaikan.</>],
          ].map(([ikon, teks], i) => (
            <li key={i} className="flex max-w-baca items-start gap-3">
              <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md ${ikon === 'penting' ? 'bg-amber-100 text-amber-800' : 'bg-korpri-100 text-korpri-700'}`} aria-hidden="true"><Ikon n={ikon} className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1 leading-relaxed">{teks}</span>
            </li>
          ))}
        </ul>
      </section>

      {pantau && <CatatanPantau />}
      <div className={`${pantau ? 'mt-3' : 'mt-8'} flex flex-col gap-2 sm:flex-row sm:items-center`}>
        <button type="button" onClick={() => dlgMulai.buka()} disabled={Boolean(pantau)} aria-haspopup="dialog" className={`${TOMBOL.bentuk} ${TOMBOL.utama} min-h-[52px] px-6 text-base disabled:pointer-events-none disabled:opacity-50`}>
          Mulai latihan · {durasi} menit <Ikon n="panahKanan" className="h-5 w-5 shrink-0" />
        </button>
        <Link to={url.latihan(subtes.id)} className={`${TAUTAN_DAFTAR} justify-center px-3`}>
          Kembali ke daftar latihan
        </Link>
      </div>

      <KonfirmasiMulai
        dlg={dlgMulai}
        idJudul="mulai-judul"
        judul={`Mulai ${nama}?`}
        teks="Waktu langsung berjalan dan tidak bisa dijeda. Jangan memuat ulang atau menutup halaman sampai selesai, karena jawaban tidak disimpan."
        n={n}
        menit={durasi}
        terbuang={terbuang}
        sibuk={sibuk === 'mulai'}
        onMulai={() => mintaMulai(durasi)}
      />
    </BingkaiLatihan>
  );
}
