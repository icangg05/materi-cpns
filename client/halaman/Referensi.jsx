// Halaman Referensi satu subtes (/subtes/:id/referensi): semua video dan PDF/materi teks dari semua
// subbab, tanpa duplikat (tautan yang dipakai beberapa subbab tampil sekali). Dipisah dua tab, Video
// dan PDF & Teks, lalu dikelompokkan per bab mengikuti urutan kisi-kisi. Di bawah tiap tautan tertulis
// subbab yang memakainya (bisa diklik), atau "semua subbab" bila tautan itu untuk seluruh bab.
// Tab yang dipilih disimpan di state riwayat, jadi Kembali dari subbab membuka tab yang sama.
import { useMemo } from 'react';
import { Link, useLoaderData, useLocation, useNavigate } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { KartuReferensi } from '../komponen/KartuReferensi.jsx';
import { useSubtes } from './Subtes.jsx';
import { useJudul, SITUS } from '../lib/halaman.js';
import { infoTautan } from '../lib/tautan.js';
import { url, namaPoin } from '../../shared/materi.js';

const TAB = [
  { id: 'video', label: 'Video', ikon: 'video', kosong: 'Belum ada video referensi.' },
  { id: 'teks', label: 'PDF & Teks', ikon: 'dokumen', kosong: 'Belum ada PDF atau materi teks.' },
];

/** Ubin di depan judul kelompok: nomor poin kisi-kisi, bintang (materi khusus), atau buku. */
function UbinKelompok({ e }) {
  if (e.poin) return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-korpri-700 font-display text-sm font-bold tabular-nums text-emas-300" aria-hidden="true">{e.poin.no}</span>;
  if (e.khusus) return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-emas-500 text-korpri-950" aria-hidden="true"><Ikon n="bintang" className="h-4 w-4" /></span>;
  return <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-slate-200 text-slate-700" aria-hidden="true"><Ikon n="buku" className="h-4 w-4" /></span>;
}

export default function Referensi() {
  const { referensi = [] } = useLoaderData() || {};
  const { subtes, struktur, gagal } = useSubtes();
  const location = useLocation();
  const navigate = useNavigate();
  useJudul(`Referensi ${subtes.kode} · ${SITUS}`);

  // Kelompok per bab (urutan kisi-kisi). Tautan yang dipakai beberapa bab masuk bab pertamanya.
  const kelompok = useMemo(() => {
    const posisi = new Map(struktur.urutan.map((e, i) => [e.bab.id, i]));
    const hasil = { video: new Map(), teks: new Map() };
    for (const r of referensi) {
      const babPertama = r.di.map((k) => k.split('/')[0]).filter((id) => posisi.has(id)).sort((a, b) => posisi.get(a) - posisi.get(b))[0];
      if (!babPertama) continue;
      const peta = hasil[r.jenis] || hasil.teks;
      if (!peta.has(babPertama)) peta.set(babPertama, { e: struktur.urutan[posisi.get(babPertama)], isi: [] });
      peta.get(babPertama).isi.push({ ...r, info: infoTautan(r.url, { video: r.video }) });
    }
    const urut = (peta) => [...peta.values()].sort((a, b) => posisi.get(a.e.bab.id) - posisi.get(b.e.bab.id));
    return { video: urut(hasil.video), teks: urut(hasil.teks) };
  }, [referensi, struktur]);
  const jumlah = { video: kelompok.video.reduce((n, g) => n + g.isi.length, 0), teks: kelompok.teks.reduce((n, g) => n + g.isi.length, 0) };

  const disimpan = location.state?.jenis;
  const tab = disimpan === 'video' || disimpan === 'teks' ? disimpan : jumlah.video || !jumlah.teks ? 'video' : 'teks';
  // Hanya state riwayat yang berubah: halaman tidak digulir (PengelolaGulir)
  const pilih = (id) => navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: { ...location.state, jenis: id } });
  function saatTombol(ev) {
    const i = TAB.findIndex((t) => t.id === tab);
    const j = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? TAB.length - 1 : null;
    if (j === null) return;
    ev.preventDefault();
    const t = TAB[(j + TAB.length) % TAB.length];
    pilih(t.id);
    document.getElementById(`tab-ref-${t.id}`)?.focus();
  }

  /**
   * "Dipakai di": bab yang seluruh subbabnya memakai tautan ini cukup disebut namanya ("semua subbab
   * UUD 1945 dan Lembaga Negara"); subbab lain disebut satu per satu sebagai tautan ke subbabnya.
   */
  function dipakai(r) {
    const babs = new Map(struktur.urutan.map((e) => [e.bab.id, e.bab]));
    const perBab = new Map();
    for (const k of r.di) {
      const [babId, subId] = k.split('/');
      const bab = babs.get(babId);
      const sub = bab?.subbab?.find((x) => x.id === subId);
      if (!bab || !sub) continue;
      if (!perBab.has(bab)) perBab.set(bab, []);
      perBab.get(bab).push(sub);
    }
    const penuh = [];
    const sebagian = [];
    for (const [bab, subs] of perBab) {
      if (subs.length > 1 && subs.length === (bab.subbab || []).length) penuh.push({ bab, n: subs.length });
      else sebagian.push(...subs.map((sub) => ({ bab, sub })));
    }
    const gabung = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} dan ${xs.at(-1)}`);
    const tautan = sebagian.map((d, i) => (
      <span key={`${d.bab.id}/${d.sub.id}`}>
        {i > 0 && ', '}
        <Link to={url.subbab(subtes.id, d.bab.id, d.sub.id)} className="font-semibold text-korpri-700 underline-offset-4 hover:underline focus:outline-hidden focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-korpri-400">{d.sub.judul}</Link>
      </span>
    ));
    if (!penuh.length) return <>Dibahas di {tautan}</>;
    const teksPenuh = `semua subbab ${gabung(penuh.map((p) => p.bab.judul))} (${penuh.reduce((n, p) => n + p.n, 0)})`;
    return sebagian.length ? <>Dipakai di {teksPenuh}, serta {tautan}</> : <>Dipakai di {teksPenuh}</>;
  }

  const t = TAB.find((x) => x.id === tab);
  const daftar = kelompok[tab];
  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl" tabIndex={-1}>Referensi {subtes.kode}</h1>
        <p className="mt-2 max-w-baca leading-relaxed text-slate-700">
          Video dan PDF/materi teks yang dipakai di subbab {subtes.kode}, dikelompokkan per materi. Video diputar di sini; PDF dan tautan lain dibuka di tab baru.
        </p>
      </header>

      {gagal || !(jumlah.video + jumlah.teks) ? (
        <p className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-4 text-slate-700 shadow-xs">
          <Ikon n="info" className="h-5 w-5 shrink-0 text-korpri-700" /> {gagal ? 'Materi gagal dimuat, jadi referensinya belum bisa ditampilkan.' : `Belum ada referensi untuk ${subtes.kode}.`}
        </p>
      ) : (
        <>
          {/* Dua tab: Video | PDF & Teks (pola tab ARIA: panah kiri/kanan berpindah tab) */}
          <div role="tablist" aria-label="Jenis referensi" onKeyDown={saatTombol} className="flex w-full rounded-full bg-white p-1 shadow-xs ring-1 ring-slate-300 sm:inline-flex sm:w-auto">
            {TAB.map((x) => {
              const on = x.id === tab;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  id={`tab-ref-${x.id}`}
                  aria-selected={on}
                  aria-controls="panel-referensi"
                  tabIndex={on ? 0 : -1}
                  onClick={() => pilih(x.id)}
                  className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-4 font-display text-sm font-bold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-2 sm:flex-none ${on ? 'bg-korpri-700 text-white shadow-xs' : 'text-slate-700 hover:bg-slate-100'}`}
                >
                  <Ikon n={x.ikon} className="h-4 w-4 shrink-0" />
                  {x.label}
                  <span className={`rounded-full px-1.5 py-px text-xs tabular-nums ${on ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200'}`}>{jumlah[x.id]}</span>
                </button>
              );
            })}
          </div>

          <div role="tabpanel" id="panel-referensi" aria-labelledby={`tab-ref-${tab}`} className="mt-6 space-y-8">
            {daftar.length === 0 ? (
              <p className="rounded-xl border border-slate-300 bg-white px-4 py-4 text-slate-700 shadow-xs">{t.kosong}</p>
            ) : (
              daftar.map((g) => {
                const p = g.e.poin;
                const ket = p ? `Poin ${p.no} kisi-kisi${p.tunggal ? '' : ` · ${namaPoin(p.topik)}`}` : g.e.khusus ? 'Materi khusus' : 'Materi lainnya';
                return (
                  <section key={g.e.bab.id} aria-labelledby={`ref-${tab}-${g.e.bab.id}`}>
                    <div className="mb-3 flex items-center gap-2.5">
                      <UbinKelompok e={g.e} />
                      <div className="min-w-0">
                        <h2 id={`ref-${tab}-${g.e.bab.id}`} className="font-display text-lg font-extrabold leading-tight tracking-tight text-korpri-900">{g.e.bab.judul}</h2>
                        <p className="text-xs text-slate-600">{ket} · {g.isi.length} {tab === 'video' ? 'video' : 'tautan'}</p>
                      </div>
                    </div>
                    <ul role="list" className="space-y-4">
                      {g.isi.map((r) => (
                        <li key={r.url}>
                          <KartuReferensi r={r} />
                          <p className="mt-1.5 px-1 text-sm leading-snug text-slate-600">{dipakai(r)}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })
            )}
          </div>
        </>
      )}
    </>
  );
}
