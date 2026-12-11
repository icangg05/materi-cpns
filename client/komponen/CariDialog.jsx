// Cari materi (diminta pengguna 2026-12-10): tombol kaca pembesar di header, atau tombol / dan Ctrl+K
// di papan ketik, membuka kotak pencarian. Layar penuh di HP, panel di bagian atas layar mulai sm.
// Indeks rangkuman semua subbab diambil sekali saat pertama dibuka (data.js → ambilIndeksCari),
// lalu dicari di browser saat mengetik (lib/cari.js). Hasil menuju langsung ke judul bagiannya.
// Seperti KisiDialog, komponen ini selalu terpasang (tertutup), jadi kata pencarian dan hasilnya tetap
// ada saat dibuka lagi.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Dialog, useDialog } from './Dialog.jsx';
import { ambilIndeksCari } from '../data.js';
import { cari, bacaPencarianTerakhir, simpanPencarian, hapusPencarianTerakhir } from '../lib/cari.js';
import { aksen } from '../../shared/materi.js';

/** Buka kotak pencarian (dipakai tombol di header). */
export function useBukaCari() {
  const { buka } = useDialog('cari');
  return () => buka();
}

/** Ambil indeks lebih dulu (tombol disentuh/difokus), supaya kotak pencarian langsung siap. */
export const siapkanCari = () => ambilIndeksCari().catch(() => {});

/** Teks dengan kata yang dicari ditandai (<mark>). */
function Sorot({ bagian }) {
  return bagian.map((b, i) => (b.tanda ? <mark key={i} className="rounded-sm bg-emas-200 px-px text-inherit">{b.teks}</mark> : <span key={i}>{b.teks}</span>));
}

export function CariDialog() {
  const dialog = useDialog('cari');
  const input = useRef(null);
  const daftar = useRef(null);
  const [q, setQ] = useState('');
  const kini = useDeferredValue(q);
  const [indeks, setIndeks] = useState(null);
  const [galat, setGalat] = useState(null);
  const [terakhir, setTerakhir] = useState(bacaPencarianTerakhir);

  // Indeks diambil saat pertama kali dibuka (atau dicoba lagi setelah gagal)
  const [coba, setCoba] = useState(0);
  useEffect(() => {
    if (!dialog.terbuka || indeks) return;
    let batal = false;
    setGalat(null);
    ambilIndeksCari().then(
      (i) => !batal && setIndeks(i),
      (e) => !batal && setGalat(e),
    );
    return () => {
      batal = true;
    };
  }, [dialog.terbuka, indeks, coba]);

  // Pintasan papan ketik: "/" (bila tidak sedang mengetik) dan Ctrl/Cmd+K. Tidak selama ujian Mini Tryout.
  const bukaRef = useRef(dialog.buka);
  bukaRef.current = dialog.buka;
  useEffect(() => {
    const saatTombol = (e) => {
      const ketik = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
      const pintas = (e.key === '/' && !ketik && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k');
      if (!pintas || document.querySelector('.sedang-ujian, dialog:modal')) return;
      e.preventDefault();
      bukaRef.current();
    };
    document.addEventListener('keydown', saatTombol);
    return () => document.removeEventListener('keydown', saatTombol);
  }, []);

  const hasil = useMemo(() => (indeks ? cari(indeks, kini) : null), [indeks, kini]);
  const adaKata = (hasil?.kata.join('') || '').length >= 2;

  function saatBuka() {
    input.current?.focus();
    input.current?.select();
  }

  function pakai(teks) {
    setQ(teks);
    input.current?.focus();
  }

  // Panah atas/bawah berpindah di antara kotak ketik dan hasil; Enter di kotak ketik membuka hasil pertama
  function saatTombol(e) {
    if (!['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    const tautan = [...(daftar.current?.querySelectorAll('a[data-hasil]') || [])];
    const i = tautan.indexOf(document.activeElement);
    const diKotak = document.activeElement === input.current;
    if (e.key === 'Enter') {
      if (diKotak && tautan[0] && !e.isComposing) {
        e.preventDefault();
        tautan[0].click();
      }
      return;
    }
    if (!diKotak && i === -1) return;
    e.preventDefault();
    if (e.key === 'ArrowDown') (diKotak ? tautan[0] : tautan[i + 1])?.focus();
    else if (i <= 0) input.current?.focus();
    else tautan[i - 1].focus();
  }

  let status;
  if (galat) status = galat.offline ? 'Pencarian perlu koneksi internet untuk memuat materi.' : 'Materi untuk pencarian gagal dimuat.';
  else if (!indeks) status = 'Menyiapkan pencarian…';
  else if (!adaKata) status = '';
  else if (!hasil.total) status = `Tidak ada materi yang cocok dengan “${kini.trim()}”.`;
  else status = `${hasil.total} hasil${hasil.total > hasil.hasil.length ? `, ${hasil.hasil.length} teratas ditampilkan` : ''}`;

  return (
    <Dialog
      terbuka={dialog.terbuka}
      onTutup={dialog.tutup}
      onBuka={saatBuka}
      latar
      labelledBy="cari-judul"
      className="cari-dialog m-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-latar p-0 text-slate-800 sm:mx-auto sm:mb-auto sm:mt-[8vh] sm:h-fit sm:max-h-[min(84vh,46rem)] sm:w-[min(42rem,calc(100vw-3rem))] sm:rounded-2xl sm:shadow-2xl sm:ring-1 sm:ring-black/5"
    >
      <div className="flex h-full flex-col sm:h-auto sm:max-h-[min(84vh,46rem)]" onKeyDown={saatTombol}>
        <header className="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
          <h2 id="cari-judul" className="sr-only">Cari materi</h2>
          <div className="flex items-center gap-2 p-3">
            <div className="relative min-w-0 flex-1">
              <Ikon n="cari" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
              {/* 16px: iPhone tidak memperbesar halaman saat kotak ini disentuh */}
              <input
                ref={input}
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  // Esc di kotak pencarian bawaannya mengosongkan kata: di sini langsung menutup, kata tetap
                  if (e.key !== 'Escape') return;
                  e.preventDefault();
                  dialog.tutup();
                }}
                autoFocus
                placeholder="Cari istilah, tokoh, pasal, tahun…"
                aria-label="Cari materi"
                aria-describedby="cari-status"
                aria-controls="cari-hasil"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="h-12 w-full rounded-full border border-slate-300 bg-white pl-11 pr-11 text-[16px] text-slate-900 placeholder:text-slate-500 focus:border-korpri-500 focus:outline-hidden focus:ring-2 focus:ring-korpri-500/30 [&::-webkit-search-cancel-button]:hidden"
              />
              {q && (
                <button type="button" onClick={() => pakai('')} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Hapus kata pencarian">
                  <Ikon n="tutup" className="h-4 w-4" />
                </button>
              )}
            </div>
            <button type="button" onClick={dialog.tutup} className="inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-bold text-korpri-700 hover:bg-korpri-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
              Tutup
            </button>
          </div>
        </header>

        <div ref={daftar} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[max(1rem,env(safe-area-inset-bottom))]">
          <p id="cari-status" aria-live="polite" className={`px-4 text-sm text-slate-600 sm:px-5 ${status ? 'pt-3' : 'sr-only'}`}>
            {status}
          </p>
          {galat && (
            <button type="button" onClick={() => setCoba((n) => n + 1)} className="mx-4 mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 text-sm font-bold text-white hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300 sm:mx-5">
              <Ikon n="ulang" className="h-4 w-4" /> Coba lagi
            </button>
          )}
          {indeks && adaKata && !hasil.total && <p className="px-4 pt-1 text-sm text-slate-600 sm:px-5">Coba kata lain, periksa ejaannya, atau pakai lebih sedikit kata.</p>}

          {indeks && !adaKata && (
            <div className="px-4 pt-4 sm:px-5">
              <p className="text-sm leading-relaxed text-slate-700">Ketik judul, istilah, tokoh, pasal, atau tahun. Yang dicari: rangkuman materi semua subtes (soal latihan tidak ikut, supaya jawabannya tetap tersembunyi).</p>
              {terakhir.length > 0 && (
                <div className="mt-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-xs font-semibold uppercase tracking-wide text-slate-600">Pencarian terakhir</p>
                    <button
                      type="button"
                      onClick={() => {
                        hapusPencarianTerakhir();
                        setTerakhir([]);
                        input.current?.focus();
                      }}
                      className="inline-flex min-h-[32px] items-center rounded-md text-xs font-semibold text-korpri-700 underline-offset-4 hover:underline focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-300"
                    >
                      Hapus
                    </button>
                  </div>
                  <ul role="list" className="mt-2 flex flex-wrap gap-2">
                    {terakhir.map((t) => (
                      <li key={t}>
                        <button type="button" onClick={() => pakai(t)} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-slate-300 bg-white px-3.5 text-sm font-semibold text-slate-800 shadow-xs hover:border-korpri-300 hover:bg-korpri-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400">
                          <Ikon n="jam" className="h-4 w-4 text-slate-500" /> {t}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div id="cari-hasil">
          {hasil?.hasil.length > 0 && (
            <ul role="list" className="mx-3 mt-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs sm:mx-4">
              {hasil.hasil.map((h) => (
                <li key={h.kunci}>
                  <Link
                    to={h.href}
                    data-hasil=""
                    onClick={() => setTerakhir(simpanPencarian(kini))}
                    className="block px-4 py-3 transition-colors hover:bg-slate-50 focus:outline-hidden focus-visible:bg-korpri-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400"
                  >
                    <span className="flex min-w-0 items-center gap-2 text-xs text-slate-600">
                      <span className={`shrink-0 rounded-full px-2 py-0.5 font-display font-bold ${aksen(h.s).badge}`}>{h.kode}</span>
                      <span className="truncate">{h.jejak}{h.sub ? ` › ${h.sub}` : ''}</span>
                    </span>
                    <span className="mt-1.5 block font-display font-bold leading-snug text-korpri-900"><Sorot bagian={h.judul} /></span>
                    {h.cuplikan.length > 0 && <span className="mt-1 line-clamp-3 block text-sm leading-relaxed text-slate-700"><Sorot bagian={h.cuplikan} /></span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
