// Satu akun satu perangkat: bila akun ini masuk di perangkat lain, aplikasi yang masih terbuka di sini
// pindah ke halaman masuk. Dicek saat tab dibuka lagi, saat kembali lewat tombol Kembali (bfcache),
// dan tiap menit selama tab terlihat. Permintaan data yang ditolak (401) juga berakhir di sini.
// Pengecekan yang sama membawa halaman yang sedang dibuka (?hal=), dicatat server sebagai akses
// terakhir pengguna di /info-login; tiap pindah halaman juga langsung dilaporkan.
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * Pindah ke halaman masuk (muat penuh), membawa alasan keluar dan alamat untuk kembali
 * (bawaan: halaman yang sedang tampil).
 */
export function keMasuk(alasan, lanjut = location.pathname + location.search + location.hash) {
  const q = new URLSearchParams();
  if (alasan) q.set('alasan', alasan);
  if (lanjut !== '/') q.set('lanjut', lanjut);
  const s = q.toString();
  location.replace(s ? `/masuk?${s}` : '/masuk');
}

async function cekSesiServer(hal) {
  if (document.hidden) return;
  try {
    const res = await fetch(hal ? `/sesi?hal=${encodeURIComponent(hal)}` : '/sesi', { cache: 'no-store' });
    if (!res.ok) return;
    const { ok, alasan } = await res.json();
    if (!ok) keMasuk(alasan);
  } catch {
    // Jaringan putus: biarkan, dicek lagi nanti
  }
}

/** Pasang pengecekan sesi berkala (halaman yang butuh masuk). */
export function usePantauSesi() {
  const { pathname } = useLocation();
  const hal = useRef(pathname);
  hal.current = pathname;
  // Pindah halaman (dan saat aplikasi dibuka): laporkan halaman baru sekaligus cek sesi
  useEffect(() => {
    cekSesiServer(pathname);
  }, [pathname]);
  useEffect(() => {
    const cek = () => cekSesiServer(hal.current);
    const saatTampil = (e) => e.persisted && cek();
    document.addEventListener('visibilitychange', cek);
    addEventListener('pageshow', saatTampil);
    const t = setInterval(cek, 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', cek);
      removeEventListener('pageshow', saatTampil);
      clearInterval(t);
    };
  }, []);
}
