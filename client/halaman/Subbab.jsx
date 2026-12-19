// Satu subbab: judul, chip (kisi-kisi, referensi, jumlah soal, salin materi), isi materi, referensi, latihan soal,
// dan navigasi Sebelumnya/Berikutnya, plus garis kemajuan baca di tepi atas layar dan penanda sudah
// dibaca di akhir rangkuman. Isinya dari loader (data.js → muatSubbab).
import { useEffect, useMemo, useRef } from 'react';
import { Link, useLoaderData, useParams } from 'react-router';
import { Ikon, IkonBerkas, IkonYouTube, IkonDrive } from '../komponen/Ikon.jsx';
import { Bloks } from '../komponen/Blok.jsx';
import { Latihan } from '../komponen/Latihan.jsx';
import { IsiHalaman } from '../komponen/IsiHalaman.jsx';
import { KemajuanBaca } from '../komponen/KemajuanBaca.jsx';
import { PenandaBaca } from '../komponen/PenandaBaca.jsx';
import { useBukaKisi } from '../komponen/KisiDialog.jsx';
import { useSubtes, Ringkasan } from './Subtes.jsx';
import { KartuReferensi, KISI_VIDEO, KISI_VIDEO_RINGKAS, KISI_BERKAS } from '../komponen/KartuReferensi.jsx';
import { usePutarVideo } from '../komponen/Pemutar.jsx';
import { useBukaPdf } from '../komponen/PenampilPdf.jsx';
import { SalinMateri } from '../komponen/SalinMateri.jsx';
import { siapkanSubbab } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { siapkanJudul } from '../lib/teks.js';
import { tulisTerakhir } from '../lib/penyimpanan.js';
import { usePantau } from '../lib/pantau.js';
import { infoTautan } from '../lib/tautan.js';
import { subbabMarkdown, namaFileMarkdown } from '../lib/markdown.js';
import { url, adaIsi, namaPoin } from '../../shared/materi.js';

const BARU = <span className="sr-only"> (membuka tab baru)</span>;
const FOKUS = 'focus:outline-hidden focus-visible:ring-4';

/**
 * Tombol referensi. Video diputar di dalam web (komponen/Pemutar.jsx): biru, cukup "Putar video" tanpa
 * menyebut Google Drive (diminta pengguna 2026-12-11), kecuali YouTube merah berlogo. PDF di Drive dibaca di dalam
 * web (komponen/PenampilPdf.jsx). Selain itu: tautan ke tab baru, file Google Drive putih berlogo.
 * `teks`: label pengganti (nama pendek video bila subbab punya beberapa video); judul lengkapnya di `title`.
 */
function TombolSumber({ r, teks }) {
  const { jenis, aksi, kunci, idPdf } = r.info;
  const putar = usePutarVideo();
  const bukaPdf = useBukaPdf();
  const dasar = `inline-flex min-h-[44px] items-center gap-2 rounded-full px-3.5 py-1 font-display text-sm font-bold transition ${FOKUS}`;
  const PUTIH = 'border border-[#c4c7c5] bg-white text-[#1f1f1f] hover:bg-[#f1f4f9] focus-visible:ring-[#d3e3fd] gelap:border-slate-300 gelap:text-slate-900 gelap:hover:bg-slate-100';
  const label = teks ? <><span className="sr-only">{aksi}: </span>{teks}</> : aksi;
  const tombol = (gaya, isi) => (kunci || idPdf
    ? <button type="button" onClick={() => (idPdf ? bukaPdf(r) : putar(r))} aria-haspopup="dialog" title={teks ? r.judul : undefined} className={`${dasar} ${gaya}`}>{isi}{label}</button>
    : <a href={r.url} target="_blank" rel="noopener noreferrer" className={`${dasar} ${gaya}`}>{isi}{label}{BARU}</a>);
  if (jenis === 'youtube') return tombol('bg-[#CC0000] text-white hover:bg-[#A80000] focus-visible:ring-red-200', <IkonYouTube className="h-4 w-[1.4rem] shrink-0" putih />);
  if (kunci) return tombol('bg-korpri-700 text-white hover:bg-korpri-800 focus-visible:ring-korpri-200', <Ikon n="putar" className="h-4 w-4 shrink-0" />);
  if (idPdf) return tombol(PUTIH, <IkonBerkas tipe="pdf" className="h-5 w-5 shrink-0" />);
  if (jenis === 'drive') return tombol(PUTIH, <IkonDrive className="h-4 w-[1.1rem] shrink-0" />);
  return tombol('bg-white text-korpri-800 ring-1 ring-korpri-300 hover:bg-korpri-50 focus-visible:ring-korpri-200', <Ikon n="luar" className="h-4 w-4 shrink-0" />);
}

/**
 * Nama pendek video untuk tombolnya di bawah judul: `singkat` di JSON, atau judulnya tanpa awalan "Video"
 * dan nama kanal dalam kurung, mis. "Video pembahasan Sila ke-1" → "Pembahasan Sila ke-1".
 */
const namaSingkat = (r) => r.singkat || (r.judul || '').replace(/^video\s+/i, '').replace(/\s*\([^)]*\)\s*$/, '').replace(/^\p{Ll}/u, (c) => c.toUpperCase()) || r.info.ket;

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
  const artikel = useRef(null);
  // Id judul bagian disiapkan dulu: dipakai panel Isi halaman dan judul di isi materi
  const judul = useMemo(() => siapkanJudul(s.konten, s.soal), [s]);
  // "video": true di JSON menandai video Google Drive (dari URL Drive, video dan PDF tidak bisa dibedakan)
  const referensi = useMemo(() => (s.referensi || []).filter((r) => r?.url).map((r) => ({ ...r, info: infoTautan(r.url, r) })), [s]);
  // Tombol cepat di bawah judul: satu per jenis tombol (video, PDF, atau file Drive), labelnya tak kembar.
  // Subbab dengan beberapa video: tiap video punya tombolnya sendiri berlabel nama pendeknya, urut seperti
  // di Referensi Materi (diminta pengguna 2026-12-20), dan di Referensi Materi tampil sebagai daftar ringkas.
  const nVideo = referensi.filter((r) => r.info.kunci).length;
  const tombolCepat = nVideo > 1 ? referensi.filter((r) => r.info.kunci) : [];
  for (const j of ['youtube', 'drive', 'lokal']) {
    for (const r of referensi) if (r.info.jenis === j && !tombolCepat.some((t) => t.info.aksi === r.info.aksi)) tombolCepat.push(r);
  }
  const judulBagian = [...judul.headings];
  if (referensi.length) judulBagian.push({ id: 'referensi', text: 'Referensi Materi', ikon: 'buku' });
  if (nSoal) judulBagian.push({ id: 'latihan', text: 'Latihan Soal', ikon: 'soal', jumlah: nSoal });

  const idx = urutan.findIndex((u) => u.bab.id === b.id && u.sub.id === s.id);
  const prev = urutan[idx - 1] || null;
  const next = urutan[idx + 1] || null;
  // Materi berikutnya (tombol di rekap latihan): subbab berisi sesudahnya, ada latihannya atau tidak
  const l = urutan.slice(idx + 1).find((u) => adaIsi(u.sub));
  const lanjut = l ? { href: url.subbab(subtes.id, l.bab.id, l.sub.id), label: l.sub.judul } : null;

  // Penanda "Lanjutkan" di ringkasan subtes: subbab berisi yang terakhir dibuka di perangkat ini
  // (tidak ditulis saat mode pantau, supaya penanda pemilik perangkat tidak tertimpa)
  const pantau = usePantau();
  useEffect(() => {
    if (!pantau && adaIsi(s)) tulisTerakhir(subtes.id, b.id, s.id);
  }, [pantau, subtes.id, b.id, s]);

  // Subbab sebelum & sesudahnya diambil lebih dulu, supaya tombol navigasi langsung membuka isinya
  useEffect(() => {
    for (const u of [next, prev]) if (u && adaIsi(u.sub)) siapkanSubbab(subtes.id, u.bab.id, u.sub.id);
  }, [subtes.id, next, prev]);

  return (
    <article ref={artikel}>
      {/* Garis kemajuan baca di tepi atas layar; halaman "Segera hadir" tidak perlu */}
      {(s.konten?.length > 0 || nSoal > 0) && <KemajuanBaca artikel={artikel} />}
      <header className="mb-8 border-b border-slate-200 pb-6">
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl" tabIndex={-1}>{s.judul}</h1>
        {s.subjudul && <p className="mt-2 text-lg leading-snug text-slate-700">{s.subjudul}</p>}
        {s.lambang && <p className="mt-2 text-sm text-slate-600">Lambang: <span className="font-semibold text-slate-800">{s.lambang}</span></p>}
        <div className="mt-4 flex flex-wrap gap-2">
          {poin && (
            <button type="button" onClick={() => bukaKisi(subtes.id, { topik: poin.topik.id })} aria-haspopup="dialog" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-3 py-1 text-left text-sm font-semibold text-slate-700 shadow-xs ring-1 ring-slate-300 transition hover:bg-slate-50 hover:ring-slate-400 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              <Ikon n="tabel" className="h-4 w-4 shrink-0 text-korpri-700" />
              <span>Kisi-kisi {subtes.kode}: {poin.tunggal ? b.judul : namaPoin(poin.topik)}</span>
            </button>
          )}
          {tombolCepat.map((r) => <TombolSumber key={r.url} r={r} teks={nVideo > 1 && r.info.kunci ? namaSingkat(r) : ''} />)}
          {nSoal > 0 && (
            <Link to="#latihan" className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-emas-100 px-3 py-1 font-display text-sm font-bold text-emas-800 ring-1 ring-emas-200 hover:bg-emas-200">
              <Ikon n="soal" className="h-4 w-4" /> {nSoal} latihan soal
            </Link>
          )}
          {/* Untuk ditempel ke model AI saat ada yang kurang jelas (diminta pengguna 2026-12-09) */}
          {adaIsi(s) && <SalinMateri buatTeks={() => subbabMarkdown({ s, subtes, bab: b, situs: SITUS })} namaFile={namaFileMarkdown(subtes.id, b.id, s.id)} />}
        </div>
      </header>

      {s.konten?.length ? (
        <>
          <div className="materi"><Bloks blocks={s.konten} judul={judul.peta} /></div>
          {/* Sampai di sini = rangkuman selesai dibaca: subbab ditandai di Daftar Materi */}
          <PenandaBaca subtes={subtes.id} bab={b.id} sub={s.id} />
        </>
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
          <div className="max-w-baca space-y-6">
            {/* Beberapa video: video lalu berkas dalam satu daftar ringkas, berkas tidak lebih besar dari videonya */}
            {(nVideo > 1
              ? [[[...referensi.filter((r) => r.info.kunci), ...referensi.filter((r) => !r.info.kunci)], KISI_VIDEO_RINGKAS]]
              : [[referensi.filter((r) => r.info.kunci), KISI_VIDEO], [referensi.filter((r) => !r.info.kunci), KISI_BERKAS]]
            ).map(([isi, kisi]) => isi.length > 0 && (
              <ul key={kisi} role="list" className={kisi}>
                {isi.map((r) => <li key={r.url}><KartuReferensi r={r} ringkas={nVideo > 1} /></li>)}
              </ul>
            ))}
          </div>
        </section>
      )}

      {nSoal > 0 && <Latihan daftar={s.soal} lanjut={lanjut} judul={judul.peta} subtes={subtes} />}
      {/* Subbab tanpa rangkuman (hanya latihan soal): penandanya di akhir latihan */}
      {!s.konten?.length && nSoal > 0 && <PenandaBaca subtes={subtes.id} bab={b.id} sub={s.id} />}

      <nav aria-label="Navigasi materi" className="mt-14 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
        <NavKartu subtes={subtes} u={prev} b={b} arah="prev" />
        <NavKartu subtes={subtes} u={next} b={b} arah="next" />
      </nav>
      {judulBagian.length > 0 && <IsiHalaman judulBagian={judulBagian} />}
    </article>
  );
}
