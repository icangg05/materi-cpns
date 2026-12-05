// Satu akun satu perangkat: bila akun ini masuk di perangkat lain, aplikasi yang masih terbuka di sini
// pindah ke halaman masuk. Dicek saat tab dibuka lagi, saat kembali lewat tombol Kembali (bfcache),
// dan tiap menit selama tab terlihat. Permintaan data yang ditolak (401) juga berakhir di sini.
import { useEffect } from 'react';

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

async function cekSesiServer() {
  if (document.hidden) return;
  try {
    const res = await fetch('/sesi', { cache: 'no-store' });
    if (!res.ok) return;
    const { ok, alasan } = await res.json();
    if (!ok) keMasuk(alasan);
  } catch {
    // Jaringan putus: biarkan, dicek lagi nanti
  }
}

/** Pasang pengecekan sesi berkala (halaman yang butuh masuk). */
export function usePantauSesi() {
  useEffect(() => {
    const saatTampil = (e) => e.persisted && cekSesiServer();
    document.addEventListener('visibilitychange', cekSesiServer);
    addEventListener('pageshow', saatTampil);
    const t = setInterval(cekSesiServer, 60 * 1000);
    return () => {
      document.removeEventListener('visibilitychange', cekSesiServer);
      removeEventListener('pageshow', saatTampil);
      clearInterval(t);
    };
  }, []);
}
