// Posisi gulir halaman saat berpindah alamat (pengganti perilaku bawaan browser saat halaman dimuat ulang):
// - halaman baru → mulai dari atas, atau langsung ke #bagian bila alamatnya membawa hash;
// - Kembali/Maju → posisi terakhir halaman itu dipulihkan (juga setelah muat ulang, lewat sessionStorage);
// - pindah bagian di halaman yang sama (#latihan, panel Isi halaman) → digulir halus;
// - hanya state riwayat yang berubah (dialog dibuka/ditutup) → tidak digulir sama sekali.
// Setelah pindah halaman, fokus dipindah ke judul halaman agar pembaca layar mengumumkannya.
import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import { bacaSesi, tulisSesi, kurangiGerak } from '../lib/penyimpanan.js';

const KUNCI = 'cpns2026.gulir';

/** Sorot poin/bab ringkasan yang dituju (#poin-<id>, #bab-<id>). :target tidak berlaku untuk alamat dari history.pushState. */
function sorot(el) {
  if (!el.classList.contains('kartu-sorot')) return;
  el.classList.remove('disorot');
  void el.offsetWidth; // mulai ulang animasinya
  el.classList.add('disorot');
  setTimeout(() => el.classList.remove('disorot'), 1700);
}

export function PengelolaGulir() {
  const location = useLocation();
  const jenis = useNavigationType();
  const lalu = useRef(null);
  const kunciKini = useRef(location.key);
  const posisi = useRef(null);
  if (!posisi.current) posisi.current = new Map(Object.entries(bacaSesi(KUNCI)));

  useEffect(() => {
    window.history.scrollRestoration = 'manual';
    let antre = 0;
    const saatGulir = () => {
      if (antre) return;
      antre = requestAnimationFrame(() => {
        antre = 0;
        posisi.current.set(kunciKini.current, window.scrollY);
      });
    };
    // 50 entri terakhir cukup; sessionStorage hanya ditulis saat tab disembunyikan/ditutup
    const simpan = () => tulisSesi(KUNCI, Object.fromEntries([...posisi.current].slice(-50)));
    addEventListener('scroll', saatGulir, { passive: true });
    addEventListener('pagehide', simpan);
    document.addEventListener('visibilitychange', simpan);
    return () => {
      removeEventListener('scroll', saatGulir);
      removeEventListener('pagehide', simpan);
      document.removeEventListener('visibilitychange', simpan);
    };
  }, []);

  useLayoutEffect(() => {
    const sebelum = lalu.current;
    lalu.current = location;
    kunciKini.current = location.key;
    const halamanSama = sebelum && sebelum.pathname === location.pathname && sebelum.search === location.search;
    if (halamanSama && sebelum.hash === location.hash) return; // hanya state riwayat (dialog)

    // Kunci "default" = entri tanpa state (alamat diketik/dibuka dari luar): tidak punya posisi tersimpan
    const tersimpan = location.key !== 'default' ? posisi.current.get(location.key) : undefined;
    if (jenis === 'POP' && typeof tersimpan === 'number') {
      window.scrollTo({ top: tersimpan, behavior: 'instant' });
    } else {
      let el = null;
      if (location.hash) {
        try {
          el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
        } catch {
          el = null;
        }
      }
      if (el) {
        el.scrollIntoView({ block: 'start', behavior: halamanSama && !kurangiGerak.matches ? 'smooth' : 'instant' });
        if (el.hasAttribute('tabindex')) el.focus({ preventScroll: true });
        sorot(el);
        return;
      }
      if (!halamanSama) window.scrollTo({ top: 0, behavior: 'instant' });
    }
    // Pindah halaman (bukan muat pertama): fokus ke judul halaman baru
    if (sebelum && !halamanSama) document.querySelector('main h1[tabindex]')?.focus({ preventScroll: true });
  }, [location, jenis]);

  return null;
}
