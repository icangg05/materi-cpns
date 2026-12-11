// Pembahasan satu latihan Mini Tryout (/subtes/:id/latihan/:no/pembahasan): tiap soal dengan jawabanmu,
// kuncinya, dan pembahasan. Jawaban diambil dari riwayat pengerjaan akun ini: ?hasil=<id>
// memilih satu pengerjaan, tanpa itu pengerjaan terbaru (yang soalnya masih sama dengan sekarang).
// Belum pernah mengerjakan → diminta
// mengerjakan dulu; pembahasan tetap bisa dibuka tanpa mengerjakan, tetapi harus dipilih sendiri
// (sama seperti "Lihat kunci tanpa menjawab" di latihan soal subbab).
// Soal bisa disaring (salah, tidak dijawab, benar); peta nomor dan tombol Sebelumnya/Berikutnya
// mengikuti saringan itu.
// Opsi tampil dengan susunan yang sama seperti saat dikerjakan (opsi diacak tiap pengerjaan; diminta
// pengguna 2026-12-10), dan huruf yang disebut pembahasan ("Opsi C", daftar alasan A, B, D, E)
// disesuaikan ke susunan itu (sesuaikanHurufPembahasan). Tanpa pengerjaan, atau pengerjaan lama yang
// belum diacak: urutan asli.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLoaderData, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Bloks } from '../komponen/Blok.jsx';
import { Rangkai } from '../komponen/Label.jsx';
import { TOMBOL, IsiSoal, PilihanJawaban, PetaSoal, riwayatCocok } from '../komponen/Ujian.jsx';
import { BingkaiLatihan, LatihanTidakAda } from './LatihanBerwaktu.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { TEKS_WAKTU } from '../lib/waktu.js';
import { url, namaPoin } from '../../shared/materi.js';
import { rekapHasil, nilaiSoal, nilaiMaks, opsiTerbaik, susunanOpsi, hurufTampil, sesuaikanHurufPembahasan } from '../../shared/latihan.js';

const SARING = [
  { id: 'semua', label: 'Semua' },
  { id: 'salah', label: 'Salah' },
  { id: 'kosong', label: 'Tidak dijawab' },
  { id: 'benar', label: 'Benar' },
];
const STATUS_PETA = { benar: 'benar', salah: 'salah', kosong: 'lewat' };
const TOMBOL_GESER = `${TOMBOL.bentuk} min-h-[44px] px-3 text-sm sm:px-4`;

export default function PembahasanLatihan() {
  const { id } = useParams();
  const { kisi } = useAwal();
  const data = useLoaderData();
  const location = useLocation();
  if (id !== id.toLowerCase()) {
    return <Navigate replace to={location.pathname.replace(id, id.toLowerCase()) + location.search + location.hash} />;
  }
  const subtes = kisi.subtes.find((s) => s.id === id);
  if (!subtes || !data?.latihan?.soal?.length) return <LatihanTidakAda subtes={subtes} />;
  return <Tinjau key={`${subtes.id}/${data.latihan.no}`} subtes={subtes} latihan={data.latihan} />;
}

function Tinjau({ subtes, latihan }) {
  const [params] = useSearchParams();
  const soal = latihan.soal;
  const n = soal.length;
  const nama = `${latihan.judul} ${subtes.kode}`;
  const location = useLocation();
  const navigate = useNavigate();
  // Hanya pengerjaan yang soalnya masih sama: jawabannya bisa dipasangkan dengan soal sekarang
  const [riwayat] = useState(() => riwayatCocok(subtes, latihan).filter((r) => r.utuh));
  const idAlamat = params.get('hasil') || '';
  const hasil = (idAlamat ? riwayat.find((r) => r.id === idAlamat) : riwayat[0]) || null;
  // Dibuka tanpa mengerjakan: hanya kunci dan pembahasan, tanpa jawaban dan saringan
  const intip = !hasil && location.state?.intip === true;
  const rekap = useMemo(() => rekapHasil(soal, hasil?.jawab || []), [soal, hasil]);
  const [saring, setSaring] = useState('semua');
  const [aktif, setAktif] = useState(0);
  const kartu = useRef(null);
  useJudul(`Pembahasan ${nama} · ${SITUS}`);

  // Pindah soal: awal kartu dinaikkan bila sudah tergulir lewat, fokus ke judul soalnya
  const pindah = useRef(false);
  useLayoutEffect(() => {
    if (!pindah.current) return;
    pindah.current = false;
    const el = kartu.current;
    if (el && el.getBoundingClientRect().top < 80) el.scrollIntoView({ block: 'start' });
    el?.querySelector('[data-fokus-soal]')?.focus({ preventScroll: true });
  }, [aktif]);
  // Gerbang → pembahasan (dibuka tanpa mengerjakan): fokus ke judul halaman yang baru tampil
  const intipLalu = useRef(intip);
  useLayoutEffect(() => {
    if (intip && !intipLalu.current) document.querySelector('main h1[tabindex]')?.focus({ preventScroll: true });
    intipLalu.current = intip;
  }, [intip]);

  const jejak = [
    { label: 'Mini Tryout', href: url.latihan(subtes.id) },
    { label: nama, href: url.latihanNo(subtes.id, latihan.no) },
    { label: 'Pembahasan' },
  ];
  const kelasJudul = 'text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl';

  // Alamat menunjuk pengerjaan yang tidak bisa dibuka (terbuang, atau soalnya sudah diubah): pakai
  // yang terbaru (atau gerbang)
  if (idAlamat && !hasil) return <Navigate replace to={url.pembahasan(subtes.id, latihan.no)} state={location.state} />;

  if (!hasil && !intip) {
    return (
      <BingkaiLatihan subtes={subtes} jejak={jejak}>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-8">
          <h1 tabIndex={-1} className={kelasJudul}>Pembahasan {nama}</h1>
          <p className="mt-2 max-w-baca leading-relaxed text-slate-700">
            Pembahasan terbuka setelah latihan diselesaikan, supaya kamu mencoba dulu sebelum melihat kuncinya.
          </p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Link to={url.latihanNo(subtes.id, latihan.no)} className={`${TOMBOL.besar} ${TOMBOL.utama}`}>
              Kerjakan {latihan.judul} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
            </Link>
            <button type="button" onClick={() => navigate(location.pathname, { replace: true, state: { intip: true } })} className={`${TOMBOL.besar} ${TOMBOL.garis}`}>
              <Ikon n="mata" className="h-4 w-4 shrink-0" /> Lihat pembahasan tanpa mengerjakan
            </button>
          </div>
        </div>
      </BingkaiLatihan>
    );
  }

  const jumlah = { semua: n, benar: rekap.benar, salah: rekap.salah, kosong: rekap.kosong };
  const indeks = (s) => soal.map((_, i) => i).filter((i) => s === 'semua' || rekap.hasil[i] === s);
  const tampil = intip ? indeks('semua') : indeks(saring);
  const pos = Math.max(0, tampil.indexOf(aktif));
  const i = tampil[pos] ?? 0;
  const q = soal[i];
  const pilih = hasil?.jawab[i] || '';
  const h = rekap.hasil[i];
  const topik = subtes.topik.find((t) => t.id === q.topik);
  // Susunan opsi saat dikerjakan; huruf yang tampil (bukan huruf asli di file) dipakai di semua teks
  const susunan = susunanOpsi(q, hasil?.urutan?.[i]);
  const peta = hurufTampil(q, susunan);
  const huruf = (k) => peta[k] || k;
  const kunci = huruf(opsiTerbaik(q));
  const pilihTampil = huruf(pilih);
  const pembahasan = sesuaikanHurufPembahasan(q.pembahasan || [], peta);

  const tampilkan = (ke) => {
    if (ke === i) return;
    pindah.current = true;
    setAktif(ke);
  };
  const pilihSaring = (s) => {
    setSaring(s);
    const daftar = indeks(s);
    if (!daftar.includes(i)) setAktif(daftar[0] ?? 0);
  };

  let status = null;
  if (!intip) {
    if (q.skor) {
      status = pilih
        ? <p className="font-bold text-slate-800">Skor pilihanmu ({pilihTampil}): {nilaiSoal(q, pilih)} dari {nilaiMaks(q)}.</p>
        : <p className="font-bold text-slate-800">Tidak dijawab. Skor tertinggi ada di opsi {kunci}.</p>;
    } else if (h === 'benar') {
      status = <p className="flex items-center gap-2 font-bold text-green-800"><Ikon n="cek" className="h-5 w-5 shrink-0" /> Benar. Kamu memilih {pilihTampil}.</p>;
    } else if (h === 'salah') {
      status = <p className="flex items-center gap-2 font-bold text-red-700"><Ikon n="silang" className="h-5 w-5 shrink-0" /> Kurang tepat. Kamu memilih {pilihTampil}, kuncinya {kunci}.</p>;
    } else {
      status = <p className="font-bold text-slate-800">Tidak dijawab. Kuncinya {kunci}.</p>;
    }
  } else {
    status = <p className="font-bold text-slate-800">{q.skor ? `Skor tertinggi ada di opsi ${kunci}.` : `Kunci: ${kunci}`}</p>;
  }

  return (
    <BingkaiLatihan subtes={subtes} jejak={jejak} lebar>
      <header className="mb-5">
        <h1 tabIndex={-1} className={kelasJudul}>Pembahasan {nama}</h1>
        <p className="mt-2 text-sm text-slate-600">
          {intip ? (
            `${n} soal dengan kunci dan pembahasan. Kamu belum mengerjakan latihan ini.`
          ) : (
            <Rangkai bagian={[`Pengerjaan ${TEKS_WAKTU.waktu(hasil.selesai)}`, `Skor ${rekap.skor} dari ${rekap.maks}`, `${rekap.benar} benar`, `${rekap.salah} salah`, `${rekap.kosong} tidak dijawab`]} />
          )}
        </p>
      </header>

      {!intip && (
        <div role="group" aria-label="Saring soal" className="mb-5 flex flex-wrap gap-2">
          {SARING.map((s) => {
            const on = s.id === saring;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                disabled={!jumlah[s.id]}
                onClick={() => pilihSaring(s.id)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-full px-4 font-display text-sm font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 ${on ? 'bg-korpri-700 text-white shadow-xs' : 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-100'}`}
              >
                {s.label}
                <span className={`rounded-full px-1.5 py-px text-xs tabular-nums ${on ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'}`}>{jumlah[s.id]}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_17.5rem] lg:items-start lg:gap-8">
        <div className="min-w-0">
          <article ref={kartu} className="teks-penuh scroll-mt-24 rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6" aria-labelledby="judul-soal-tinjau">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <h2 id="judul-soal-tinjau" data-fokus-soal tabIndex={-1} className="inline-flex items-center rounded-full bg-korpri-700 px-3 py-1 font-display text-xs font-bold uppercase tracking-wide text-white focus:outline-hidden">Soal {i + 1}</h2>
              {topik && <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 font-display text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-200">{namaPoin(topik)}</span>}
            </div>
            <IsiSoal q={q} />
            <div className="mt-5">
              <PilihanJawaban q={q} nomor={i + 1} pilih={pilih} urutan={susunan} tinjau />
            </div>
            <div className="mt-4">{status}</div>
            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="font-display text-sm font-bold text-korpri-800">Pembahasan</h3>
              <div className="mt-1 [&>*:last-child]:mb-0"><Bloks blocks={pembahasan} /></div>
            </div>
          </article>

          {/* Label tombol hanya tampil bila muat (dengan cadangan ±8px): "Sebelumnya" hilang lebih dulu,
              lalu "Berikutnya". Batasnya lebar baris (container query) dalam em, supaya ikut ukuran teks
              pilihan pengguna; batas rem menjaga saat teks dikecilkan (tombol 44px tidak ikut mengecil). */}
          <div className="no-print @container mt-4 flex items-center gap-2 text-sm">
            <button type="button" onClick={() => tampilkan(tampil[pos - 1])} disabled={pos === 0} className={`${TOMBOL_GESER} ${TOMBOL.garis} shrink-0 @max-[max(25em,19.5rem)]:w-11 @max-[max(25em,19.5rem)]:px-0`}>
              <Ikon n="panahKiri" className="h-4 w-4 shrink-0" />
              <span className="@max-[max(25em,19.5rem)]:sr-only"><span className="sr-only">Soal </span>Sebelumnya</span>
            </button>
            <p className="min-w-0 flex-1 text-center text-sm tabular-nums text-slate-600" aria-live="polite" aria-atomic="true">
              <span className="sr-only">Soal ke-</span><span className="font-bold text-slate-900">{pos + 1}</span><span aria-hidden="true"> / </span><span className="sr-only"> dari </span>{tampil.length}
            </p>
            <button type="button" onClick={() => tampilkan(tampil[pos + 1])} disabled={pos >= tampil.length - 1} className={`${TOMBOL_GESER} ${TOMBOL.lembut} shrink-0 @max-[max(18.5em,14.5rem)]:w-11 @max-[max(18.5em,14.5rem)]:px-0`}>
              <span className="@max-[max(18.5em,14.5rem)]:sr-only"><span className="sr-only">Soal </span>Berikutnya</span>
              <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
            </button>
          </div>
        </div>

        <section aria-labelledby="judul-peta-tinjau" className="no-print mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-24 lg:mt-0">
          <h2 id="judul-peta-tinjau" className="mb-3 font-display text-base font-extrabold text-korpri-900">Nomor soal</h2>
          <PetaSoal
            butir={tampil.map((x) => ({ i: x, status: intip ? 'kosong' : STATUS_PETA[rekap.hasil[x]] }))}
            aktif={i}
            onPilih={tampilkan}
            legenda={intip ? [] : ['benar', 'salah', 'lewat']}
            label="Nomor soal pembahasan"
          />
        </section>
      </div>

      <div className="no-print mt-8 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Link to={hasil ? url.hasilLatihan(subtes.id, latihan.no, hasil.id) : url.latihanNo(subtes.id, latihan.no)} className={`${TOMBOL.dasar} ${TOMBOL.garis}`}>
          {hasil ? <><Ikon n="panahKiri" className="h-4 w-4 shrink-0" /> Kembali ke hasil</> : <>Kerjakan {latihan.judul} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" /></>}
        </Link>
        <Link to={url.latihan(subtes.id)} className="inline-flex min-h-[44px] items-center justify-center rounded-full px-3 text-sm font-bold text-korpri-700 underline-offset-4 hover:text-korpri-900 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
          Latihan lain
        </Link>
      </div>
    </BingkaiLatihan>
  );
}
