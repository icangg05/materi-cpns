// Notasi matematika di teks materi (diminta pengguna 2026-12-20, menggantikan pecahan {{atas|bawah}}):
// rumus ditulis LaTeX di antara tanda dolar, mis. "jadi $x = \frac{30 \times 25}{25} = 30$ hari", dan
// dirender KaTeX di browser (client/lib/matematika.js). Blok `rumus` berisi LaTeX saja, tanpa dolar.
// Di JSON, garis miring terbalik LaTeX ditulis ganda: "$\\frac{1}{4}$".
//
// Berkas ini dipakai bersama: server (indeks pencarian) dan klien (teks cadangan sebelum KaTeX dimuat).

/** Satu rumus di dalam kalimat: grup 1 = LaTeX-nya. Tidak boleh melintasi baris. */
export const POLA_RUMUS = /\$([^$\n]+)\$/g;

/** Apakah teks (atau data apa pun, mis. isi subbab) memuat rumus. */
export const adaRumus = (x) => (typeof x === 'string' ? x : JSON.stringify(x ?? '')).includes('$');

const SIMBOL = {
  times: '×', div: '÷', cdot: '·', pm: '±', mp: '∓', approx: '≈', neq: '≠', ne: '≠', equiv: '≡', le: '≤', leq: '≤', ge: '≥', geq: '≥',
  rightarrow: '→', to: '→', Rightarrow: '⇒', leftrightarrow: '↔', lor: '∨', land: '∧', sim: '~', neg: '¬', square: '□', ldots: '…', dots: '…',
  cdots: '⋯', circ: '°', degree: '°', pi: 'π', infty: '∞', '%': '%', ',': ' ', ';': ' ', quad: ' ', qquad: ' ', '!': '', ' ': ' ',
};
const ANGKA_ATAS = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', n: 'ⁿ', '-': '⁻' };
const ANGKA_BAWAH = { 0: '₀', 1: '₁', 2: '₂', 3: '₃', 4: '₄', 5: '₅', 6: '₆', 7: '₇', 8: '₈', 9: '₉', m: 'ₘ', k: 'ₖ', n: 'ₙ', i: 'ᵢ' };

// Suku yang perlu dikurung saat ditulis datar: ada spasi atau operator (mis. "8 × 4" → "(8 × 4)")
const kurung = (s) => (/[\s×+−\-·÷]/.test(s.trim()) ? `(${s.trim()})` : s.trim());
const kecil = (peta, s) => ([...s].every((c) => peta[c]) ? [...s].map((c) => peta[c]).join('') : null);

/** Isi kurung kurawal pertama mulai dari indeks `i` (yang menunjuk "{"): [isi, indeks sesudah "}"]. */
function kurawal(s, i) {
  if (s[i] !== '{') return [s[i] ?? '', i + 1];
  let d = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '{') d++;
    else if (s[j] === '}' && --d === 0) return [s.slice(i + 1, j), j + 1];
  }
  return [s.slice(i + 1), s.length];
}

/**
 * LaTeX → teks datar yang masih terbaca, untuk indeks pencarian, judul tab, dan tampilan cadangan:
 * \frac{8 \times 4}{2} → (8 × 4)/2, U_7 → U₇, r^3 → r³, 0{,}5 → 0,5.
 */
export function texDatar(tex) {
  const s = String(tex ?? '');
  let out = '';
  for (let i = 0; i < s.length; ) {
    const c = s[i];
    if (c === '\\') {
      const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i));
      const nama = m[1];
      i += m[0].length;
      if (/^[dt]?frac$/.test(nama)) {
        while (s[i] === ' ') i++;
        const [a, j] = kurawal(s, i);
        let k = j;
        while (s[k] === ' ') k++;
        const [b, l] = kurawal(s, k);
        // Bilangan campuran 1\frac{1}{2} → "1 1/2"
        out += `${/\d$/.test(out) ? ' ' : ''}${kurung(texDatar(a))}/${kurung(texDatar(b))}`;
        i = l;
      } else if (['text', 'mathrm', 'mathbf', 'boldsymbol', 'textbf', 'mathit', 'operatorname'].includes(nama)) {
        while (s[i] === ' ') i++;
        const [a, j] = kurawal(s, i);
        out += nama === 'text' ? a : texDatar(a);
        i = j;
      } else if (nama === 'sqrt') {
        const [a, j] = kurawal(s, i);
        out += `√${kurung(texDatar(a))}`;
        i = j;
      } else if (nama === 'not') {
        // \not\equiv → ≢
        const m2 = /^\\([A-Za-z]+)/.exec(s.slice(i));
        if (m2?.[1] === 'equiv') { out += '≢'; i += m2[0].length; }
      } else if (['left', 'right', 'displaystyle', 'textstyle'].includes(nama)) {
        // abaikan
      } else out += SIMBOL[nama] ?? nama;
    } else if (c === '^' || c === '_') {
      const [a, j] = kurawal(s, i + 1);
      const isi = texDatar(a);
      out += kecil(c === '^' ? ANGKA_ATAS : ANGKA_BAWAH, isi) ?? `${c}${kurung(isi)}`;
      i = j;
    } else if (c === '{' || c === '}') {
      i++;
    } else if (c === '-') {
      out += '−';
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** Teks materi dengan rumus $…$ ditulis datar (indeks pencarian). */
export const teksDatar = (s) => String(s ?? '').replace(POLA_RUMUS, (_, tex) => texDatar(tex));
