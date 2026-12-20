// Penampil PDF di dalam web: PDF referensi di Google Drive (diminta pengguna 2026-12-11) dan dokumen di beranda
// (shared/dokumen.js, diminta pengguna 2026-12-17) dibuka di sini, bukan di tab baru. Dialog yang terhubung riwayat browser (selayar penuh di HP, jendela besar di layar lebar), jadi tombol
// Kembali dan Esc menutupnya. Halaman terakhir diingat di perangkat ini (lib/pdf.js).
// Isi PDF diambil lib/drive.js dan digambar PDF.js (lib/mesinPdf.js). Bila gagal, PDF Drive memakai penampil Google
// Drive (iframe).
import { useEffect, useRef, useState } from 'react';
import { Dialog, useDialog } from './Dialog.jsx';
import { Ikon } from './Ikon.jsx';
import { useAwal } from '../data.js';
import { diServer, unduhPdf } from '../lib/drive.js';
import { usePantau } from '../lib/pantau.js';
import { halamanLanjut, IKON_UNDUH, KABAR_UNDUH, namaPdf, tulisHalaman, useUnduhPdf } from '../lib/pdf.js';
import { infoTautan } from '../lib/tautan.js';

// 1 = pas layar. Bisa diperkecil sampai 50% (diminta pengguna 2026-12-20); ujungnya sama dengan ZOOM_MIN/ZOOM_MAKS
// di lib/mesinPdf.js, yang tidak diimpor di sini supaya PDF.js tetap terpisah dari bundel utama.
const TINGKAT = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
const FOKUS = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-emas-300';
const TOMBOL = `grid h-11 w-11 shrink-0 place-items-center rounded-full text-white transition-colors hover:bg-white/15 active:bg-white/25 disabled:pointer-events-none disabled:opacity-40 ${FOKUS}`;

/** Fungsi pembuka PDF: buka(r) dengan r = satu tautan referensi ({url, judul}) yang punya info.idPdf. */
export function useBukaPdf() {
  const { buka } = useDialog('pdf');
  return (r) => buka({ pdf: { url: r.url, judul: r.judul } });
}

export function PenampilPdf() {
  const dialog = useDialog('pdf');
  // Saat menutup, isinya dipertahankan sampai animasinya selesai, baru dilepas
  const [terakhir, setTerakhir] = useState(null);
  const diminta = dialog.state?.pdf;
  useEffect(() => {
    if (diminta) return setTerakhir(diminta);
    const jam = setTimeout(() => setTerakhir(null), 500);
    return () => clearTimeout(jam);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialog.kunci]);
  const pdf = diminta || terakhir;
  const id = pdf && infoTautan(pdf.url, { judul: pdf.judul }).idPdf;
  return (
    <Dialog
      terbuka={Boolean(diminta)}
      onTutup={dialog.tutup}
      onBuka={(dlg) => dlg.querySelector('.pdf-gulir')?.focus({ preventScroll: true })}
      latar
      labelledBy="penampil-pdf-judul"
      className="penampil-pdf tema-asli teks-bawaan no-print"
    >
      {id && <Isi key={id} id={id} judul={namaPdf(pdf.judul)} onTutup={dialog.tutup} />}
    </Dialog>
  );
}

const ukuranMB = (x) => (x / 1024 / 1024).toLocaleString('id-ID', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

function Isi({ id, judul, onTutup }) {
  const { kunciDrive } = useAwal();
  const pantau = usePantau();
  const refGulir = useRef(null);
  const mesin = useRef(null);
  const [tahap, setTahap] = useState('muat'); // 'muat' | 'baca' | 'offline' | 'gagal' | 'cadangan' (iframe Drive)
  const [unduhan, setUnduhan] = useState([0, 0]);
  const [st, setSt] = useState({ halaman: 1, jumlah: 0, zoom: 1 });
  const [percobaan, setPercobaan] = useState(0);

  useEffect(() => {
    const batal = new AbortController();
    const { signal: sinyal } = batal;
    setTahap('muat');
    setUnduhan([0, 0]);
    (async () => {
      const [pdf, { mesinPdf }] = await Promise.all([
        unduhPdf(id, kunciDrive, { sinyal, kabar: (...x) => !sinyal.aborted && setUnduhan(x) }),
        import('../lib/mesinPdf.js'),
      ]);
      const m = await mesinPdf(refGulir.current, await pdf.arrayBuffer(), { mulai: halamanLanjut(id), sinyal }, (x) => !sinyal.aborted && setSt((s) => ({ ...s, ...x })));
      if (sinyal.aborted) return m.hancurkan();
      mesin.current = m;
      setSt((s) => ({ ...s, jumlah: m.jumlah }));
      setTahap('baca');
    })().catch((e) => {
      if (sinyal.aborted) return;
      console.warn('PDF gagal dibuka di penampil sendiri:', e);
      setTahap(!navigator.onLine ? 'offline' : diServer(id) ? 'gagal' : 'cadangan');
    });
    return () => {
      batal.abort();
      mesin.current?.hancurkan();
      mesin.current = null;
    };
  }, [id, kunciDrive, percobaan]);

  useEffect(() => {
    if (tahap === 'baca' && !pantau) tulisHalaman(id, st.halaman, st.jumlah);
  }, [id, pantau, tahap, st.halaman, st.jumlah]);

  const ke = (no) => mesin.current.ke(no);
  const zoomLebih = (naik) => mesin.current.aturZoom(naik ? TINGKAT.find((x) => x > st.zoom + 0.01) ?? st.zoom : TINGKAT.findLast((x) => x < st.zoom - 0.01) ?? st.zoom);

  function saatTombol(e) {
    if (tahap !== 'baca' || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
    // Sedang diperbesar: panah kiri/kanan menggeser halaman seperti biasa
    if (e.key === 'ArrowLeft' && st.zoom <= 1) ke(st.halaman - 1);
    else if (e.key === 'ArrowRight' && st.zoom <= 1) ke(st.halaman + 1);
    else if (e.key === 'Home') ke(1);
    else if (e.key === 'End') ke(st.jumlah);
    else if (e.key === '+' || e.key === '=') zoomLebih(true);
    else if (e.key === '-') zoomLebih(false);
    else if (e.key === '0') mesin.current.aturZoom(1);
    else return;
    e.preventDefault();
  }

  return (
    <div className="pdf-isi" onKeyDown={saatTombol}>
      <p id="penampil-pdf-judul" className="pdf-judul truncate font-display text-sm font-bold text-white">{judul}</p>
      <div className="pdf-tutup flex">
        {tahap === 'baca' && <TombolUnduh id={id} judul={judul} />}
        <button type="button" onClick={onTutup} className={TOMBOL} aria-label="Tutup PDF" title="Tutup"><Ikon n="tutup" /></button>
      </div>
      {tahap === 'baca' && <Bilah st={st} ke={ke} zoomLebih={zoomLebih} zoomPas={() => mesin.current.aturZoom(1)} onSelesaiKetik={() => refGulir.current.focus({ preventScroll: true })} />}
      <div className="pdf-bingkai">
        {tahap !== 'cadangan' && <div ref={refGulir} tabIndex={0} role="region" aria-label={`Isi PDF: ${judul}`} className="pdf-gulir focus:outline-hidden" />}
        {tahap === 'cadangan' && <iframe src={`https://drive.google.com/file/d/${encodeURIComponent(id)}/preview`} title={`PDF: ${judul}`} allow="fullscreen" className="pdf-cadangan" />}
        {tahap === 'muat' && <Memuat unduhan={unduhan} />}
        {(tahap === 'offline' || tahap === 'gagal') && (
          <div className="pdf-pesan" role="alert">
            <p className="max-w-sm text-sm leading-snug">{tahap === 'offline' ? 'Tidak ada koneksi internet. Sambungkan lagi, lalu coba lagi.' : 'PDF gagal dibuka. Coba lagi sebentar lagi.'}</p>
            <button type="button" onClick={() => setPercobaan((n) => n + 1)} className={`mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 font-display text-sm font-bold text-korpri-950 hover:bg-korpri-100 ${FOKUS}`}><Ikon n="ulang" className="h-4 w-4" /> Coba lagi</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Isinya sudah ada di memori setelah PDF terbuka, jadi langsung tersimpan. */
function TombolUnduh({ id, judul }) {
  const { tahap, unduh } = useUnduhPdf(id, judul);
  const label = tahap === 'gagal' ? 'Gagal diunduh, coba lagi' : 'Unduh PDF';
  return (
    <>
      <button type="button" onClick={unduh} className={TOMBOL} aria-label={label} title={label}>
        <Ikon n={IKON_UNDUH[tahap]} className={`h-5 w-5 ${tahap === 'muat' ? 'animate-spin' : ''}`} />
      </button>
      <span role="status" className="sr-only">{KABAR_UNDUH[tahap]}</span>
    </>
  );
}

function Memuat({ unduhan: [ada, total] }) {
  return (
    <div className="pdf-pesan">
      <Ikon n="pemutar" className="h-9 w-9 animate-spin" />
      <p className="mt-3 font-display text-sm font-bold" role="status">Memuat PDF</p>
      <p className="mt-0.5 min-h-5 text-sm tabular-nums text-korpri-200">{ada > 0 && (total > 0 ? `${ukuranMB(ada)} dari ${ukuranMB(total)} MB` : `${ukuranMB(ada)} MB`)}</p>
    </div>
  );
}

/** Pindah halaman dan perbesaran: di HP tegak di bawah PDF, selain itu sebaris dengan judul. */
function Bilah({ st, ke, zoomLebih, zoomPas, onSelesaiKetik }) {
  const { halaman, jumlah, zoom } = st;
  const [ketik, setKetik] = useState(null); // nomor yang sedang diketik
  function pergi() {
    const no = Number.parseInt(ketik, 10);
    if (no > 0) ke(no);
    setKetik(null);
  }
  return (
    <div className="pdf-bilah" role="group" aria-label="Kendali PDF">
      <div className="flex items-center">
        <button type="button" onClick={() => ke(halaman - 1)} disabled={halaman <= 1} className={TOMBOL} aria-label="Halaman sebelumnya" title="Halaman sebelumnya (←)"><Ikon n="chevron" className="h-5 w-5 rotate-180" /></button>
        <form
          className="flex items-center gap-1.5 text-sm tabular-nums text-korpri-100"
          onSubmit={(e) => {
            e.preventDefault();
            onSelesaiKetik(); // fokus pindah → onBlur di bawah
          }}
        >
          <input
            type="text"
            inputMode="numeric"
            enterKeyHint="go"
            value={ketik ?? halaman}
            onFocus={(e) => e.target.select()}
            onChange={(e) => setKetik(e.target.value.replace(/\D/g, '').slice(0, 4))}
            onBlur={pergi}
            aria-label={`Halaman, dari ${jumlah}`}
            className={`h-9 w-12 rounded-lg bg-white/10 text-center text-base font-bold text-white sm:text-sm ${FOKUS}`}
          />
          <span aria-hidden="true" className="whitespace-nowrap">/ {jumlah}</span>
        </form>
        <button type="button" onClick={() => ke(halaman + 1)} disabled={halaman >= jumlah} className={TOMBOL} aria-label="Halaman berikutnya" title="Halaman berikutnya (→)"><Ikon n="chevron" /></button>
      </div>
      <div className="flex items-center">
        <button type="button" onClick={() => zoomLebih(false)} disabled={zoom <= TINGKAT[0]} className={TOMBOL} aria-label="Perkecil" title="Perkecil (−)"><Ikon n="kurang" /></button>
        <button type="button" onClick={zoomPas} disabled={zoom === 1} className={`h-9 w-14 rounded-full max-[23rem]:hidden text-center font-display text-sm font-bold tabular-nums text-white transition-colors hover:bg-white/15 disabled:pointer-events-none ${FOKUS}`} aria-label={`Perbesaran ${Math.round(zoom * 100)} persen, kembalikan ke pas layar`} title="Pas layar (0)">{Math.round(zoom * 100)}%</button>
        <button type="button" onClick={() => zoomLebih(true)} disabled={zoom >= TINGKAT.at(-1)} className={TOMBOL} aria-label="Perbesar" title="Perbesar (+)"><Ikon n="tambah" /></button>
      </div>
    </div>
  );
}
