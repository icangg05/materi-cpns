// Latihan soal subbab dalam bentuk kuis (diminta pengguna 2026-12-19):
// 1. Awal: soal belum terlihat, hanya tombol "Mulai kuis" (tanpa keterangan, diminta pengguna).
// 2. Kuis: stopwatch berjalan di bilah yang menempel saat digulir. Satu soal per layar dengan deret nomor
//    gaya CAT; kunci dan pembahasan tersembunyi. Soal bisa ditandai untuk dicek lagi (nomornya kuning
//    berbendera, seperti Ragu-ragu di Mini Tryout). "Selesai" saat masih ada soal kosong meminta konfirmasi
//    dulu (modal seperti Mini Tryout, diminta pengguna 2026-12-21); soal kosong dinilai 0 dan ditandai
//    "Tidak dijawab" di hasil.
//    Muat ulang, tutup tab, dan pindah halaman diberi peringatan karena jawabannya akan hilang.
// 3. Hasil: skor, jumlah benar, lama pengerjaan, dan rata-rata waktu per soal (dengan target SKD dari
//    kisi-kisi), lalu kunci dan pembahasan tiap soal. Hasilnya hanya untuk sesi ini (tidak disimpan).
// Soal pilihan ganda biasa memakai `jawaban`; soal TKP memakai `skor` ({A:5, B:3, ...}).
// Mode pantau (lib/pantau.js): soal langsung tampil tetapi hanya bisa dilihat; opsi dan kunci dimatikan.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useBlocker } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';
import { Bloks } from './Blok.jsx';
import { IsiSoal, LabelPoin, TOMBOL } from './Ujian.jsx';
import { html } from '../lib/teks.js';
import { kurangiGerak } from '../lib/penyimpanan.js';
import { usePantau } from '../lib/pantau.js';
import { teksSumber, aspekSoal, rekapHasil, hasilSoal, formatWaktu, waktuTerbaca } from '../../shared/latihan.js';
import { totalSoal } from '../../shared/materi.js';

const TOMBOL_GESER = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition focus:outline-hidden focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-40 sm:px-4';
const PESAN_KELUAR = 'Kuis masih berjalan. Kalau keluar sekarang, jawaban dan waktumu hilang dan kuis harus diulang dari awal. Tetap keluar?';

const maksSkor = (skor) => Math.max(...Object.values(skor).map(Number));
const WARNA_TANDA = 'border border-amber-400 bg-amber-100 text-amber-900 hover:bg-amber-200 focus-visible:ring-amber-200';
const gulirHalus = () => (kurangiGerak.matches ? 'auto' : 'smooth');

/** Penanda asal soal (teksSumber); soal asli berwarna emas agar mudah dibedakan dari model soal. */
function LabelSumber({ s }) {
  const teks = teksSumber(s);
  if (!teks) return null;
  const warna = s.jenis === 'asli' ? 'bg-emas-100 text-emas-800 ring-emas-200' : 'bg-slate-100 text-slate-700 ring-slate-200';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-display text-xs font-bold ring-1 ring-inset ${warna}`}>{teks}</span>;
}

/**
 * Keadaan satu soal untuk warna tombol nomor: selama kuis 'ragu' (ditandai), 'dijawab', atau 'kosong';
 * setelah selesai 'benar' atau 'salah' (soal TKP yang bukan skor tertinggi: 'dicek', abu-abu, karena
 * tidak salah).
 */
function statusSoal(q, pilih, fase, ditandai) {
  if (fase === 'hasil') {
    const h = hasilSoal(q, pilih);
    return h === 'salah' && q.skor ? 'dicek' : h === 'kosong' ? 'lewat' : h;
  }
  if (fase === 'kuis' && ditandai) return 'ragu';
  return pilih ? 'dijawab' : 'kosong';
}

/** Keterangan status untuk pembaca layar, mis. "Soal 3, sudah dijawab". */
function labelStatus(status, fase, tkp, pilih) {
  if (fase === 'kuis') return `${status === 'ragu' ? 'ditandai, ' : ''}${pilih ? 'sudah dijawab' : 'belum dijawab'}`;
  if (fase !== 'hasil') return '';
  return { benar: tkp ? 'skor tertinggi' : 'benar', salah: 'kurang tepat', dicek: 'di bawah skor tertinggi', lewat: 'tidak dijawab' }[status] || '';
}

/** "3", "3 dan 7", "1, 3, dan 7". */
const daftarNomor = (xs) => (xs.length < 3 ? xs.join(' dan ') : `${xs.slice(0, -1).join(', ')}, dan ${xs.at(-1)}`);

/** Stopwatch kuis. Dihitung dari jam, bukan dari jumlah detak: tab yang sempat di latar belakang tetap tepat. */
function Stopwatch({ mulai }) {
  const hitung = useCallback(() => Math.max(0, Math.floor((Date.now() - mulai) / 1000)), [mulai]);
  const [detik, setDetik] = useState(hitung);
  useEffect(() => {
    const perbarui = () => setDetik(hitung());
    perbarui();
    const t = setInterval(perbarui, 250);
    document.addEventListener('visibilitychange', perbarui);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', perbarui);
    };
  }, [hitung]);
  return (
    <p role="timer" aria-label={`Waktu berjalan ${waktuTerbaca(detik)}`} className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-korpri-50 px-3 font-display text-lg font-extrabold tabular-nums text-korpri-900 ring-1 ring-inset ring-korpri-200">
      <Ikon n="pewaktu" className="h-4 w-4 shrink-0" />
      <span aria-hidden="true">{formatWaktu(detik)}</span>
    </p>
  );
}

function KartuSoal({ q, nomor, pilih, ditandai, fase, tersembunyi, judul, aspek, onPilih, onTandai }) {
  const id = q.id || nomor;
  const skor = q.skor || null;
  const terbaik = skor ? maksSkor(skor) : null;
  const tinjau = fase === 'hasil';

  let hasil = null;
  if (tinjau) {
    if (!pilih) {
      hasil = (
        <p className="flex items-center gap-2 text-base font-bold text-slate-700">
          <Ikon n="info" className="h-5 w-5 shrink-0" /> {skor ? `Tidak dijawab: skor 0 dari ${terbaik}.` : `Tidak dijawab. Kuncinya ${q.jawaban}.`}
        </p>
      );
    } else if (skor) {
      hasil = <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-korpri-800 ring-1 ring-korpri-200">Skor pilihanmu: {skor[pilih] ?? 0} dari {terbaik}</span>;
    } else if (pilih === q.jawaban) {
      hasil = <p className="flex items-center gap-2 text-base font-bold text-green-800"><Ikon n="cek" className="h-5 w-5 shrink-0" /> Benar, kuncinya {q.jawaban}.</p>;
    } else {
      hasil = <p className="flex items-center gap-2 text-base font-bold text-red-700"><Ikon n="silang" className="h-5 w-5 shrink-0" /> Kurang tepat. Kamu memilih {pilih}, kuncinya {q.jawaban}.</p>;
    }
  }

  return (
    <article className="soal teks-penuh scroll-mt-28 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6" id={`soal-${id}`} hidden={tersembunyi}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="soal-judul inline-flex items-center rounded-full bg-korpri-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white focus:outline-hidden" tabIndex={-1}>Soal {nomor}</h3>
        <LabelPoin teks={aspek} />
        <LabelSumber s={q.sumber} />
        {ditandai && fase !== 'pantau' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 font-display text-xs font-bold text-amber-900 ring-1 ring-inset ring-amber-300">
            <Ikon n="bendera" className="h-3.5 w-3.5 shrink-0" /> Ditandai
          </span>
        )}
      </div>
      <IsiSoal q={q} judul={judul} />
      <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={`Pilihan jawaban soal ${nomor}`}>
        {Object.keys(q.opsi || {}).map((k) => {
          let tanda = '';
          if (tinjau) {
            if (skor) tanda = Number(skor[k]) === terbaik ? 'benar' : '';
            else if (k === q.jawaban) tanda = 'benar';
            else if (k === pilih) tanda = 'salah';
          }
          const isiTanda = tinjau && skor ? (
            <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 ring-1 ring-slate-300">Skor {skor[k] ?? 0}</span>
          ) : tanda === 'benar' ? (
            <><span className="text-green-700"><Ikon n="cek" className="h-5 w-5" /></span><span className="sr-only">Jawaban benar</span></>
          ) : tanda === 'salah' ? (
            <><span className="text-red-700"><Ikon n="silang" className="h-5 w-5" /></span><span className="sr-only">Pilihanmu, kurang tepat</span></>
          ) : null;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={k === pilih}
              aria-disabled={tinjau || undefined}
              disabled={fase === 'pantau'}
              data-hasil={tanda || undefined}
              onClick={() => fase === 'kuis' && onPilih(k)}
              className="opsi disabled:pointer-events-none disabled:opacity-60 flex min-h-[48px] w-full items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-left hover:border-korpri-300 hover:bg-korpri-50/40 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-1"
            >
              <span className="opsi-key grid h-8 w-8 shrink-0 place-items-center rounded-md border border-slate-300 bg-white text-sm font-bold text-slate-700">{k}</span>
              <span className="min-w-0 flex-1 pt-1 font-sans leading-relaxed text-slate-800" dangerouslySetInnerHTML={html(q.opsi[k])} />
              {isiTanda && <span className="opsi-tanda shrink-0 pt-1">{isiTanda}</span>}
            </button>
          );
        })}
      </div>
      {fase === 'kuis' && (
        <button type="button" aria-pressed={ditandai} onClick={onTandai} className={`no-print mt-4 ${TOMBOL.dasar} ${ditandai ? WARNA_TANDA : TOMBOL.garis}`}>
          <Ikon n="bendera" className="h-4 w-4 shrink-0" /> Tandai soal
        </button>
      )}
      {hasil && <div className="soal-hasil mt-4">{hasil}</div>}
      {/* Selalu dirender (tersembunyi sampai kuis selesai), supaya ikut tercetak */}
      <div className="pembahasan mt-5 border-t border-slate-200 pt-4" hidden={!tinjau}>
        <p className="font-display text-sm font-bold text-korpri-800">Pembahasan</p>
        <div className="mt-1 [&>*:last-child]:mb-0"><Bloks blocks={q.pembahasan || []} judul={judul} /></div>
      </div>
    </article>
  );
}

/**
 * Bagian Latihan Soal di subbab.
 * @param {object} p
 * @param {Array} p.daftar    soal subbab
 * @param {{href: string, label: string} | null} p.lanjut  materi berikutnya (subbab berisi sesudahnya)
 * @param {Map} p.judul       id heading di soal (siapkanJudul)
 * @param {object} [p.subtes] subtes dari kisi-kisi: label aspek soal TKP (aspekSoal) dan target waktu per soal
 */
export function Latihan({ daftar, lanjut, judul, subtes }) {
  const pantau = usePantau();
  const n = daftar.length;
  const [fase, setFase] = useState('awal'); // 'awal' | 'kuis' | 'hasil'
  const [jawab, setJawab] = useState(() => daftar.map(() => ''));
  const [tanda, setTanda] = useState(() => daftar.map(() => false));
  const [aktif, setAktif] = useState(0);
  const [waktu, setWaktu] = useState({ mulai: 0, selesai: 0 });
  const dlgSelesai = useDialog('selesai-kuis'); // konfirmasi "Selesai" saat masih ada soal kosong
  const selesaiNanti = useRef(0); // waktu "Selesai" disetujui di modal; dinilai setelah modalnya tertutup
  const [umum, setUmum] = useState('');
  const paket = useRef(null);
  const rekap = useRef(null);
  const gulirNanti = useRef(false);
  const fokusNanti = useRef(''); // 'soal' | 'rekap'

  const f = pantau ? 'pantau' : fase;
  const tkp = daftar.every((q) => q.skor);
  const status = daftar.map((q, i) => statusSoal(q, jawab[i], f, tanda[i]));
  const kosong = jawab.flatMap((p, i) => (p ? [] : [i + 1]));
  const ditandai = tanda.flatMap((t, i) => (t ? [i + 1] : []));
  const dijawab = n - kosong.length;
  const r = f === 'hasil' ? rekapHasil(daftar, jawab) : null;

  // ---- Peringatan sebelum meninggalkan kuis ----
  // Muat ulang, tutup tab, atau pindah situs: dialog bawaan browser (teksnya tidak bisa diatur).
  const berjalan = f === 'kuis';
  useEffect(() => {
    if (!berjalan) return;
    const tahan = (e) => {
      e.preventDefault();
      e.returnValue = ''; // browser lama membutuhkan ini agar dialognya muncul
    };
    addEventListener('beforeunload', tahan);
    return () => removeEventListener('beforeunload', tahan);
  }, [berjalan]);
  // Pindah halaman di dalam aplikasi (tautan, tombol Kembali): konfirmasi. Lompat ke judul di halaman
  // yang sama (#…) dan membuka video/PDF tidak mengubah alamat, jadi tidak ikut ditahan.
  const blocker = useBlocker(useCallback(({ currentLocation, nextLocation }) => berjalan && currentLocation.pathname !== nextLocation.pathname, [berjalan]));
  useEffect(() => {
    if (blocker.state !== 'blocked') return;
    if (window.confirm(PESAN_KELUAR)) blocker.proceed();
    else blocker.reset();
  }, [blocker]);

  useLayoutEffect(() => {
    const ke = fokusNanti.current;
    fokusNanti.current = '';
    if (ke === 'rekap' && rekap.current) {
      rekap.current.focus({ preventScroll: true });
      rekap.current.scrollIntoView({ block: 'start', behavior: gulirHalus() });
    } else if (ke === 'soal' && paket.current) {
      paket.current.querySelector('.soal:not([hidden]) .soal-judul')?.focus({ preventScroll: true });
      paket.current.scrollIntoView({ block: 'start', behavior: gulirHalus() });
    } else if (gulirNanti.current && paket.current && paket.current.getBoundingClientRect().top < 72) {
      // Awal paket sudah tergulir lewat (mis. setelah membaca soal panjang): naikkan lagi
      paket.current.scrollIntoView({ block: 'start' });
    }
    gulirNanti.current = false;
  });

  const tampilkan = (ke, gulir = false) => {
    setAktif(Math.max(0, Math.min(n - 1, ke)));
    gulirNanti.current = gulir;
  };

  function mulai() {
    setJawab(daftar.map(() => ''));
    setTanda(daftar.map(() => false));
    setAktif(0);
    setWaktu({ mulai: Date.now(), selesai: 0 });
    setFase('kuis');
    setUmum(`Kuis dimulai: ${n} soal. Stopwatch berjalan.`);
    fokusNanti.current = 'soal';
  }

  function selesaikan() {
    if (kosong.length) dlgSelesai.buka();
    else akhiri();
  }

  /** Nilai jawaban dan tampilkan hasil. `saat` = waktu kuis diakhiri (ms), bawaan sekarang. */
  function akhiri(saat = Date.now()) {
    const h = rekapHasil(daftar, jawab);
    setWaktu((w) => ({ ...w, selesai: saat }));
    setFase('hasil');
    setAktif(0);
    setUmum(`Kuis selesai. Skor ${h.skor} dari ${h.maks}.`);
    fokusNanti.current = 'rekap';
  }

  const pilih = (i, k) => {
    setJawab((lama) => lama.map((p, x) => (x === i ? (p === k ? '' : k) : p)));
  };
  const tandai = (i) => setTanda((lama) => lama.map((t, x) => (x === i ? !t : t)));

  // Hasil: lama pengerjaan, rata-rata per soal, dan target SKD (waktu ideal subtes ÷ jumlah soalnya)
  const durasi = (waktu.selesai - waktu.mulai) / 1000;
  const rata = n ? durasi / n : 0;
  const target = subtes?.waktu?.ideal && totalSoal(subtes) ? (subtes.waktu.ideal * 60) / totalSoal(subtes) : 0;
  const keterangan = f === 'hasil'
    ? [...(tkp ? [['benar', 'Skor tertinggi'], ['dicek', 'Di bawah skor tertinggi']] : [['benar', 'Benar'], ['salah', 'Kurang tepat']]), ...(r.kosong ? [['lewat', 'Tidak dijawab']] : [])]
    : f === 'kuis' ? [['dijawab', 'Dijawab'], ['ragu', 'Ditandai'], ['kosong', 'Belum dijawab']] : [];

  return (
    <section id="latihan" className="mt-14 focus:outline-hidden" tabIndex={-1} aria-labelledby="judul-latihan">
      <h2 id="judul-latihan" className="mb-4 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 sm:text-2xl">
        <span className="h-6 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
        Latihan Soal
        <span className="rounded-full bg-korpri-100 px-2.5 py-0.5 text-sm font-bold text-korpri-800">{n}</span>
      </h2>

      {f === 'pantau' && (
        <p className="mb-4 flex max-w-baca items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-200">
          <Ikon n="mata" className="mt-0.5 h-4 w-4 shrink-0" />
          <span><strong className="font-bold">Mode pantau:</strong> soal hanya bisa dilihat, tidak bisa dikerjakan atau dibuka kuncinya.</span>
        </p>
      )}
      {f === 'awal' && (
        <button type="button" onClick={mulai} className={`no-print ${TOMBOL.besar} ${TOMBOL.emas} w-full sm:w-auto`}>
          <Ikon n="putar" className="h-5 w-5 shrink-0" /> Mulai kuis
        </button>
      )}

      {r && (
        <section ref={rekap} tabIndex={-1} aria-labelledby="judul-hasil-kuis" className="no-print mb-6 scroll-mt-24 rounded-xl border border-korpri-200 bg-korpri-50 p-4 focus:outline-hidden sm:p-5">
          <h3 id="judul-hasil-kuis" className="font-display text-sm font-bold uppercase tracking-wide text-korpri-700">Hasil kuis</h3>
          <p className="mt-1 font-display tabular-nums text-korpri-900">
            <span className="text-3xl font-extrabold">{r.skor}</span> <span className="text-base font-bold text-slate-600">dari {r.maks} poin</span>
          </p>
          <p className="text-sm text-slate-700">{tkp ? `${r.benar} dari ${n} soal memilih opsi berskor tertinggi.` : `${r.benar} dari ${n} soal benar.`}{r.kosong > 0 && ` ${r.kosong} soal tidak dijawab.`}</p>
          <dl className="mt-4 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
            <div className="rounded-lg bg-white p-3 ring-1 ring-inset ring-korpri-100">
              <dt className="text-xs font-semibold text-slate-600">Lama pengerjaan</dt>
              <dd className="font-display text-lg font-extrabold tabular-nums text-korpri-900">{waktuTerbaca(durasi)}</dd>
            </div>
            <div className="rounded-lg bg-white p-3 ring-1 ring-inset ring-korpri-100">
              <dt className="text-xs font-semibold text-slate-600">Rata-rata per soal</dt>
              <dd className="font-display text-lg font-extrabold tabular-nums text-korpri-900">{waktuTerbaca(rata)}</dd>
              {target > 0 && <dd className="text-xs text-slate-600">Target SKD {subtes.kode}: ±{waktuTerbaca(target)}</dd>}
            </div>
          </dl>
          <p className="mt-3 text-sm text-slate-700">Kunci dan pembahasan tiap soal ada di bawah. Hasil ini hanya untuk sesi ini.</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <button type="button" onClick={mulai} className={`${TOMBOL.dasar} ${TOMBOL.garis}`}>
              <Ikon n="ulang" className="h-4 w-4 shrink-0" /> Kerjakan ulang
            </button>
            {lanjut && (
              <Link to={lanjut.href} className={`${TOMBOL.dasar} ${TOMBOL.utama}`}>
                Materi berikutnya: {lanjut.label} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>
        </section>
      )}

      {/* Sebelum kuis dimulai soal tidak terlihat, tetapi tetap dirender supaya ikut tercetak */}
      <div ref={paket} className="paket-soal scroll-mt-20" hidden={f === 'awal'}>
        {f === 'kuis' && (
          // Menempel di bawah header (pil 3.5rem + jarak atas 0.5rem, md 0.75rem) selama soal digulir
          <div className="no-print sticky top-[4.5rem] z-20 mb-4 md:top-[4.75rem]">
            {/* Bilah sempit (HP 320px atau teks diperbesar): kata "dijawab" dan ikon centang disembunyikan.
                Batasnya lebar bilah dalam em (container query), supaya ikut ukuran teks pilihan pengguna. */}
            <div className="@container">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-white p-1.5 shadow-md sm:gap-3">
                <Stopwatch mulai={waktu.mulai} />
                <p className="min-w-0 flex-1 text-sm leading-tight text-slate-600">
                  <span className="font-bold tabular-nums text-slate-900">{dijawab}</span><span className="tabular-nums">/{n}</span><span className="@max-[20em]:sr-only"> dijawab</span>
                </p>
                <button type="button" onClick={selesaikan} className={`${TOMBOL.dasar} ${kosong.length ? TOMBOL.lembut : TOMBOL.emas} shrink-0`}>
                  <Ikon n="cek" className="h-4 w-4 shrink-0 @max-[20em]:hidden" /> Selesai
                </button>
              </div>
            </div>
          </div>
        )}

        <nav className="no-print" aria-label="Nomor soal">
          <ol role="list" className="flex flex-wrap gap-1.5">
            {daftar.map((q, i) => {
              const ket = labelStatus(status[i], f, tkp, jawab[i]);
              return (
                <li key={i}>
                  <button
                    type="button"
                    className="nomor-soal"
                    data-status={status[i]}
                    aria-controls={`soal-${q.id || i + 1}`}
                    aria-label={`Soal ${i + 1}${ket ? `, ${ket}` : ''}`}
                    aria-current={i === aktif ? 'step' : undefined}
                    onClick={() => tampilkan(i)}
                  >
                    {i + 1}
                  </button>
                </li>
              );
            })}
          </ol>
          {keterangan.length > 0 && (
            <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-hidden="true">
              {keterangan.map(([st, teks]) => (
                <span key={st} className="inline-flex items-center gap-1.5"><span className="nomor-contoh" data-status={st} />{teks}</span>
              ))}
            </p>
          )}
        </nav>

        <div className="paket-kartu mt-4">
          {daftar.map((q, i) => (
            <KartuSoal
              key={i}
              q={q}
              nomor={i + 1}
              pilih={jawab[i]}
              ditandai={tanda[i]}
              fase={f}
              tersembunyi={i !== aktif}
              judul={judul}
              aspek={aspekSoal(q, subtes)}
              onPilih={(k) => pilih(i, k)}
              onTandai={() => tandai(i)}
            />
          ))}
        </div>
        <div className="no-print mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button type="button" onClick={() => tampilkan(aktif - 1, true)} disabled={aktif === 0} className={`${TOMBOL_GESER} justify-self-start border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200`}>
            <Ikon n="panahKiri" className="h-4 w-4 shrink-0" />
            <span><span className="sr-only">Soal </span>Sebelumnya</span>
          </button>
          <p className="text-center text-sm tabular-nums text-slate-600" aria-live="polite" aria-atomic="true">
            <span className="sr-only">Soal </span><span className="font-bold text-slate-900">{aktif + 1}</span><span aria-hidden="true"> / </span><span className="sr-only"> dari </span>{n}
          </p>
          <button type="button" onClick={() => tampilkan(aktif + 1, true)} disabled={aktif >= n - 1} className={`${TOMBOL_GESER} justify-self-end border border-korpri-300 bg-korpri-50 text-korpri-800 hover:bg-korpri-100 focus-visible:ring-korpri-200`}>
            <span><span className="sr-only">Soal </span>Berikutnya</span>
            <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
          </button>
        </div>
        {f === 'kuis' && !kosong.length && (
          <div className="no-print mt-6 flex flex-col gap-3 rounded-xl border border-emas-200 bg-emas-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <p className="text-slate-800">
              <strong className="font-semibold">Semua soal sudah dijawab.</strong>{' '}
              {ditandai.length ? `Soal ${ditandai.length <= 5 ? daftarNomor(ditandai) : `yang ditandai (${ditandai.length})`} masih ditandai: cek lagi kalau perlu, lalu selesaikan kuis.` : 'Periksa lagi kalau perlu, lalu selesaikan kuis.'}
            </p>
            <button type="button" onClick={selesaikan} className={`${TOMBOL.dasar} ${TOMBOL.emas} shrink-0`}>
              <Ikon n="cek" className="h-4 w-4 shrink-0" /> Selesai &amp; lihat pembahasan
            </button>
          </div>
        )}
      </div>
      <p className="sr-only" aria-live="polite">{umum}</p>

      <Dialog
        terbuka={dlgSelesai.terbuka}
        onTutup={dlgSelesai.tutup}
        onTertutup={() => {
          // Dinilai setelah modal benar-benar tertutup: selama masih terbuka, halaman di belakangnya inert
          // dan fokus tidak bisa dipindah ke hasil
          const saat = selesaiNanti.current;
          selesaiNanti.current = 0;
          if (saat && fase === 'kuis') akhiri(saat);
        }}
        labelledBy="selesai-kuis-judul"
        className="m-auto w-[min(calc(100vw-2rem),26rem)] rounded-2xl bg-white p-0 text-slate-800 shadow-2xl"
      >
        <div className="p-5 sm:p-6">
          <h2 id="selesai-kuis-judul" className="font-display text-xl font-extrabold text-korpri-900">Selesaikan kuis?</h2>
          <p className="mt-1 text-slate-700">Setelah diselesaikan, jawaban tidak bisa diubah lagi. Kunci dan pembahasan langsung tampil.</p>
          <dl className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 text-center">
            {[['Dijawab', dijawab], ['Ditandai', ditandai.length], ['Belum dijawab', kosong.length]].map(([label, nilai]) => (
              <div key={label} className="flex flex-col-reverse px-2 py-3">
                <dt className="mt-1 text-xs leading-tight text-slate-600">{label}</dt>
                <dd className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">{nilai}</dd>
              </div>
            ))}
          </dl>
          {kosong.length > 0 && (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              <Ikon n="info" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{kosong.length <= 5 ? `Soal ${daftarNomor(kosong)} belum dijawab` : `${kosong.length} soal belum dijawab`} dan akan bernilai 0.</span>
            </p>
          )}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={dlgSelesai.tutup} className={`${TOMBOL.dasar} ${TOMBOL.garis}`}>Kembali ke soal</button>
            <button
              type="button"
              onClick={() => {
                selesaiNanti.current = Date.now();
                dlgSelesai.tutup();
              }}
              className={`${TOMBOL.dasar} ${TOMBOL.utama}`}
            >
              Selesai &amp; lihat pembahasan
            </button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
