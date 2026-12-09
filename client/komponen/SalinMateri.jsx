// Tombol "Salin materi" di judul subbab: isi subbab (materi, referensi, latihan soal beserta kunci dan
// pembahasan) disalin sebagai teks Markdown (lib/markdown.js), untuk ditempel ke model AI saat ada
// yang kurang jelas. Tombol kecil di sebelahnya mengunduh isi yang sama sebagai file .md. Teksnya
// baru disusun saat tombol ditekan. Tidak ikut dicetak.
import { useEffect, useRef, useState } from 'react';
import { Ikon } from './Ikon.jsx';

const LABEL = { '': 'Salin materi', tersalin: 'Tersalin', gagal: 'Gagal disalin' };
const UMUM = { '': '', tersalin: 'Materi tersalin sebagai teks Markdown.', gagal: 'Materi gagal disalin. Coba tombol unduh file .md.' };

async function salinTeks(teks) {
  try {
    await navigator.clipboard.writeText(teks);
    return true;
  } catch {
    // Clipboard API tidak ada atau ditolak browser: cara lama lewat textarea tersembunyi
  }
  const fokus = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = teks;
  ta.readOnly = true;
  ta.className = 'fixed left-0 top-0 opacity-0';
  document.body.append(ta);
  ta.select();
  ta.setSelectionRange(0, teks.length);
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  ta.remove();
  fokus?.focus?.({ preventScroll: true });
  return ok;
}

function unduhTeks(teks, nama) {
  const alamat = URL.createObjectURL(new Blob([teks], { type: 'text/markdown;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = alamat;
  a.download = nama;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(alamat), 10_000);
}

/** `buatTeks()` = isi Markdown; `namaFile` = nama file unduhan (mis. "twk-pancasila-sila-1.md"). */
export function SalinMateri({ buatTeks, namaFile }) {
  const [status, setStatus] = useState('');
  const jeda = useRef(0);
  useEffect(() => () => clearTimeout(jeda.current), []);

  const salin = async () => {
    const ok = await salinTeks(buatTeks());
    setStatus(ok ? 'tersalin' : 'gagal');
    clearTimeout(jeda.current);
    jeda.current = setTimeout(() => setStatus(''), 2500);
  };

  const fokus = 'focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400';
  return (
    <span className="no-print inline-flex min-h-[44px] items-stretch rounded-full bg-white shadow-xs ring-1 ring-slate-300">
      <button
        type="button"
        onClick={salin}
        title="Salin isi halaman ini (materi, referensi, latihan soal & pembahasan) sebagai teks Markdown, untuk ditanyakan ke AI"
        className={`inline-flex items-center gap-1.5 rounded-l-full py-1 pl-3 pr-2.5 text-sm font-semibold transition hover:bg-slate-50 ${fokus} ${status === 'gagal' ? 'text-red-700' : 'text-slate-700'}`}
      >
        <Ikon n={status === 'tersalin' ? 'cek' : 'salin'} className={`h-4 w-4 shrink-0 ${status === 'tersalin' ? 'text-green-700' : status === 'gagal' ? 'text-red-700' : 'text-korpri-700'}`} />
        {/* Semua label ditumpuk di sel yang sama: lebar tombol tetap, chip di sebelahnya tidak bergeser */}
        <span className="grid">
          {Object.entries(LABEL).map(([k, teks]) => (
            <span key={k} className={`col-start-1 row-start-1 ${k === status ? '' : 'invisible'}`}>{teks}</span>
          ))}
        </span>
      </button>
      <span className="my-2.5 w-px bg-slate-200" aria-hidden="true" />
      <button
        type="button"
        onClick={() => unduhTeks(buatTeks(), namaFile)}
        aria-label="Unduh materi sebagai file .md"
        title="Unduh sebagai file .md"
        className={`grid w-11 place-items-center rounded-r-full text-korpri-700 transition hover:bg-slate-50 ${fokus}`}
      >
        <Ikon n="unduh" className="h-4 w-4" />
      </button>
      <span className="sr-only" aria-live="polite">{UMUM[status]}</span>
    </span>
  );
}
