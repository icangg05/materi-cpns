// Rute pembungkus: Kerangka (semua halaman) dan Akar (halaman yang butuh masuk), serta halaman
// 404 dan galat di dalam aplikasi.
import { useEffect, useState } from 'react';
import { Link, Outlet, useNavigation, useRevalidator, useRouteError } from 'react-router';
import { Ikon } from '../komponen/Ikon.jsx';
import { Header, Footer } from '../komponen/Bingkai.jsx';
import { KisiDialog } from '../komponen/KisiDialog.jsx';
import { CariDialog } from '../komponen/CariDialog.jsx';
import { PengelolaGulir } from '../komponen/PengelolaGulir.jsx';
import { SaranPasang } from '../komponen/SaranPasang.jsx';
import { Pemutar } from '../komponen/Pemutar.jsx';
import { PenampilPdf } from '../komponen/PenampilPdf.jsx';
import { usePantauSesi } from '../lib/sesi.js';
import { kirimTertunda } from '../lib/penyimpanan.js';
import { kirimDibaca } from '../lib/dibaca.js';
import { useAwal } from '../data.js';
import { useJudul, SITUS } from '../lib/halaman.js';

/** Bilah tipis di atas layar selama halaman berikutnya dimuat (muncul bila lebih dari 150 ms). */
function BilahMuat() {
  const memuat = useNavigation().state !== 'idle';
  const [tampil, setTampil] = useState(false);
  useEffect(() => {
    if (!memuat) {
      setTampil(false);
      return;
    }
    const t = setTimeout(() => setTampil(true), 150);
    return () => clearTimeout(t);
  }, [memuat]);
  return <div className={`bilah-muat ${tampil ? 'aktif' : ''}`} aria-hidden="true" />;
}

/** Semua halaman aplikasi, termasuk /info-login (butuh masuk, tetapi di luar Akar: tanpa header & data awal). */
export function Kerangka() {
  return (
    <>
      <PengelolaGulir />
      <BilahMuat />
      <Outlet />
    </>
  );
}

/**
 * Riwayat Mini Tryout dan tanda sudah dibaca yang belum sampai di server (dibuat saat offline, atau
 * riwayat lama yang dulu hanya disimpan di perangkat ini): dikirim saat aplikasi dibuka dan setiap
 * kali koneksi kembali. Tidak saat mode pantau (hanya untuk melihat).
 */
function useKirimTertunda() {
  const { pengguna } = useAwal();
  const akun = pengguna.pantau ? '' : pengguna.nama;
  useEffect(() => {
    if (!akun) return;
    const kirim = () => {
      kirimTertunda(akun);
      kirimDibaca();
    };
    kirim();
    addEventListener('online', kirim);
    return () => removeEventListener('online', kirim);
  }, [akun]);
}

/** Halaman yang butuh masuk: data awal sudah dimuat (loader muatAwal), sesi dipantau. */
export function Akar() {
  usePantauSesi();
  useKirimTertunda();
  return (
    <>
      <Outlet />
      <KisiDialog />
      <CariDialog />
      {/* Di sini, bukan di tiap halaman, supaya video dan saran tetap ada saat pindah halaman */}
      <Pemutar />
      <PenampilPdf />
      <SaranPasang />
    </>
  );
}

export function TidakDitemukan() {
  useJudul(`Halaman tidak ditemukan | ${SITUS}`);
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 px-4 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
          <h1 tabIndex={-1} className="text-2xl font-extrabold text-korpri-900 focus:outline-hidden">Halaman tidak ditemukan</h1>
          <p className="mt-2 text-slate-700">Alamat ini tidak ada. Mungkin tautannya salah ketik atau materinya sudah dipindah.</p>
          <Link to="/" className="mt-6 inline-block text-sm font-semibold text-korpri-700 hover:underline">Kembali ke beranda</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

/** Kotak galat saat data gagal dimuat: offline, atau server bermasalah. */
export function KotakGalat() {
  const err = useRouteError();
  const { revalidate, state } = useRevalidator();
  useJudul(`Terjadi kesalahan | ${SITUS}`);
  const offline = Boolean(err?.offline);
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900 sm:p-6" role="alert">
      <h1 tabIndex={-1} className="flex items-center gap-2 text-lg font-bold focus:outline-hidden">
        <Ikon n="penting" className="h-5 w-5 shrink-0" /> {offline ? 'Sedang offline' : 'Materi gagal dimuat'}
      </h1>
      <p className="mt-1">{offline ? 'Materi diambil langsung dari server, jadi perlu koneksi internet. Periksa sinyal atau Wi-Fi, lalu coba lagi.' : err?.message || 'Terjadi kesalahan. Coba lagi sebentar lagi.'}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={revalidate} disabled={state === 'loading'} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-red-700 px-4 py-2 font-display text-sm font-bold text-white transition hover:bg-red-800 focus:outline-hidden focus-visible:ring-4 focus-visible:ring-red-300 disabled:opacity-60">
          <Ikon n="ulang" className="h-4 w-4" /> Coba lagi
        </button>
        <a href="/" className="inline-flex min-h-[44px] items-center rounded-full px-3 text-sm font-semibold text-red-800 underline-offset-4 hover:underline">Ke beranda</a>
      </div>
      {err?.detail && (
        <details className="mt-4 text-sm text-red-800">
          <summary className="cursor-pointer font-semibold">Detail teknis</summary>
          <p className="mt-1 break-words">{err.detail}</p>
        </details>
      )}
    </div>
  );
}

/** Galat di rute akar (data awal gagal dimuat): satu kotak di tengah layar. */
export function GalatAkar() {
  return (
    <main className="min-h-screen px-4 py-10 sm:px-6 sm:py-16">
      <KotakGalat />
    </main>
  );
}
