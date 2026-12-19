// Latihan soal: satu soal per layar, deret nomor gaya CAT, kunci tersembunyi sampai dibuka.
// Setelah kunci semua soal terlihat, muncul rekap sesi (tidak disimpan) + tautan ke materi berikutnya.
// Soal pilihan ganda biasa memakai `jawaban`; soal TKP memakai `skor` ({A:5, B:3, ...}).
// Mode pantau (lib/pantau.js): soal hanya bisa dilihat; opsi, cek jawaban, dan buka kunci dimatikan.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Bloks } from './Blok.jsx';
import { IsiSoal, LabelPoin } from './Ujian.jsx';
import { html } from '../lib/teks.js';
import { kurangiGerak } from '../lib/penyimpanan.js';
import { usePantau } from '../lib/pantau.js';
import { teksSumber, aspekSoal } from '../../shared/latihan.js';

// Tombol di bawah opsi. Sebelum memilih tampil sekunder agar tidak mengundang mengintip; setelah
// memilih menjadi tombol utama "Cek jawaban"; setelah dibuka "Sembunyikan". Kunci yang pernah
// terlihat tidak bisa "dijawab ulang": pilihan tetap terkunci walau pembahasan disembunyikan.
const TOMBOL_BUKA = {
  dasar: 'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition focus:outline-hidden focus-visible:ring-4',
  intip: 'border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200',
  cek: 'bg-emas-500 text-korpri-950 shadow-xs hover:bg-emas-400 focus-visible:ring-emas-200',
  tutup: 'bg-slate-100 text-slate-800 hover:bg-slate-200 focus-visible:ring-slate-300',
};
const TEKS_BUKA = { tutup: 'Sembunyikan pembahasan', lagi: 'Lihat pembahasan lagi', cek: 'Cek jawaban', intip: 'Lihat kunci tanpa menjawab' };
const LABEL_STATUS = { dijawab: 'sudah dijawab', benar: 'benar', salah: 'kurang tepat', intip: 'kunci dilihat', dicek: 'sudah dicek' };
const TOMBOL_GESER = 'inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3 py-2 text-sm font-bold transition focus:outline-hidden focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-40 sm:px-4';
const KOSONG = { pilihan: '', terbuka: false, dilihat: false };

const maksSkor = (skor) => Math.max(...Object.values(skor).map(Number));

/** Penanda asal soal (teksSumber); soal asli berwarna emas agar mudah dibedakan dari model soal. */
function LabelSumber({ s }) {
  const teks = teksSumber(s);
  if (!teks) return null;
  const warna = s.jenis === 'asli' ? 'bg-emas-100 text-emas-800 ring-emas-200' : 'bg-slate-100 text-slate-700 ring-slate-200';
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-display text-xs font-bold ring-1 ring-inset ${warna}`}>{teks}</span>;
}

/** Keadaan satu soal, dipakai untuk warna tombol nomor di navigasi. */
function statusSoal(q, j) {
  if (!j.dilihat) return j.pilihan ? 'dijawab' : 'kosong';
  if (!j.pilihan) return 'intip';
  if (q.skor) return Number(q.skor[j.pilihan]) === maksSkor(q.skor) ? 'benar' : 'dicek';
  return j.pilihan === q.jawaban ? 'benar' : 'salah';
}

function KartuSoal({ q, nomor, j, tersembunyi, judul, terkunci, aspek, onPilih, onBuka }) {
  const id = q.id || nomor;
  const pid = `pb-${id}`;
  const skor = q.skor || null;
  const terbaik = skor ? maksSkor(skor) : null;
  const keadaan = j.terbuka ? 'tutup' : j.dilihat ? 'lagi' : j.pilihan ? 'cek' : 'intip';
  const hasilRef = useRef(null);
  const baruDibuka = useRef(false);

  // Hasil cek tepat di bawah opsi: pastikan terlihat tanpa harus menggulir sendiri
  useLayoutEffect(() => {
    if (!baruDibuka.current) return;
    baruDibuka.current = false;
    const hasil = hasilRef.current;
    if (hasil && hasil.getBoundingClientRect().bottom > innerHeight - 16) {
      hasil.scrollIntoView({ block: 'center', behavior: kurangiGerak.matches ? 'auto' : 'smooth' });
    }
  });

  let hasil = null;
  if (j.dilihat) {
    if (skor) {
      hasil = j.pilihan
        ? <span className="rounded-full bg-white px-3 py-1 text-sm font-bold text-korpri-800 ring-1 ring-korpri-200">Skor pilihanmu: {skor[j.pilihan] ?? 0} dari {terbaik}</span>
        : <span className="text-sm font-semibold text-slate-700">Skor tertinggi: {terbaik}</span>;
    } else if (j.pilihan === q.jawaban) {
      hasil = <p className="flex items-center gap-2 text-base font-bold text-green-800"><Ikon n="cek" className="h-5 w-5 shrink-0" /> Benar, kuncinya {q.jawaban}.</p>;
    } else if (j.pilihan) {
      hasil = <p className="flex items-center gap-2 text-base font-bold text-red-700"><Ikon n="silang" className="h-5 w-5 shrink-0" /> Kurang tepat. Kamu memilih {j.pilihan}, kuncinya {q.jawaban}.</p>;
    } else {
      hasil = <p className="text-base font-bold text-slate-800">Kunci: {q.jawaban}</p>;
    }
  }

  return (
    <article className="soal teks-penuh scroll-mt-28 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6" id={`soal-${id}`} hidden={tersembunyi}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 className="soal-judul inline-flex items-center rounded-full bg-korpri-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white focus:outline-hidden" tabIndex={-1}>Soal {nomor}</h3>
        <LabelPoin teks={aspek} />
        <LabelSumber s={q.sumber} />
      </div>
      <IsiSoal q={q} judul={judul} />
      <div className="mt-5 space-y-2.5" role="radiogroup" aria-label={`Pilihan jawaban soal ${nomor}`}>
        {Object.keys(q.opsi || {}).map((k) => {
          let tanda = '';
          if (j.dilihat) {
            if (skor) tanda = Number(skor[k]) === terbaik ? 'benar' : '';
            else if (k === q.jawaban) tanda = 'benar';
            else if (k === j.pilihan) tanda = 'salah';
          }
          const isiTanda = j.dilihat && skor ? (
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
              aria-checked={k === j.pilihan}
              aria-disabled={j.dilihat || undefined}
              disabled={terkunci}
              data-hasil={tanda || undefined}
              onClick={() => onPilih(k)}
              className="opsi disabled:pointer-events-none disabled:opacity-60 flex min-h-[48px] w-full items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-left hover:border-korpri-300 hover:bg-korpri-50/40 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-1"
            >
              <span className="opsi-key grid h-8 w-8 shrink-0 place-items-center rounded-md border border-slate-300 bg-white text-sm font-bold text-slate-700">{k}</span>
              <span className="min-w-0 flex-1 pt-1 font-sans leading-relaxed text-slate-800" dangerouslySetInnerHTML={html(q.opsi[k])} />
              {isiTanda && <span className="opsi-tanda shrink-0 pt-1">{isiTanda}</span>}
            </button>
          );
        })}
      </div>
      <div ref={hasilRef} className="soal-hasil mt-4 empty:hidden" aria-live="polite">{hasil}</div>
      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <button
          type="button"
          aria-expanded={j.terbuka}
          aria-controls={pid}
          disabled={terkunci}
          onClick={() => {
            baruDibuka.current = !j.terbuka;
            onBuka();
          }}
          className={`soal-buka ${TOMBOL_BUKA.dasar} ${TOMBOL_BUKA[keadaan === 'lagi' ? 'intip' : keadaan]} disabled:pointer-events-none disabled:opacity-50`}
        >
          <Ikon n={keadaan === 'tutup' ? 'mataTutup' : keadaan === 'cek' ? 'cek' : 'mata'} className="h-5 w-5" />
          <span>{TEKS_BUKA[keadaan]}</span>
        </button>
        {!terkunci && !j.dilihat && !j.pilihan && <span className="text-center text-sm text-slate-600 sm:text-left">Pilih jawabanmu dulu, lalu cek.</span>}
      </div>
      <div id={pid} className="pembahasan mt-5 border-t border-slate-200 pt-4" hidden={!j.terbuka}>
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
 * @param {object} [p.subtes] subtes dari kisi-kisi, untuk label aspek soal TKP (aspekSoal)
 */
export function Latihan({ daftar, lanjut, judul, subtes }) {
  const pantau = usePantau();
  const n = daftar.length;
  const [jawab, setJawab] = useState(() => daftar.map(() => KOSONG));
  const [aktif, setAktif] = useState(0);
  const [semuaTerbuka, setSemuaTerbuka] = useState(false);
  const [umum, setUmum] = useState('');
  const paket = useRef(null);
  const gulirNanti = useRef(false);

  const status = daftar.map((q, i) => statusSoal(q, jawab[i]));
  const selesai = status.every((x) => ['benar', 'salah', 'intip', 'dicek'].includes(x));
  const hitung = (x) => status.filter((y) => y === x).length;
  const benar = hitung('benar');
  const belum = n - benar;

  // Rekap baru muncul: umumkan lewat live region yang selalu ada (rekapnya sendiri baru tampil)
  const selesaiLalu = useRef(false);
  useEffect(() => {
    if (selesai && !selesaiLalu.current) setUmum(`Rekap latihan: ${benar} dari ${n} soal benar.`);
    selesaiLalu.current = selesai;
  }, [selesai, benar, n]);

  // Bila awal paket sudah tergulir lewat (mis. setelah membaca pembahasan panjang), naikkan lagi
  useLayoutEffect(() => {
    if (!gulirNanti.current) return;
    gulirNanti.current = false;
    if (paket.current && paket.current.getBoundingClientRect().top < 72) paket.current.scrollIntoView({ block: 'start' });
  });

  const tampilkan = (ke, gulir = false) => {
    setAktif(Math.max(0, Math.min(n - 1, ke)));
    gulirNanti.current = gulir;
  };
  const ubah = (i, f) => setJawab((lama) => lama.map((j, x) => (x === i ? f(j) : j)));

  function ulangiBelumBenar() {
    // Kosongkan soal yang belum benar dan tampilkan yang pertama, untuk dikerjakan lagi
    const pertama = status.findIndex((x) => x !== 'benar');
    setJawab((lama) => lama.map((j, i) => (status[i] === 'benar' ? j : KOSONG)));
    if (pertama >= 0) tampilkan(pertama, true);
    setSemuaTerbuka(false);
  }

  function bukaSemua() {
    const buka = !semuaTerbuka;
    setJawab((lama) => lama.map((j) => ({ ...j, terbuka: buka, dilihat: buka || j.dilihat })));
    setSemuaTerbuka(buka);
  }

  const rinci = [
    hitung('salah') && `${hitung('salah')} kurang tepat`,
    hitung('intip') && `${hitung('intip')} kunci dilihat tanpa menjawab`,
    hitung('dicek') && `${hitung('dicek')} sudah dicek`,
  ].filter(Boolean);

  return (
    <section id="latihan" className="mt-14 focus:outline-hidden" tabIndex={-1} aria-labelledby="judul-latihan">
      <h2 id="judul-latihan" className="mb-2 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 sm:text-2xl">
        <span className="h-6 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
        Latihan Soal
        <span className="rounded-full bg-korpri-100 px-2.5 py-0.5 text-sm font-bold text-korpri-800">{n}</span>
      </h2>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6">
        {pantau ? (
          <p className="my-2.5 flex max-w-baca items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-200">
            <Ikon n="mata" className="mt-0.5 h-4 w-4 shrink-0" />
            <span><strong className="font-bold">Mode pantau:</strong> soal hanya bisa dilihat, tidak bisa dikerjakan atau dibuka kuncinya.</span>
          </p>
        ) : (
          <>
            <p className="max-w-baca py-2.5 text-slate-700">
              {semuaTerbuka ? (
                'Semua kunci dan pembahasan sedang ditampilkan. Jawaban yang sudah kamu pilih ikut dicek.'
              ) : (
                <>Pilih jawabanmu, lalu tekan <strong className="font-semibold text-slate-800">Cek jawaban</strong>. Kunci dan pembahasan tersembunyi sampai kamu membukanya.</>
              )}
            </p>
            <button type="button" onClick={bukaSemua} className="no-print -ml-1 inline-flex min-h-[44px] items-center gap-1.5 rounded-md px-1 text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-korpri-800 hover:decoration-korpri-400 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              <Ikon n={semuaTerbuka ? 'mataTutup' : 'mata'} className="h-4 w-4 shrink-0" />
              <span>{semuaTerbuka ? 'Sembunyikan semua pembahasan' : 'Buka semua kunci'}</span>
            </button>
          </>
        )}
      </div>

      <div ref={paket} className="paket-soal scroll-mt-20">
        <nav className="no-print" aria-label="Nomor soal">
          <ol role="list" className="flex flex-wrap gap-1.5">
            {daftar.map((q, i) => (
              <li key={i}>
                <button
                  type="button"
                  className="nomor-soal"
                  data-status={status[i]}
                  aria-controls={`soal-${q.id || i + 1}`}
                  aria-label={`Soal ${i + 1}${LABEL_STATUS[status[i]] ? `, ${LABEL_STATUS[status[i]]}` : ''}`}
                  aria-current={i === aktif ? 'step' : undefined}
                  onClick={() => tampilkan(i)}
                >
                  {i + 1}
                </button>
              </li>
            ))}
          </ol>
          <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-hidden="true">
            {[['dijawab', 'Dijawab'], ['benar', 'Benar'], ['salah', 'Kurang tepat'], ['intip', 'Kunci dilihat']].map(([st, teks]) => (
              <span key={st} className="inline-flex items-center gap-1.5"><span className="nomor-contoh" data-status={st} />{teks}</span>
            ))}
          </p>
        </nav>
        <div className="paket-kartu mt-4">
          {daftar.map((q, i) => (
            <KartuSoal
              key={i}
              q={q}
              nomor={i + 1}
              j={jawab[i]}
              tersembunyi={i !== aktif}
              judul={judul}
              terkunci={Boolean(pantau)}
              aspek={aspekSoal(q, subtes)}
              onPilih={(k) => !pantau && !jawab[i].dilihat && ubah(i, (j) => ({ ...j, pilihan: j.pilihan === k ? '' : k }))}
              onBuka={() => !pantau && ubah(i, (j) => ({ ...j, terbuka: !j.terbuka, dilihat: j.dilihat || !j.terbuka }))}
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
        {selesai && (
          <section className="no-print mt-6 rounded-xl border border-korpri-200 bg-korpri-50 p-4 sm:p-5" aria-label="Rekap latihan">
            <p className="font-display text-lg font-extrabold tabular-nums text-korpri-900">{benar} dari {n} soal benar</p>
            <p className="mt-0.5 text-sm text-slate-700">{rinci.length ? `${rinci.join(', ')}. Hasil ini hanya untuk sesi ini.` : 'Semua benar. Hasil ini hanya untuk sesi ini.'}</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {belum > 0 && (
                <button type="button" onClick={ulangiBelumBenar} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-korpri-300 bg-white px-4 py-2 text-sm font-bold text-korpri-800 transition hover:bg-korpri-100 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200">
                  <Ikon n="ulang" className="h-4 w-4 shrink-0" />
                  <span>Ulangi yang belum benar ({belum})</span>
                </button>
              )}
              {lanjut && (
                <Link to={lanjut.href} className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
                  Materi berikutnya: {lanjut.label} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
                </Link>
              )}
            </div>
          </section>
        )}
        <p className="sr-only" aria-live="polite">{umum}</p>
      </div>
    </section>
  );
}
