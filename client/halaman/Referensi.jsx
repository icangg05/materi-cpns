// Halaman Referensi satu subtes (/subtes/:id/referensi): semua video dan PDF/materi teks dari semua
// subbab, tanpa duplikat (tautan yang dipakai beberapa subbab tampil sekali). Dipisah dua tab: Video
// (seperti beranda YouTube) dan PDF & Teks (seperti kisi file Google Drive), urut kisi-kisi, dengan chip
// untuk menyaring per materi. Tombol ⋮ tiap kartu membuka rincian: subbab yang memakai tautan itu.
// Tab dan chip yang dipilih disimpan di state riwayat, jadi Kembali dari subbab membuka keadaan yang sama.
import { useMemo, useRef } from 'react';
import { Link, useLoaderData, useLocation, useNavigate } from 'react-router';
import { Dialog, useDialog } from '../komponen/Dialog.jsx';
import { Ikon, IkonYouTube } from '../komponen/Ikon.jsx';
import { KartuReferensi, KISI_VIDEO, KISI_BERKAS } from '../komponen/KartuReferensi.jsx';
import { useSubtes } from './Subtes.jsx';
import { useJudul, SITUS } from '../lib/halaman.js';
import { infoTautan } from '../lib/tautan.js';
import { bisaDiunduh, IKON_UNDUH_VIDEO, useUnduhVideo } from '../lib/unduhVideo.js';
import { url } from '../../shared/materi.js';

const TAB = [
  { id: 'video', label: 'Video', ikon: 'video', kosong: 'Belum ada video referensi.' },
  { id: 'teks', label: 'PDF & Teks', ikon: 'dokumen', kosong: 'Belum ada PDF atau materi teks.' },
];

/** Subbab yang memakai satu tautan, per bab: [{bab, subs, semua}]; `semua` = seluruh subbab bab itu. */
function pemakaian(r, struktur) {
  return struktur.urutan.flatMap(({ bab }) => {
    const subs = (bab.subbab || []).filter((s) => r.di.includes(`${bab.id}/${s.id}`));
    return subs.length ? [{ bab, subs, semua: subs.length > 1 && subs.length === bab.subbab.length }] : [];
  });
}

const BARIS = 'flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 text-slate-800 transition-colors hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400';

/** Baris unduh video di rincian (diminta pengguna 2026-12-18, lib/unduhVideo.js), dengan kabarnya di bawah. */
function BarisUnduhVideo({ r }) {
  const { tahap, kabar, unduh } = useUnduhVideo(r);
  return (
    <>
      <button type="button" onClick={unduh} className={`${BARIS} w-full text-left`}>
        <Ikon n={IKON_UNDUH_VIDEO[tahap]} className={`h-5 w-5 shrink-0 text-korpri-700 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
        <span className="min-w-0 flex-1">
          <span className="block">{tahap === 'drive' ? 'Unduh langsung dari Google Drive' : tahap === 'gagal' ? 'Unduh lagi' : 'Unduh video'}</span>
          {kabar && <span className={`block text-sm leading-snug ${tahap === 'gagal' ? 'text-red-800' : 'text-slate-600'}`} aria-hidden="true">{kabar}</span>}
        </span>
        {tahap === 'drive' && <><Ikon n="luar" className="h-4 w-4 shrink-0 text-slate-500" /><span className="sr-only"> (membuka tab baru)</span></>}
      </button>
      <span role="status" className="sr-only">{kabar}</span>
    </>
  );
}

/** Rincian satu tautan (tombol ⋮): lembar dari bawah di HP, jendela di tengah mulai sm. */
function RincianReferensi({ r, subtes, struktur, dialog }) {
  // Saat menutup, isinya dipertahankan sampai animasinya selesai
  const terakhir = useRef(null);
  if (r) terakhir.current = r;
  const isi = terakhir.current;
  return (
    <Dialog
      terbuka={Boolean(r)}
      onTutup={dialog.tutup}
      latar
      labelledBy="rincian-referensi-judul"
      className="m-0 mt-auto max-h-[80dvh] w-full max-w-none overflow-hidden rounded-t-2xl bg-white p-0 text-slate-800 shadow-2xl sm:m-auto sm:max-w-md sm:rounded-2xl"
    >
      {isi && (
        <div className="flex max-h-[80dvh] flex-col">
          <div className="flex items-start gap-2 border-b border-slate-200 py-2 pl-5 pr-2">
            <h2 id="rincian-referensi-judul" className="min-w-0 flex-1 py-2 font-display font-bold leading-snug text-slate-900">{isi.judul || isi.info.ket}</h2>
            <button type="button" onClick={dialog.tutup} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup rincian">
              <Ikon n="tutup" />
            </button>
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-contain p-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {isi.info.jenis === 'youtube' && (
              <a href={isi.url} target="_blank" rel="noopener noreferrer" className={BARIS}>
                <IkonYouTube className="h-4 w-5 shrink-0" /> <span className="min-w-0 flex-1">Buka di YouTube</span>
                <Ikon n="luar" className="h-4 w-4 shrink-0 text-slate-500" /><span className="sr-only"> (membuka tab baru)</span>
              </a>
            )}
            {bisaDiunduh(isi.info) && <BarisUnduhVideo key={isi.url} r={isi} />}
            <p className="px-3 pb-1 pt-3 text-sm font-semibold text-slate-600">Dipakai di</p>
            <ul role="list">
              {pemakaian(isi, struktur).flatMap(({ bab, subs, semua }) =>
                (semua ? [{ id: bab.id, ke: url.bab(subtes.id, bab.id), judul: bab.judul, ket: `Semua ${subs.length} subbab` }] : subs.map((sub) => ({ id: sub.id, ke: url.subbab(subtes.id, bab.id, sub.id), judul: sub.judul, ket: bab.judul }))).map((x) => (
                  <li key={`${bab.id}/${x.id}`}>
                    <Link to={x.ke} className={BARIS}>
                      <Ikon n="buku" className="h-5 w-5 shrink-0 text-korpri-700" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold leading-snug">{x.judul}</span>
                        <span className="block text-sm leading-snug text-slate-600">{x.ket}</span>
                      </span>
                    </Link>
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      )}
    </Dialog>
  );
}

export default function Referensi() {
  const { referensi = [] } = useLoaderData() || {};
  const { subtes, struktur, gagal } = useSubtes();
  const location = useLocation();
  const navigate = useNavigate();
  useJudul(`Referensi ${subtes.kode} · ${SITUS}`);

  // Urut kisi-kisi. Tautan yang dipakai beberapa bab masuk bab pertamanya.
  const daftarTab = useMemo(() => {
    const posisi = new Map(struktur.urutan.map((e, i) => [e.bab.id, i]));
    const hasil = { video: [], teks: [] };
    for (const r of referensi) {
      const no = r.di.map((k) => posisi.get(k.split('/')[0])).filter((i) => i !== undefined);
      if (no.length) hasil[r.jenis === 'video' ? 'video' : 'teks'].push({ ...r, info: infoTautan(r.url, r), no: Math.min(...no) });
    }
    for (const xs of Object.values(hasil)) xs.sort((a, b) => a.no - b.no);
    return hasil;
  }, [referensi, struktur]);
  const jumlah = { video: daftarTab.video.length, teks: daftarTab.teks.length };

  const disimpan = location.state?.jenis;
  const tab = disimpan === 'video' || disimpan === 'teks' ? disimpan : jumlah.video || !jumlah.teks ? 'video' : 'teks';
  const babDi = (r) => struktur.urutan[r.no].bab;
  const saringan = [...new Map(daftarTab[tab].map((r) => [babDi(r).id, babDi(r)])).values()];
  const saring = saringan.find((x) => x.id === location.state?.bab)?.id;
  const daftar = saring ? daftarTab[tab].filter((r) => babDi(r).id === saring) : daftarTab[tab];
  // Hanya state riwayat yang berubah: halaman tidak digulir (PengelolaGulir)
  const pilih = (jenis, bab) => navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: { ...location.state, jenis, bab } });

  const dialog = useDialog('rincian-referensi');
  const dirinci = dialog.terbuka ? [...daftarTab.video, ...daftarTab.teks].find((r) => r.url === dialog.state.tautan) : null;

  function saatTombol(ev) {
    const i = TAB.findIndex((t) => t.id === tab);
    const j = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : ev.key === 'Home' ? 0 : ev.key === 'End' ? TAB.length - 1 : null;
    if (j === null) return;
    ev.preventDefault();
    const t = TAB[(j + TAB.length) % TAB.length];
    pilih(t.id);
    document.getElementById(`tab-ref-${t.id}`)?.focus();
  }

  const t = TAB.find((x) => x.id === tab);
  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl" tabIndex={-1}>Referensi {subtes.kode}</h1>
        <p className="mt-2 max-w-baca leading-relaxed text-slate-700">
          Video dan PDF dibuka di sini; tautan lain di tab baru.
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

          <div role="tabpanel" id="panel-referensi" aria-labelledby={`tab-ref-${tab}`} className="mt-5">
            {saringan.length > 1 && (
              <div role="group" aria-label="Saring per materi" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
                {[{ id: undefined, judul: 'Semua' }, ...saringan].map((x) => (
                  <button
                    key={x.id || 'semua'}
                    type="button"
                    aria-pressed={x.id === saring}
                    onClick={() => pilih(tab, x.id)}
                    className={`h-9 shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 ${x.id === saring ? 'bg-korpri-700 text-white' : 'bg-slate-200/70 text-slate-800 hover:bg-slate-200'}`}
                  >
                    {x.judul}
                  </button>
                ))}
              </div>
            )}
            {daftar.length === 0 ? (
              <p className="rounded-xl border border-slate-300 bg-white px-4 py-4 text-slate-700 shadow-xs">{t.kosong}</p>
            ) : (
              <ul role="list" className={tab === 'video' ? KISI_VIDEO : `${KISI_BERKAS} md:grid-cols-3`}>
                {daftar.map((r) => (
                  <li key={r.url}>
                    <KartuReferensi r={r} bab={babDi(r).judul} onRincian={(x) => dialog.buka({ tautan: x.url })} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
      <RincianReferensi r={dirinci} subtes={subtes} struktur={struktur} dialog={dialog} />
    </>
  );
}
