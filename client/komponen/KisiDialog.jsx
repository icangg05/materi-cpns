// Kisi-kisi: daftar poin per subtes (KisiSubtes) dan modal layar penuh dengan tab per subtes (KisiDialog).
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';
import { useAwal } from '../data.js';
import { url, aksen, totalSoal, strukturKisi, statsMateri, adaIsi, jumlahSoal } from '../../shared/materi.js';

/** Buka modal kisi-kisi: bukaKisi(idSubtes, {topik}) — `topik` = poin yang langsung dibuka dan digulir ke sana. */
export function useBukaKisi() {
  const { buka } = useDialog('kisi');
  return (tab, { topik = '' } = {}) => buka({ tab, topik });
}

/**
 * Kisi-kisi satu subtes sebagai daftar poin bernomor. Poin yang sudah punya materi bisa dibuka
 * untuk melihat daftar isinya: bab (mis. Pancasila di 4 konsensus) beserta subbab dan jumlah
 * latihan soalnya. Poin tanpa materi tampil sebagai baris biasa.
 * @param {object} p
 * @param {object|null} p.materi  kerangka materi (null = tanpa daftar isi)
 * @param {string} [p.aktif]      "<bab>/<subbab>" yang sedang dibaca
 * @param {string} [p.bukaTopik]  poin yang dibuka paksa setiap kali `sinyal` berganti
 */
export function KisiSubtes({ subtes, materi, aktif = '', bukaTopik = '', sinyal = null }) {
  const a = aksen(subtes.id);
  const total = totalSoal(subtes);
  const st = strukturKisi(subtes, materi);
  // Label "Segera hadir" per poin baru berarti bila subtes ini sudah mulai punya materi
  const sudahMulai = st.urutan.length > 0;
  const bisaBuka = st.poin.filter((p) => p.bab.length);
  const [buka, setBuka] = useState(() => new Set());
  const [sinyalLalu, setSinyalLalu] = useState(null);
  if (sinyal !== sinyalLalu) {
    // Dibuka dari chip kisi-kisi di subbab: poinnya sudah terbuka sebelum modal tampil, jadi tanpa animasi
    setSinyalLalu(sinyal);
    if (sinyal && bukaTopik && !buka.has(bukaTopik)) setBuka(new Set([...buka, bukaTopik]));
  }
  const semuaBuka = bisaBuka.length > 0 && bisaBuka.every((p) => buka.has(p.topik.id));
  const ubah = (id) => {
    const baru = new Set(buka);
    if (baru.has(id)) baru.delete(id);
    else baru.add(id);
    setBuka(baru);
  };

  const jumlah = (t) => (
    <span className={`shrink-0 pt-px font-bold tabular-nums ${a.teks}`}>
      <span aria-hidden="true">±</span><span className="sr-only">sekitar </span>{t.jumlah}<span className="sr-only"> soal</span>
    </span>
  );
  const nomor = (p, ada) => (
    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-md font-display text-sm font-extrabold tabular-nums ${ada ? 'bg-korpri-700 text-emas-300' : 'bg-slate-100 text-slate-600'}`} aria-hidden="true">{p.no}</span>
  );
  const barisSub = (bab, s) => {
    const on = `${bab.id}/${s.id}` === aktif;
    const isi = adaIsi(s);
    const n = jumlahSoal(s);
    return (
      <li key={s.id}>
        <Link to={url.subbab(subtes.id, bab.id, s.id)} aria-current={on ? 'page' : undefined} className={`flex min-h-[48px] items-center gap-2 rounded-lg px-2.5 py-1.5 transition hover:bg-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 ${on ? 'bg-white ring-1 ring-korpri-200' : ''}`}>
          <span className="min-w-0 flex-1">
            <span className={`block text-sm font-semibold leading-snug ${on ? 'text-korpri-800' : isi ? 'text-slate-900' : 'text-slate-600'}`}>
              {s.judul}
              {on && <span className="sr-only"> (sedang dibaca)</span>}
            </span>
            {s.subjudul && <span className="block truncate text-xs leading-snug text-slate-600">{s.subjudul}</span>}
          </span>
          {!isi ? <span className="shrink-0 text-xs text-slate-600">Segera hadir</span> : n ? <span className="shrink-0 text-xs tabular-nums text-slate-600">{n} soal</span> : null}
        </Link>
      </li>
    );
  };

  return (
    <div>
      {bisaBuka.length > 0 && (
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Ketuk poin untuk melihat daftar materinya.</p>
          {bisaBuka.length > 1 && (
            <button type="button" onClick={() => setBuka(semuaBuka ? new Set() : new Set(bisaBuka.map((p) => p.topik.id)))} className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-sm font-bold text-korpri-700 transition hover:bg-korpri-50 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              {semuaBuka ? 'Tutup semua' : 'Buka semua'}
            </button>
          )}
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-600 sm:px-4" aria-hidden="true">
          <span className="flex-1">Poin kisi-kisi {subtes.kode}</span>
          <span>Perkiraan</span>
          <span className="w-5 shrink-0" />
        </div>
        <ol role="list" className="divide-y divide-slate-100" aria-label={`Kisi-kisi ${subtes.kode}: ${total} soal; jumlah per poin adalah perkiraan`}>
          {st.poin.map((p) => {
            if (!p.bab.length) {
              return (
                <li key={p.topik.id} className="flex items-start gap-3 px-3 py-3 sm:px-4">
                  {nomor(p, false)}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold leading-snug text-slate-900"><span className="sr-only">Poin {p.no}: </span>{p.topik.nama}</span>
                    <span className="mt-0.5 block text-sm leading-snug text-slate-600">{p.topik.bentuk.join('; ')}</span>
                    {sudahMulai && <span className="mt-1.5 inline-block rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Materi segera hadir</span>}
                  </span>
                  {jumlah(p.topik)}
                  <span className="w-5 shrink-0" aria-hidden="true" />
                </li>
              );
            }
            const s = statsMateri({ bab: p.bab.map((e) => e.bab) });
            const status = s.tersedia
              ? `${s.tersedia === s.subbab ? `${s.subbab} subbab` : `${s.tersedia} dari ${s.subbab} subbab`}${s.soal ? ` · ${s.soal} latihan soal` : ''}`
              : 'Materi segera hadir';
            const terbuka = buka.has(p.topik.id);
            return (
              <li key={p.topik.id} className="scroll-mt-3" data-topik={p.topik.id}>
                <details className="kisi-poin group" open={terbuka}>
                  <summary
                    onClick={(e) => {
                      e.preventDefault();
                      ubah(p.topik.id);
                    }}
                    className="flex cursor-pointer items-start gap-3 px-3 py-3 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:px-4"
                  >
                    {nomor(p, true)}
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-snug text-slate-900"><span className="sr-only">Poin {p.no}: </span>{p.topik.nama}</span>
                      <span className="mt-0.5 block text-sm leading-snug text-slate-600">{p.topik.bentuk.join('; ')}</span>
                      <span className={`mt-1.5 flex items-center gap-1.5 text-xs font-semibold ${s.tersedia ? 'text-korpri-700' : 'text-slate-600'}`}>
                        <Ikon n="buku" className="h-3.5 w-3.5 shrink-0" /> {status}
                      </span>
                    </span>
                    {jumlah(p.topik)}
                    <Ikon n="chevronBawah" className="h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <div className="space-y-2 border-t border-slate-100 bg-slate-50 px-2 py-2 sm:pl-12 sm:pr-3">
                    {p.tunggal ? (
                      // Poin tunggal: subbab langsung di bawah poin, tanpa baris bab yang mengulang nama poin
                      <ul role="list" className="space-y-0.5">{(p.bab[0].bab.subbab || []).map((sb) => barisSub(p.bab[0].bab, sb))}</ul>
                    ) : (
                      p.bab.map(({ bab }) => (
                        <div key={bab.id}>
                          <Link to={url.bab(subtes.id, bab.id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 font-display font-bold text-korpri-900 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                            <Ikon n="buku" className="h-4 w-4 shrink-0 text-korpri-600" /> {bab.judul}
                          </Link>
                          <ul role="list" className="ml-2.5 space-y-0.5 border-l border-slate-200 pl-1.5">{(bab.subbab || []).map((sb) => barisSub(bab, sb))}</ul>
                        </div>
                      ))
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>
        <div className="flex items-center gap-3 border-t border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-900 sm:px-4">
          <span className="flex-1">Jumlah</span>
          <span className="tabular-nums">{total}</span>
          <span className="w-5 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

/** Subbab yang sedang dibaca menurut alamat: {subtes, kunci: "<bab>/<subbab>"}. */
function bacaanKini(pathname) {
  const m = pathname.match(/^\/subtes\/([^/]+)(?:\/([^/]+)\/([^/]+))?\/?$/);
  if (!m) return { subtes: '', kunci: '' };
  const d = (x) => {
    try {
      return decodeURIComponent(x);
    } catch {
      return x;
    }
  };
  return { subtes: d(m[1]), kunci: m[2] ? `${d(m[2])}/${d(m[3])}` : '' };
}

/**
 * Modal kisi-kisi layar penuh dengan tab per subtes. Selalu ada di halaman (tertutup), jadi poin
 * yang dibuka-tutup tetap seperti terakhir kali selama aplikasi terbuka.
 */
export function KisiDialog() {
  const { kisi, materi } = useAwal();
  const location = useLocation();
  const dialog = useDialog('kisi');
  const gulir = useRef(null);
  const tabRef = useRef({});
  const [tab, setTab] = useState(kisi.subtes[0].id);
  const [kunciLalu, setKunciLalu] = useState(null);
  if (dialog.kunci !== kunciLalu) {
    // Baru dibuka: pilih tab yang diminta tombolnya
    setKunciLalu(dialog.kunci);
    const diminta = dialog.state?.tab;
    if (dialog.kunci && diminta && diminta !== tab && kisi.subtes.some((s) => s.id === diminta)) setTab(diminta);
  }
  const bacaan = bacaanKini(location.pathname);
  const totalSemua = kisi.subtes.reduce((n, s) => n + totalSoal(s), 0);
  const topik = dialog.state?.topik || '';

  function pilih(id, fokus = false) {
    setTab(id);
    if (gulir.current) gulir.current.scrollTop = 0;
    if (fokus) tabRef.current[id]?.focus();
  }

  function saatBuka() {
    const w = gulir.current;
    w.scrollTop = 0;
    const li = topik && w.querySelector(`[data-panel="${CSS.escape(tab)}"] [data-topik="${CSS.escape(topik)}"]`);
    if (!li) return;
    // Gulir wadah isinya saja: scrollIntoView ikut menggulir <dialog> dan menyembunyikan header
    w.scrollTop += li.getBoundingClientRect().top - w.getBoundingClientRect().top - 12;
  }

  return (
    <Dialog terbuka={dialog.terbuka} onTutup={dialog.tutup} onBuka={saatBuka} labelledBy="kisi-dialog-judul" className="m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-latar p-0 text-slate-800">
      <div className="flex h-full flex-col">
        <header className="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
          <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 pt-3 sm:px-6">
            <div className="min-w-0 flex-1">
              <h2 id="kisi-dialog-judul" className="text-lg font-extrabold leading-tight text-korpri-900 sm:text-xl/[1.575rem]">{kisi.judul}</h2>
              <p className="mt-0.5 text-sm text-slate-600">{totalSemua} soal{kisi.catatan ? ` · ${kisi.catatan}` : ''}</p>
            </div>
            <button type="button" onClick={dialog.tutup} className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-3 text-sm font-bold text-slate-700 shadow-xs hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup kisi-kisi">
              <Ikon n="tutup" className="h-5 w-5" />
              <span className="hidden sm:inline">Tutup</span>
            </button>
          </div>
          <div role="tablist" aria-label="Pilih subtes" className="mx-auto grid max-w-3xl grid-cols-3 gap-2 px-4 py-3 sm:px-6">
            {kisi.subtes.map((s, i) => {
              const on = s.id === tab;
              return (
                <button
                  key={s.id}
                  ref={(el) => (tabRef.current[s.id] = el)}
                  type="button"
                  role="tab"
                  id={`kisi-tab-${s.id}`}
                  aria-controls={`kisi-panel-${s.id}`}
                  aria-selected={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => pilih(s.id)}
                  onKeyDown={(e) => {
                    const arah = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
                    if (!arah) return;
                    e.preventDefault();
                    pilih(kisi.subtes[(i + arah + kisi.subtes.length) % kisi.subtes.length].id, true);
                  }}
                  className="kisi-tab inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 aria-selected:border-korpri-700 aria-selected:bg-korpri-700 aria-selected:text-white"
                >
                  {s.kode} <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs tabular-nums">{totalSoal(s)}</span>
                </button>
              );
            })}
          </div>
        </header>
        <div ref={gulir} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {kisi.subtes.map((s) => {
            const a = aksen(s.id);
            const m = materi[s.id];
            return (
              <div key={s.id} id={`kisi-panel-${s.id}`} role="tabpanel" aria-labelledby={`kisi-tab-${s.id}`} tabIndex={0} data-panel={s.id} hidden={s.id !== tab} className="mx-auto max-w-3xl px-4 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] focus:outline-hidden sm:px-6 sm:py-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-extrabold leading-snug text-korpri-900 sm:text-lg/[1.575rem]">{s.nama}</h3>
                    <p className="text-sm text-slate-600">{s.topik.length} poin kisi-kisi · {totalSoal(s)} soal</p>
                  </div>
                  <Link to={url.subtes(s.id)} className={`inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full px-3 py-2 font-display text-sm font-bold transition focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-200 ${a.tombol}`}>
                    Pelajari {s.kode} <Ikon n="panahKanan" className="h-4 w-4" />
                  </Link>
                </div>
                {s.deskripsi && <p className="mt-2 text-sm leading-relaxed text-slate-700">{s.deskripsi}</p>}
                <div className="mt-3">
                  <KisiSubtes
                    subtes={s}
                    materi={m?.gagal ? null : m}
                    aktif={s.id === bacaan.subtes ? bacaan.kunci : ''}
                    bukaTopik={s.id === dialog.state?.tab ? topik : ''}
                    sinyal={dialog.kunci}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
