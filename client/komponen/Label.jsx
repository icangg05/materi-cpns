// Label kecil yang dipakai bersama di beranda, ringkasan subtes, modal kisi-kisi, dan daftar materi.
import { Fragment } from 'react';

/**
 * Pil "Segera hadir": satu tampilan untuk semua yang belum berisi (subtes, poin kisi-kisi, subbab).
 * Teks slate-700 di atas slate-100: 9,3:1.
 */
export function SegeraHadir({ className = '' }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full bg-slate-100 px-2 py-0.5 font-display text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-200 ${className}`}>
      Segera hadir
    </span>
  );
}

/**
 * Rangkaian keterangan "a · b · c". Tiap bagian tidak terpotong di tengah, dan titik pemisahnya ikut
 * bagian sesudahnya, jadi baris tidak pernah berakhir dengan "·" menggantung.
 * @param {{bagian: string[]}} p
 */
export function Rangkai({ bagian }) {
  return bagian.map((b, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="whitespace-nowrap">
        {i > 0 && '· '}
        {b}
      </span>
    </Fragment>
  ));
}
