// Pecahan bersusun di teks materi: {{atas|bawah}}, mis. "x = {{8 × 4|2}}" tampil sebagai 8 × 4 di atas
// garis dan 2 di bawahnya (diminta pengguna 2026-12-18: rumus pembagian "atas bawah" lebih mudah dibaca
// daripada 8 × 4 ÷ 2 atau (T₁ × W₁)/(T₂ × W₂)). Tidak bisa bersarang; pakai di teks blok, bukan di judul.

/** Satu pecahan: grup 1 = pembilang, grup 2 = penyebut. */
export const POLA_PECAHAN = /\{\{([^{}|]+)\|([^{}]+)\}\}/g;

// Suku yang perlu dikurung saat ditulis datar: ada spasi atau operator (mis. "8 × 4" → "(8 × 4)")
const kurung = (s) => (/[\s ×+−\-·]/.test(s.trim()) ? `(${s.trim()})` : s.trim());

/** Teks datar untuk salinan Markdown dan indeks pencarian: {{8 × 4|2}} → (8 × 4)/2. */
export const pecahanDatar = (s) => String(s ?? '').replace(POLA_PECAHAN, (_, a, b) => `${kurung(a)}/${kurung(b)}`);
