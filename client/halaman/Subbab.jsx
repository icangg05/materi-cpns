// Satu subbab: judul, chip (kisi-kisi, referensi, jumlah soal), isi materi, referensi, latihan soal,
// dan navigasi Sebelumnya/Berikutnya. Isinya dari loader (data.js → muatSubbab).
import { useEffect, useMemo, useState } from 'react';
import { Link, useLoaderData, useParams } from 'react-router';
import { Ikon, IkonYouTube, IkonDrive } from '../komponen/Ikon.jsx';
import { Bloks } from '../komponen/Blok.jsx';
import { Latihan } from '../komponen/Latihan.jsx';
import { IsiHalaman } from '../komponen/IsiHalaman.jsx';
import { useBukaKisi } from '../komponen/KisiDialog.jsx';
import { useSubtes, Ringkasan } from './Subtes.jsx';
import { siapkanSubbab } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { siapkanJudul } from '../lib/teks.js';
import { infoTautan } from '../lib/tautan.js';
import { url, adaIsi } from '../../shared/materi.js';

const BARU = <span className="sr-only"> (membuka tab baru)</span>;
const FOKUS = 'focus:outline-hidden focus-visible:ring-4';
const KARTU = `group flex rounded-xl border border-slate-300 bg-white shadow-xs transition hover:border-korpri-300 hover:bg-slate-50 ${FOKUS} focus-visible:ring-korpri-200`;

/** Tombol referensi: tampilannya mengikuti sumbernya (YouTube merah, Google Drive putih + logo). */
function TombolSumber({ r }) {
  const { jenis, aksi } = r.info;
  const dasar = `inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 py-1 font-display text-sm font-bold transition ${FOKUS}`;
  if (jenis === 'youtube') {
    return <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${dasar} bg-[#CC0000] text-white hover:bg-[#A80000] focus-visible:ring-red-200`}><IkonYouTube className="h-4 w-[1.4rem] shrink-0" putih />{aksi}{BARU}</a>;
  }
  if (jenis === 'drive') {
    return <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${dasar} border border-[#c4c7c5] bg-white text-[#1f1f1f] hover:bg-[#f1f4f9] focus-visible:ring-[#d3e3fd]`}><IkonDrive className="h-4 w-[1.1rem] shrink-0" />{aksi}{BARU}</a>;
  }
  return <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${dasar} bg-white text-korpri-800 ring-1 ring-korpri-300 hover:bg-korpri-50 focus-visible:ring-korpri-200`}><Ikon n="luar" className="h-4 w-4 shrink-0" />{aksi}{BARU}</a>;
}

/** Kartu referensi. Video YouTube bergaya daftar video: thumbnail 16:9 di kiri, judul + sumber di kanan. */
function KartuReferensi({ r }) {
  const { jenis, ket, idVideo } = r.info;
  const [thumb, setThumb] = useState(true);
  if (jenis === 'youtube' && idVideo) {
    return (
      <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${KARTU} items-start gap-3 p-2.5`}>
        <span className="relative aspect-video w-36 shrink-0 overflow-hidden rounded-lg bg-[#0f0f0f] sm:w-44">
          {/* Gagal dimuat (offline/diblokir): sisakan kotak gelap + logo */}
          {thumb && <img src={`https://i.ytimg.com/vi_webp/${idVideo}/mqdefault.webp`} alt="" width="320" height="180" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setThumb(false)} className="absolute inset-0 h-full w-full object-cover" />}
          <span className="absolute inset-0 grid place-items-center"><IkonYouTube className="h-6 w-[2.1rem] opacity-90 transition group-hover:opacity-100" /></span>
        </span>
        <span className="min-w-0 flex-1 py-0.5">
          <span className="line-clamp-3 font-display font-bold leading-snug text-slate-900">{r.judul || r.url}</span>
          <span className="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600"><IkonYouTube className="h-3 w-[1.05rem] shrink-0" /> YouTube <Ikon n="luar" className="h-3.5 w-3.5 shrink-0 text-slate-500" />{BARU}</span>
        </span>
      </a>
    );
  }
  const ikon = jenis === 'youtube' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonYouTube className="h-5 w-7" /></span>
  ) : jenis === 'drive' ? (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white"><IkonDrive className="h-6 w-6" /></span>
  ) : (
    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-korpri-50 text-korpri-700"><Ikon n="luar" className="h-5 w-5" /></span>
  );
  return (
    <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${KARTU} min-h-[64px] items-center gap-3 px-3 py-2.5`}>
      {ikon}
      <span className="min-w-0 flex-1">
        <span className="block font-display font-bold leading-snug text-slate-900">{r.judul || r.url}</span>
        <span className="mt-0.5 block text-sm text-slate-600">{ket}{BARU}</span>
      </span>
      <Ikon n="luar" className="h-4 w-4 shrink-0 text-slate-500" />
    </a>
  );
}

/** Kartu Sebelumnya/Berikutnya. Pindah bab disebutkan, supaya tidak diam-diam menyeberang ke materi lain. */
function NavKartu({ subtes, u, b, arah }) {
  if (!u) return <span className="hidden sm:block" />;
  const kanan = arah === 'next';
  const label = u.bab === b ? `Subbab ${kanan ? 'berikutnya' : 'sebelumnya'}` : `Bab ${kanan ? 'berikutnya' : 'sebelumnya'}: ${u.bab.judul}`;
  const isi = adaIsi(u.sub);
  return (
    <Link
      to={url.subbab(subtes.id, u.bab.id, u.sub.id)}
      rel={kanan ? 'next' : 'prev'}
      className={`group flex min-h-[72px] min-w-0 items-center gap-3 rounded-xl border border-slate-300 bg-white p-4 shadow-xs transition hover:border-korpri-300 hover:shadow ${kanan ? 'flex-row-reverse text-right sm:col-start-2' : ''}`}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-korpri-50 text-korpri-700 transition group-hover:bg-korpri-700 group-hover:text-white">
        <Ikon n={kanan ? 'panahKanan' : 'panahKiri'} className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-slate-600">{label}</span>
        <span className={`mt-0.5 line-clamp-2 font-display font-bold leading-snug ${isi ? 'text-slate-900' : 'text-slate-600'}`}>
          {u.sub.judul}
          {!isi && <span className="font-semibold text-slate-600"> · Segera hadir</span>}
        </span>
      </span>
    </Link>
  );
}

export default function Subbab() {
  const data = useLoaderData();
  const { bab, sub } = useParams();
  if (data.tidakDitemukan) return <Ringkasan />;
  // Kunci per subbab: keadaan latihan & panel dimulai baru setiap pindah subbab
  return <IsiSubbab key={`${bab}/${sub}`} s={data.s} />;
}

function IsiSubbab({ s }) {
  const { subtes, urutan, pertamaIsi, b, poin } = useSubtes();
  const bukaKisi = useBukaKisi();
  useJudul(`${s.judul}${s.subjudul ? ` | ${s.subjudul}` : ''} · ${subtes.kode} · ${SITUS}`);

  const nSoal = s.soal?.length || 0;
  // Id judul bagian disiapkan dulu: dipakai panel Isi halaman dan judul di isi materi
  const judul = useMemo(() => siapkanJudul(s.konten, s.soal), [s]);
  // "video": true di JSON menandai video Google Drive (dari URL Drive, video dan PDF tidak bisa dibedakan)
  const referensi = useMemo(() => (s.referensi || []).filter((r) => r?.url).map((r) => ({ ...r, info: infoTautan(r.url, { video: r.video }) })), [s]);
  // Tombol cepat di bawah judul: satu per jenis tombol (YouTube, Google Drive, video Google Drive), labelnya tak kembar
  const tombolCepat = [];
  for (const j of ['youtube', 'drive']) {
    for (const r of referensi) if (r.info.jenis === j && !tombolCepat.some((t) => t.info.aksi === r.info.aksi)) tombolCepat.push(r);
  }
  const judulBagian = [...judul.headings];
  if (referensi.length) judulBagian.push({ id: 'referensi', text: 'Referensi Materi', ikon: 'buku' });
  if (nSoal) judulBagian.push({ id: 'latihan', text: 'Latihan Soal', ikon: 'soal', jumlah: nSoal });

  const idx = urutan.findIndex((u) => u.bab.id === b.id && u.sub.id === s.id);
  const prev = urutan[idx - 1] || null;
  const next = urutan[idx + 1] || null;
  // Latihan berikutnya (tombol di rekap latihan): subbab sesudahnya yang punya soal
  const l = urutan.slice(idx + 1).find((u) => u.sub.nSoal);
  const lanjut = l ? { href: url.subbab(subtes.id, l.bab.id, l.sub.id), label: l.sub.judul } : null;

  // Subbab sebelum & sesudahnya diambil lebih dulu, supaya tombol navigasi langsung membuka isinya
  useEffect(() => {
    for (const u of [next, prev]) if (u && adaIsi(u.sub)) siapkanSubbab(subtes.id, u.bab.id, u.sub.id);
  }, [subtes.id, next, prev]);

  return (
    <article>
      <header className="mb-8 border-b border-slate-200 pb-6">
        <h1 className="text-[1.575rem] font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl/9" tabIndex={-1}>{s.judul}</h1>
        {s.subjudul && <p className="mt-2 text-lg leading-snug text-slate-700">{s.subjudul}</p>}
        {s.lambang && <p className="mt-2 text-sm text-slate-600">Lambang: <span className="font-semibold text-slate-800">{s.lambang}</span></p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {poin && (
            <button type="button" onClick={() => bukaKisi(subtes.id, { topik: poin.topik.id })} aria-haspopup="dialog" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-left text-sm font-semibold text-slate-700 shadow-xs ring-1 ring-slate-300 transition hover:bg-slate-50 hover:ring-slate-400 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              <Ikon n="tabel" className="h-4 w-4 shrink-0 text-korpri-700" />
              <span>Kisi-kisi {subtes.kode}: {poin.tunggal ? b.judul : poin.topik.nama}</span>
            </button>
          )}
          {tombolCepat.map((r) => <TombolSumber key={r.url} r={r} />)}
          {nSoal > 0 && (
            <Link to="#latihan" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-emas-100 px-3 py-1 font-display text-sm font-bold text-emas-800 ring-1 ring-emas-200 hover:bg-emas-200">
              <Ikon n="soal" className="h-4 w-4" /> {nSoal} latihan soal
            </Link>
          )}
        </div>
      </header>

      {s.konten?.length ? (
        <div className="materi"><Bloks blocks={s.konten} judul={judul.peta} /></div>
      ) : !nSoal ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs px-4 py-5 sm:px-5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900"><Ikon n="buku" className="h-5 w-5 shrink-0 text-emas-700" /> Materi {s.judul} segera hadir</h2>
          <p className="mt-1 text-slate-700">Bagian ini belum memiliki rangkuman dan latihan soal.</p>
          {pertamaIsi && (
            <Link to={url.subbab(subtes.id, pertamaIsi.bab.id, pertamaIsi.sub.id)} className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
              Buka materi yang tersedia: {pertamaIsi.sub.judul} <Ikon n="panahKanan" className="h-4 w-4" />
            </Link>
          )}
        </div>
      ) : null}

      {referensi.length > 0 && (
        <section id="referensi" className="mt-12 focus:outline-hidden" tabIndex={-1} aria-labelledby="judul-referensi">
          <h2 id="judul-referensi" className="mb-4 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 sm:text-2xl">
            <span className="h-6 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
            Referensi Materi
          </h2>
          <ul role="list" className="max-w-baca space-y-2">
            {referensi.map((r, i) => <li key={i}><KartuReferensi r={r} /></li>)}
          </ul>
        </section>
      )}

      {nSoal > 0 && <Latihan daftar={s.soal} lanjut={lanjut} judul={judul.peta} />}

      <nav aria-label="Navigasi materi" className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        <NavKartu subtes={subtes} u={prev} b={b} arah="prev" />
        <NavKartu subtes={subtes} u={next} b={b} arah="next" />
      </nav>
      {judulBagian.length > 0 && <IsiHalaman judulBagian={judulBagian} />}
    </article>
  );
}
