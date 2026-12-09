// Watermark mode pantau: tulisan miring berulang di seluruh layar, di atas semua isi tetapi tembus
// klik, supaya tangkapan layar mana pun jelas berasal dari mode pantau. Pembaca layar mendapat
// keterangannya dari menu akun, jadi lapisan ini aria-hidden.
import { useAwal } from '../data.js';

const JUMLAH = 60;

export function TandaPantau() {
  const { pengguna } = useAwal();
  if (!pengguna.pantau) return null;
  const teks = `Mode pantau · ${pengguna.nama}`;
  return (
    <div className="teks-bawaan pointer-events-none fixed inset-0 z-[70] select-none overflow-hidden print:hidden" aria-hidden="true">
      <div className="absolute left-1/2 top-1/2 flex w-[180vmax] -translate-x-1/2 -translate-y-1/2 -rotate-[24deg] flex-wrap justify-center gap-x-16 gap-y-20">
        {Array.from({ length: JUMLAH }, (_, i) => (
          <span key={i} className="whitespace-nowrap font-display text-xl font-extrabold uppercase tracking-wider text-red-600/[0.13]">{teks}</span>
        ))}
      </div>
    </div>
  );
}
