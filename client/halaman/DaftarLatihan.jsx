// Mini Tryout satu subtes (/subtes/:id/latihan): keterangan singkat, panel sorotan emas "Fokus utama:
// manajemen waktu" (satu kalimat dengan jatah waktu subtes ini), dan daftar latihan yang tersedia
// (Latihan 1, 2, 3, dan seterusnya, satu per file materi/latihan/<subtes>-<nomor>.json). Rincian
// alokasi waktu SKD tampil di halaman latihannya (LatihanBerwaktu.jsx), jadi tidak diulang di sini.
// Subtes yang belum punya latihan menampilkan "Segera hadir" dan tautan ke subtes yang sudah ada
// latihannya.
import { Link } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { SegeraHadir } from '../komponen/Label.jsx';
import { DaftarLatihanSubtes, SorotanWaktu } from '../komponen/Ujian.jsx';
import { useSubtes } from './Subtes.jsx';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';
import { url } from '../../shared/materi.js';
import { pilihanDurasi } from '../../shared/latihan.js';

export default function DaftarLatihan() {
  const { subtes } = useSubtes();
  const { kisi, latihan } = useAwal();
  useJudul(`Mini Tryout ${subtes.kode} · ${SITUS}`);

  const daftar = latihan?.[subtes.id] || [];
  const ideal = pilihanDurasi(subtes.waktu)[0];
  const lain = kisi.subtes.filter((s) => s.id !== subtes.id && (latihan?.[s.id] || []).length);

  return (
    <>
      <h1 id="judul-tryout" tabIndex={-1} className="text-2xl font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-hidden sm:text-4xl">Mini Tryout {subtes.kode}</h1>
      <p className="mt-2 max-w-baca text-slate-700">
        Latihan {subtes.kode} berwaktu yang dinilai seperti SKD. Skor dan pembahasannya tampil begitu latihan selesai.
      </p>
      <SorotanWaktu
        id="fokus-tryout"
        kelas="my-5 max-w-3xl"
        judul={<>Fokus utama: <mark className="stabilo">manajemen waktu</mark></>}
        teks={ideal
          ? `Biasakan menyelesaikan soal ${subtes.kode} dalam ${ideal} menit, jatah ${subtes.kode} saat ujian.`
          : 'Biasakan menyelesaikan setiap latihan dalam jatah waktunya, seperti saat ujian.'}
      />
      {daftar.length ? (
        <DaftarLatihanSubtes subtes={subtes} daftar={daftar} label={`Latihan ${subtes.kode} yang tersedia`} />
      ) : (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-4 sm:px-5">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-display text-lg font-bold text-slate-900">
            Mini Tryout {subtes.kode} sedang disiapkan <SegeraHadir />
          </p>
          {lain.length > 0 && (
            <>
              <p className="mt-3 text-sm font-semibold text-slate-800">Yang sudah bisa dikerjakan:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {lain.map((s) => (
                  <Link key={s.id} to={url.latihan(s.id)} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-korpri-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-korpri-300">
                    Mini Tryout {s.kode} <Ikon n="panahKanan" className="h-4 w-4 shrink-0" />
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
