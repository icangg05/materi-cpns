// Daftar latihan berwaktu satu subtes (/subtes/:id/latihan): Latihan 1, 2, 3, dan seterusnya, satu
// per file materi/latihan/<subtes>-<nomor>.json. Di bawahnya alokasi waktu SKD yang disarankan,
// supaya jelas dari mana pilihan durasi tiap subtes berasal. Subtes yang belum punya latihan
// menampilkan "Segera hadir" dan tautan ke subtes yang sudah ada latihannya.
import { Link } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { SegeraHadir, Rangkai } from '../komponen/Label.jsx';
import { AlokasiWaktu, ringkasAlokasi } from '../komponen/Ujian.jsx';
import { useSubtes } from './Subtes.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { bacaHasilLatihan } from '../lib/penyimpanan.js';
import { url } from '../../shared/materi.js';
import { rentangDurasi } from '../../shared/latihan.js';

export default function DaftarLatihan() {
  const { subtes } = useSubtes();
  const { kisi, latihan } = useAwal();
  useJudul(`Latihan Berwaktu ${subtes.kode} · ${SITUS}`);

  const daftar = latihan?.[subtes.id] || [];
  const durasi = rentangDurasi(subtes.waktu);
  const alokasi = ringkasAlokasi(kisi);
  const lain = kisi.subtes.filter((s) => s.id !== subtes.id && (latihan?.[s.id] || []).length);

  return (
    <>
      <header className="mb-6">
        <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl" tabIndex={-1}>Latihan Berwaktu {subtes.kode}</h1>
        <p className="mt-2 max-w-baca leading-relaxed text-slate-700">
          Kerjakan satu paket soal {subtes.kode} dengan hitung mundur seperti saat ujian. Skor, kunci, dan pembahasan terbuka setelah latihan diselesaikan.
        </p>
      </header>

      <section aria-labelledby="judul-daftar-latihan">
        <h2 id="judul-daftar-latihan" className="mb-3 flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-korpri-900">
          Pilih latihan
          {daftar.length > 0 && <span className="rounded-full bg-korpri-100 px-2.5 py-0.5 text-sm font-bold tabular-nums text-korpri-800">{daftar.length}</span>}
        </h2>
        {daftar.length ? (
          <ul role="list" className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
            {daftar.map((l) => {
              const hasil = bacaHasilLatihan(subtes.id, l.no, l.nSoal);
              return (
                <li key={l.no}>
                  <Link to={url.latihanNo(subtes.id, l.no)} className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:gap-4 sm:px-5 sm:py-4">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-korpri-700 font-display text-xl font-extrabold tabular-nums text-emas-300" aria-hidden="true">{l.no}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-display text-lg font-bold leading-snug text-slate-900">{l.judul}</span>
                      <span className="block text-sm text-slate-700"><Rangkai bagian={[`${l.nSoal} soal`, durasi].filter(Boolean)} /></span>
                      {l.deskripsi && <span className="mt-1 line-clamp-2 text-sm leading-snug text-slate-600">{l.deskripsi}</span>}
                      {hasil && (
                        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-korpri-50 px-2.5 py-1 font-display text-xs font-bold text-korpri-800 ring-1 ring-inset ring-korpri-200">
                          <Ikon n="cek" className="h-3.5 w-3.5 shrink-0" /> Skor terakhir {hasil.skor} dari {hasil.maks}
                        </span>
                      )}
                    </span>
                    <Ikon n="panahKanan" className="h-5 w-5 shrink-0 text-korpri-700 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 sm:px-5">
            <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-display text-lg font-bold text-slate-900">
              Latihan berwaktu {subtes.kode} sedang disiapkan <SegeraHadir />
            </p>
            <p className="mt-1 text-slate-700">Paket soalnya ditambahkan bertahap{durasi ? `, dengan pilihan durasi ${durasi}` : ''}.</p>
            {lain.length > 0 && (
              <>
                <p className="mt-4 text-sm font-semibold text-slate-800">Latihan yang sudah bisa dikerjakan:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {lain.map((s) => (
                    <Link key={s.id} to={url.latihan(s.id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
                      Latihan berwaktu {s.kode} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
                    </Link>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {alokasi.menit > 0 && (
        <section className="mt-10" aria-labelledby="judul-waktu">
          <h2 id="judul-waktu" className="text-xl font-extrabold tracking-tight text-korpri-900">Manajemen waktu yang baik</h2>
          <p className="mb-4 mt-1 max-w-baca leading-relaxed text-slate-700">
            {alokasi.kalimat} Totalnya {alokasi.menit} menit, sama dengan waktu SKD untuk {alokasi.soal} soal.
            {durasi ? ` Karena itu latihan ${subtes.kode} bisa dikerjakan dalam ${durasi}.` : ''}
          </p>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
            <AlokasiWaktu kisi={kisi} sorot={subtes.id} />
          </div>
        </section>
      )}
    </>
  );
}
