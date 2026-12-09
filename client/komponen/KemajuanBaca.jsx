// Garis kemajuan baca di tepi atas layar (halaman subbab, diminta pengguna 2026-12-10): makin jauh
// halaman digulir, makin panjang garisnya; penuh begitu ujung artikel (kartu Sebelumnya/Berikutnya)
// terlihat. Lebarnya diubah langsung lewat variabel CSS, bukan state React, supaya menggulir tidak
// merender ulang halaman. Hanya penanda visual (aria-hidden): teks kemajuan untuk pembaca layar ada di
// panel Isi halaman ("Sampai bagian 3 dari 7").
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Seberapa jauh artikel sudah digulir, 0–1; 1 bila ujung bawahnya sudah terlihat di atas bar bawah HP. */
function hitungKemajuan(el) {
  const akar = document.documentElement;
  // Di HP bawah layar tertutup bar navigasi: tingginya = scroll-padding-bottom (di layar lebar "auto" → 0)
  const tertutup = parseFloat(getComputedStyle(akar).scrollPaddingBottom) || 0;
  const ujung = el.getBoundingClientRect().bottom + scrollY - (innerHeight - tertutup);
  const jarak = Math.min(ujung, akar.scrollHeight - innerHeight);
  return jarak > 0 ? Math.min(1, Math.max(0, scrollY / jarak)) : 1;
}

/** @param {{artikel: {current: HTMLElement | null}}} p */
export function KemajuanBaca({ artikel }) {
  const garis = useRef(null);

  useEffect(() => {
    const el = artikel.current;
    if (!el) return;
    let jadwal = 0;
    const perbarui = () => {
      jadwal = 0;
      garis.current?.style.setProperty('--kemajuan', hitungKemajuan(el).toFixed(4));
    };
    const minta = () => {
      if (!jadwal) jadwal = requestAnimationFrame(perbarui);
    };
    perbarui();
    addEventListener('scroll', minta, { passive: true });
    addEventListener('resize', minta);
    // Tinggi artikel berubah saat pembahasan soal dibuka, gambar termuat, atau ukuran teks diganti
    const amati = new ResizeObserver(minta);
    amati.observe(el);
    return () => {
      removeEventListener('scroll', minta);
      removeEventListener('resize', minta);
      amati.disconnect();
      cancelAnimationFrame(jadwal);
    };
  }, [artikel]);

  // Ke body: position fixed tidak boleh terkurung induk yang punya transform
  return createPortal(<div ref={garis} className="kemajuan-baca no-print" aria-hidden="true" />, document.body);
}
