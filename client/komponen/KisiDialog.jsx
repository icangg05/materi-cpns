// Kisi-kisi: daftar poin per subtes (KisiSubtes) dan modal layar penuh dengan tab per subtes (KisiDialog).
import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';
import { useAwal } from '../data.js';
import { SegeraHadir, Rangkai } from './Label.jsx';
import { url, aksen, totalSoal, strukturKisi, statsMateri, adaIsi, jumlahSoal, bagianJumlah, namaPoin, kelompokkanPoin } from '../../shared/materi.js';

/** Buka modal kisi-kisi: bukaKisi(idSubtes, {topik}) — `topik` = poin yang langsung dibuka dan digulir ke sana. */
export function useBukaKisi() {
  const { buka } = useDialog('kisi');
  return (tab, { topik = '' } = {}) => buka({ tab, topik });
}

/** Kolom baris poin kisi-kisi (sama di modal & ringkasan): ubin | nama, bentuk soal, status | ±soal | panah. */
export const GRID_POIN = 'grid grid-cols-[auto_minmax(0,1fr)_auto_1.25rem] items-start gap-x-3';

/**
 * Isi satu baris poin kisi-kisi, dipakai modal kisi-kisi dan baris poin di ringkasan subtes supaya
 * keduanya sama persis. Ringkas: dua baris saja (nama, lalu status), bentuk soal poin yang berisi
 * materi tampil di panel saat poin dibuka. Semua anak langsung pembungkus ber-GRID_POIN (boleh
 * <summary>: hanya span dan satu judul).
 * @param {object} p
 * @param {number} [p.no]        nomor poin (0 = pakai ikon `ikon`)
 * @param {string} p.nama
 * @param {'h2'|'h3'|'h4'|'span'} [p.Judul]
 * @param {React.ReactNode} [p.status] jumlah materi atau pil Segera hadir
 * @param {string} [p.keterangan] teks sesudah status (bentuk soal poin yang belum berisi)
 * @param {number|null} [p.jumlah] perkiraan jumlah soal di ujian
 * @param {'isi'|'kosong'|'khusus'} [p.jenis]
 * @param {boolean} [p.panah]    tampilkan panah buka-tutup (warna diputar lewat group-open/poin)
 */
export function IsiPoin({ no = 0, ikon = 'buku', nama, Judul = 'span', idJudul, status = null, keterangan = '', jumlah = null, jenis = 'isi', panah = false }) {
  const ubin = jenis === 'khusus' ? 'bg-emas-500 text-korpri-950' : jenis === 'isi' ? 'bg-korpri-700 text-emas-300' : 'bg-slate-200 text-slate-700';
  return (
    <>
      <span className={`row-span-2 grid h-7 w-7 place-items-center rounded-md font-display text-sm font-extrabold tabular-nums ${ubin}`} aria-hidden="true">
        {no || <Ikon n={ikon} className="h-4 w-4" />}
      </span>
      <Judul id={idJudul} className={`col-start-2 flex min-h-7 items-center font-display text-base font-bold leading-snug ${jenis === 'kosong' ? 'text-slate-700' : 'text-slate-900'}`}>
        <span>
          {no ? <span className="sr-only">Poin {no} kisi-kisi: </span> : null}
          {nama}
        </span>
      </Judul>
      {jumlah != null && (
        <span className="col-start-3 row-start-1 flex min-h-7 items-center justify-self-end font-display font-bold tabular-nums text-slate-800">
          <span aria-hidden="true">±</span>
          <span className="sr-only">sekitar </span>
          {jumlah}
          <span className="sr-only"> soal di ujian</span>
        </span>
      )}
      <span className="col-start-4 row-start-1 flex min-h-7 items-center" aria-hidden="true">
        {panah && <Ikon n="chevronBawah" className="h-5 w-5 text-slate-500 transition-transform duration-200 group-open/poin:rotate-180" />}
      </span>
      {(status || keterangan) && (
        // Pil dan keterangan sebaris; keterangan yang panjang turun mengalir, bukan pindah utuh ke bawah pil
        <span className="col-span-3 col-start-2 text-sm leading-snug text-slate-600">
          {status && <span className="mr-2 inline-flex align-middle">{status}</span>}
          {keterangan}
        </span>
      )}
    </>
  );
}

/** Status jumlah materi satu poin: "5 bab · 26 subbab · 81 latihan soal", atau pil Segera hadir. */
export function StatusPoin({ daftarBab, tunggal }) {
  const st = statsMateri({ bab: daftarBab.map((e) => e.bab) });
  if (!st.tersedia) return <SegeraHadir />;
  return (
    <span className="font-semibold text-korpri-700">
      <Rangkai bagian={bagianJumlah(st, { bab: tunggal ? 0 : daftarBab.length })} />
    </span>
  );
}

/**
 * Kisi-kisi satu subtes sebagai daftar poin bernomor. Poin yang sudah punya materi bisa dibuka
 * untuk melihat daftar isinya: bab (mis. Pancasila di Empat Konsensus) beserta subbab dan jumlah
 * latihan soalnya. Poin tanpa materi tampil sebagai baris biasa. Poin berkelompok (TIU: Verbal,
 * Numerik, Figural) diberi judul kelompok.
 * @param {object} p
 * @param {object|null} p.materi  kerangka materi (null = tanpa daftar isi)
 * @param {string} [p.aktif]      "<bab>/<subbab>" yang sedang dibaca
 * @param {string} [p.bukaTopik]  poin yang dibuka paksa setiap kali `sinyal` berganti
 */
export function KisiSubtes({ subtes, materi, aktif = '', bukaTopik = '', sinyal = null }) {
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

  const barisSub = (bab, s) => {
    const on = `${bab.id}/${s.id}` === aktif;
    const isi = adaIsi(s);
    const n = jumlahSoal(s);
    const teks = (
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-medium leading-snug ${on ? 'font-semibold text-korpri-800' : isi ? 'text-slate-900' : 'text-slate-600'}`}>
          {s.judul}
          {on && <span className="sr-only"> (sedang dibaca)</span>}
        </span>
        {s.subjudul && <span className="block truncate text-sm leading-snug text-slate-600">{s.subjudul}</span>}
      </span>
    );
    // Subbab yang belum berisi bukan tautan: tidak ada halaman kosong untuk dibuka
    if (!isi && !on) {
      return (
        <li key={s.id} className="flex min-h-[48px] items-center gap-2 px-2.5 py-1.5">
          {teks}
          <SegeraHadir />
        </li>
      );
    }
    return (
      <li key={s.id}>
        <Link to={url.subbab(subtes.id, bab.id, s.id)} aria-current={on ? 'page' : undefined} className={`flex min-h-[48px] items-center gap-2 rounded-lg px-2.5 py-1.5 transition hover:bg-white focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 ${on ? 'bg-white ring-1 ring-korpri-200' : ''}`}>
          {teks}
          {!isi ? <SegeraHadir /> : n ? <span className="shrink-0 text-sm tabular-nums text-slate-600">{n} soal</span> : null}
        </Link>
      </li>
    );
  };

  const barisPoin = (p) => {
    const nama = namaPoin(p.topik);
    if (!p.bab.length) {
      return (
        <li key={p.topik.id} className={`${GRID_POIN} px-3 py-2.5 sm:px-4`}>
          <IsiPoin no={p.no} nama={nama} keterangan={p.topik.bentuk.join('; ')} jumlah={p.topik.jumlah} jenis="kosong" status={sudahMulai ? <SegeraHadir /> : null} />
        </li>
      );
    }
    return (
      <li key={p.topik.id} className="scroll-mt-3" data-topik={p.topik.id}>
        <details className="kisi-poin group/poin" open={buka.has(p.topik.id)}>
          <summary
            onClick={(e) => {
              e.preventDefault();
              ubah(p.topik.id);
            }}
            className={`${GRID_POIN} cursor-pointer px-3 py-2.5 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:px-4`}
          >
            <IsiPoin no={p.no} nama={nama} jumlah={p.topik.jumlah} status={<StatusPoin daftarBab={p.bab} tunggal={p.tunggal} />} panah />
          </summary>
          <div className="space-y-2 border-t border-slate-100 bg-slate-50 px-2 py-2 sm:pl-[2.875rem] sm:pr-3">
            <p className="px-2.5 text-sm leading-snug text-slate-600">
              <span className="font-semibold text-slate-700">Bentuk soal:</span> {p.topik.bentuk.join('; ')}
            </p>
            {p.tunggal ? (
              // Poin tunggal: subbab langsung di bawah poin, tanpa baris bab yang mengulang nama poin
              <ul role="list" className="space-y-0.5">{(p.bab[0].bab.subbab || []).map((sb) => barisSub(p.bab[0].bab, sb))}</ul>
            ) : (
              p.bab.map(({ bab }) => (
                // Judul bab sebagai kepala kelompok (ubin buku, huruf tebal, jumlah subbab); subbabnya
                // bercabang di bawah lewat garis dari tengah ubin (px-2.5 + 12px = 22px)
                <div key={bab.id}>
                  <Link to={url.bab(subtes.id, bab.id)} className="flex min-h-[44px] items-center gap-2 rounded-lg px-2.5 py-1 font-display font-extrabold text-korpri-900 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-korpri-100 text-korpri-700 ring-1 ring-inset ring-korpri-200" aria-hidden="true">
                      <Ikon n="buku" className="h-3.5 w-3.5" />
                    </span>
                    <span className="min-w-0 flex-1">{bab.judul}</span>
                    <span className="shrink-0 font-sans text-xs font-normal text-slate-600">{(bab.subbab || []).length} subbab</span>
                  </Link>
                  <ul role="list" className="mb-1 ml-[1.375rem] space-y-0.5 border-l border-slate-300 pl-2">{(bab.subbab || []).map((sb) => barisSub(bab, sb))}</ul>
                </div>
              ))
            )}
          </div>
        </details>
      </li>
    );
  };

  const grup = kelompokkanPoin(st.poin);
  return (
    <div>
      {bisaBuka.length > 1 && (
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">Ketuk poin untuk melihat materinya.</p>
          <button type="button" onClick={() => setBuka(semuaBuka ? new Set() : new Set(bisaBuka.map((p) => p.topik.id)))} className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-2 text-sm font-bold text-korpri-700 transition hover:bg-korpri-50 hover:text-korpri-900 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
            {semuaBuka ? 'Tutup semua' : 'Buka semua'}
          </button>
        </div>
      )}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className={`${GRID_POIN} border-b border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-600 sm:px-4`} aria-hidden="true">
          <span className="col-span-2">Poin kisi-kisi {subtes.kode}</span>
          <span className="justify-self-end">Perkiraan</span>
          <span />
        </div>
        <div className="divide-y divide-slate-200" aria-label={`Kisi-kisi ${subtes.kode}: ${total} soal; jumlah per poin adalah perkiraan`} role="group">
          {grup.map((g) => {
            const daftar = <ol role="list" className="divide-y divide-slate-100">{g.poin.map(barisPoin)}</ol>;
            if (!g.kelompok) return <div key="tanpa-kelompok">{daftar}</div>;
            return (
              <div key={g.kelompok} role="group" aria-label={`Kelompok ${g.kelompok}, sekitar ${g.soal} soal`}>
                <p className="flex items-baseline justify-between gap-3 bg-slate-50/70 px-3 pb-1 pt-2.5 font-display text-sm font-bold text-slate-800 sm:px-4" aria-hidden="true">
                  <span>{g.kelompok}</span>
                  <span className="pr-8 font-semibold tabular-nums text-slate-600">±{g.soal}</span>
                </p>
                {daftar}
              </div>
            );
          })}
        </div>
        <div className={`${GRID_POIN} border-t border-slate-200 bg-slate-50 px-3 py-2.5 font-bold text-slate-900 sm:px-4`}>
          <span className="col-span-2">Jumlah</span>
          <span className="justify-self-end tabular-nums">{total}</span>
          <span aria-hidden="true" />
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
              <h2 id="kisi-dialog-judul" className="text-lg font-extrabold leading-tight text-korpri-900 sm:text-xl">{kisi.judul}</h2>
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
                    <h3 className="text-base font-extrabold leading-snug text-korpri-900 sm:text-lg">{s.nama}</h3>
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
