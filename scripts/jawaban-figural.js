// Membuat SVG gambar jawaban soal figural TIU (dipakai di pembahasan) di
// materi/gambar/figural/jawab-*.svg. Jalankan: node scripts/jawaban-figural.js [nama ...]
//
// Isi tiap kotak diambil dari gambar soalnya sendiri (soal-*.svg, hasil scripts/jiplak-figural.py)
// menurut letak kotak di scripts/jawaban-figural.json: {"soal-…": {"1": [x, y, lebar, tinggi], …,
// "A": […]}}. Jadi jalankan ulang skrip ini setelah gambar soal dijiplak ulang. Yang ditambahkan di
// sini: susunan kotak, aturan (teks oranye/biru), penanda elemen, dan bingkai hijau pada jawaban.
//
// Koordinat penanda di dalam kotak: 0–100 dari kiri ke kanan dan dari atas ke bawah.
// Skrip mencetak `lebar×tinggi` tiap file untuk `width`/`height` di materi/tiu.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'materi', 'gambar', 'figural');
const SEL = JSON.parse(readFileSync(join(ROOT, 'scripts', 'jawaban-figural.json'), 'utf8'));

const TINTA = '#111827';
const ORANYE = '#c2410c';
const BIRU = '#1d4ed8';
const UNGU = '#9333ea';
const TOSKA = '#0f766e';
const HIJAU = '#15803d';
const ABU = '#6b7280';
const FONT = 'Arial, Helvetica, sans-serif';
const LEBAR = 576;
const TEPI = 12;
const r1 = (n) => Math.round(n * 10) / 10;

// ── Isi kotak dari gambar soal ──────────────────────────────────────────────

const soalTerbaca = new Map();
/** Kontur hitam (dan isian abu-abu) satu gambar soal beserta kotak pembatasnya, dan elemen lain (kisi). */
function bacaSoal(nama) {
  if (soalTerbaca.has(nama)) return soalTerbaca.get(nama);
  const svg = readFileSync(join(DIR, `${nama}.svg`), 'utf8');
  const kontur = [...svg.matchAll(/<path fill="(#[0-9a-f]+)"[^>]* d="([^"]+)"/g)].flatMap(([, warna, d]) => d.split('Z').filter(Boolean).map((s) => {
    const n = s.match(/-?\d+(?:\.\d+)?/g).map(Number);
    const xs = n.filter((_, i) => i % 2 === 0);
    const ys = n.filter((_, i) => i % 2 === 1);
    return { warna, d: `${s}Z`, x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }));
  const lain = [...svg.matchAll(/<path fill="none"[^>]*\/>/g)].map((m) => m[0]).join('');
  const hasil = { kontur, lain };
  soalTerbaca.set(nama, hasil);
  return hasil;
}

/**
 * Isi satu kotak soal. `atas`: penanda (SVG, koordinat 0–100) di atas gambarnya; `ubah`: transform
 * SVG untuk isi kotak (koordinat 0–100). `sisip`: bagian tepi yang dibuang (bekas garis kotak), persen.
 */
function sel(nama, id, atas = '', { ubah = '', sisip = 1.5 } = {}) {
  const [x, y, w, h] = SEL[nama][id];
  const { kontur, lain } = bacaSoal(nama);
  const masuk = kontur.filter((k) => k.x1 > x && k.x0 < x + w && k.y1 > y && k.y0 < y + h);
  // Urutan warna mengikuti gambar soal: isian abu-abu dulu, garis hitam di atasnya
  const jalur = [...new Set(masuk.map((k) => k.warna))].map((warna) => `<path fill="${warna}" fill-rule="evenodd" d="${masuk.filter((k) => k.warna === warna).map((k) => k.d).join('')}"/>`).join('');
  const t = (100 * h) / w;
  const isi = `<g transform="scale(${r1((100 / w) * 1e4) / 1e4}) translate(${-x} ${-y})">${lain}${jalur}</g>`;
  return { tinggi: t, sisip, svg: (ubah ? `<g transform="${ubah}">${isi}</g>` : isi) + (atas && `<g transform="scale(1 ${r1(t) / 100})">${atas}</g>`) };
}
/** Kotak yang digambar sendiri. */
const gambarSel = (svg) => ({ tinggi: 100, sisip: 0, svg });

// ── Penanda di dalam kotak ──────────────────────────────────────────────────

const lingkar = (warna, x, y, rx, ry = rx) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="none" stroke="${warna}" stroke-width="2.4"/>`;
const bingkai = (warna, x0, y0, x1, y1) => `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="#fff" stroke-width="6"/><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="none" stroke="${warna}" stroke-width="3.6"/>`;
const coret = (x, y, r = 9) => `<path d="M${x - r} ${y - r}L${x + r} ${y + r}M${x - r} ${y + r}L${x + r} ${y - r}" stroke="#dc2626" stroke-width="3.5" stroke-linecap="round"/>`;
const goresan = (d, warna = ORANYE, w = 3, tambahan = '') => `<path d="${d}" fill="none" stroke="${warna}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${tambahan}/>`;
const jalan = (d, warna = ORANYE) => goresan(d, warna, 3, 'marker-end="url(#j)"');

// ── Tata letak ──────────────────────────────────────────────────────────────

const teksDi = (x, y, t, { ukuran = 20, warna = TINTA } = {}) => `<text x="${r1(x)}" y="${r1(y)}" text-anchor="middle" font-family="${FONT}" font-size="${ukuran}" font-weight="700" fill="${warna}">${String(t).replaceAll('&', '&amp;')}</text>`;
const ujung = (id, warna, u) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${u}" markerHeight="${u}" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${warna}"/></marker>`;
const DEFS = `<defs>${ujung('p', ORANYE, 5)}${ujung('j', ORANYE, 4)}</defs>`;

/** Satu kotak selebar `b` setinggi `t`; isinya dibentangkan (beda perbandingan antarkotak soal kecil). */
function kotak(x, y, b, t, isi, jawaban = false, tepi = '') {
  const s = isi.sisip;
  return `<svg x="${r1(x)}" y="${r1(y)}" width="${b}" height="${r1(t)}" viewBox="${s} ${r1((s * isi.tinggi) / 100)} ${100 - 2 * s} ${r1(isi.tinggi * (1 - s / 50))}" preserveAspectRatio="none" overflow="hidden">${isi.svg}</svg>`
    + `<rect x="${r1(x)}" y="${r1(y)}" width="${b}" height="${r1(t)}" fill="none" stroke="${jawaban ? HIJAU : tepi || TINTA}" stroke-width="${jawaban || tepi ? 6 : 2.5}"/>`;
}

const bungkus = (tinggi, s) => ({
  lebar: LEBAR,
  tinggi: Math.round(tinggi),
  svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${LEBAR}" height="${Math.round(tinggi)}" viewBox="0 0 ${LEBAR} ${Math.round(tinggi)}"><rect width="${LEBAR}" height="${Math.round(tinggi)}" fill="#fff"/>${s.includes('url(#') ? DEFS : ''}${s}</svg>\n`,
});
const barisTeks = (t) => String(t || '').split('\n').filter(Boolean);
const labelKotak = (cx, y, l) => (l.startsWith('Jawaban') ? teksDi(cx, y, l, { ukuran: 21, warna: HIJAU }) : teksDi(cx, y, l, { ukuran: 18 }));

/**
 * Analogi: dua baris dengan aturan yang sama. `baris`: [[isi, isi], [isi, jawaban]] (boleh tiga isi
 * per baris); `labels` sebentuk; `teks`/`bawah`: aturan di atas (oranye) dan di bawah (biru) panah,
 * '\n' untuk ganti baris; untuk tiga kotak per baris berupa array per panah.
 */
function analogi(baris, labels, { teks = '', bawah = '', ukuranTeks = 19 } = {}) {
  const n = baris[0].length;
  const b = n === 2 ? 174 : 130;
  const sela = n === 2 ? 168 : 80;
  const x0 = (LEBAR - n * b - (n - 1) * sela) / 2;
  let y = TEPI;
  let s = '';
  baris.forEach((isi, r) => {
    const t = (b * isi[0].tinggi) / 100;
    isi.forEach((k, i) => {
      const x = x0 + i * (b + sela);
      const jwb = labels[r][i].startsWith('Jawaban');
      s += kotak(x, y, b, t, k, jwb) + labelKotak(x + b / 2, y + t + 26, labels[r][i]);
      if (i < n - 1) {
        const cx = x + b + sela / 2;
        const atas = barisTeks([teks].flat()[i]);
        const bwh = barisTeks([bawah].flat()[i]);
        const lh = ukuranTeks + 4;
        // Panah di tengah; bergeser sedikit bila teksnya hanya di satu sisi
        const yp = y + t / 2 + ((atas.length - bwh.length) * lh) / 3;
        s += `<line x1="${r1(x + b + 10)}" y1="${r1(yp)}" x2="${r1(x + b + sela - 12)}" y2="${r1(yp)}" stroke="${ORANYE}" stroke-width="3" marker-end="url(#p)"/>`;
        atas.forEach((l, j) => { s += teksDi(cx, yp - 13 - (atas.length - 1 - j) * lh, l, { ukuran: ukuranTeks, warna: ORANYE }); });
        bwh.forEach((l, j) => { s += teksDi(cx, yp + 27 + j * lh, l, { ukuran: ukuranTeks, warna: BIRU }); });
      }
    });
    y += t + 46;
  });
  return bungkus(y, s);
}

/**
 * Deret kotak, beberapa kolom per baris. `butir`: [{isi, label, ket: [teks, …]}]; `ket` = keterangan
 * di bawah label (baris pertama oranye, kedua biru). Label berawalan "Jawaban" → bingkai hijau.
 */
function deret(butir, { kolom = 3, panah = true } = {}) {
  const sela = kolom === 4 ? 22 : 30;
  const b = Math.floor((LEBAR - 2 * TEPI - (kolom - 1) * sela) / kolom);
  const x0 = (LEBAR - kolom * b - (kolom - 1) * sela) / 2;
  const t = (b * butir[0].isi.tinggi) / 100;
  let s = '';
  let y = TEPI;
  for (let m = 0; m < butir.length; m += kolom) {
    const potong = butir.slice(m, m + kolom);
    const ketMaks = Math.max(...potong.map((k) => (k.ket || []).length));
    potong.forEach((k, i) => {
      const x = x0 + i * (b + sela);
      const jwb = k.label.startsWith('Jawaban');
      s += kotak(x, y, b, t, k.isi, jwb) + labelKotak(x + b / 2, y + t + 25, k.label);
      (k.ket || []).forEach((l, j) => { s += teksDi(x + b / 2, y + t + 49 + j * 23, l, { ukuran: 19, warna: [ORANYE, BIRU][j] }); });
      if (panah && m + i < butir.length - 1 && i < kolom - 1) {
        const cx = x + b + sela / 2;
        const cy = y + t / 2;
        s += goresan(`M${r1(cx - 4)} ${r1(cy - 8)}L${r1(cx + 4)} ${r1(cy)}L${r1(cx - 4)} ${r1(cy + 8)}`, ORANYE, 3.5);
      }
    });
    y += t + 44 + ketMaks * 23;
  }
  return bungkus(y, s);
}

// Susunan yang paling sering: (1) → (2), lalu (3) → jawaban
const susun = (nama, kunci, p, opsi = {}) => analogi(
  [[sel(nama, '1', p[0]), sel(nama, '2', p[1])], [sel(nama, '3', p[2]), sel(nama, kunci, p[3])]],
  [['(1)', '(2)'], ['(3)', `Jawaban ${kunci}`]],
  opsi,
);
/** Deret soal: `ket[i]` keterangan kotak ke-i, `p[i]` penandanya. `tanya` = kotak yang ditanyakan (1…). */
function urut(nama, kunci, banyak, tanya, { ket = [], p = [], kolom = 3, panah = true } = {}) {
  const butir = [];
  for (let i = 1; i <= banyak; i++) {
    const jwb = i === tanya;
    butir.push({
      isi: sel(nama, jwb ? kunci : String(i), p[i - 1] || ''),
      label: jwb ? `Jawaban ${kunci}` : `(${i})`,
      ket: ket[i - 1] ? [ket[i - 1]].flat() : [],
    });
  }
  return deret(butir, { kolom, panah });
}

/** Baris-baris aturan berwarna di atas gambar: [[warna, teks], …]. */
function aturan(daftar, y) {
  let s = '';
  daftar.forEach(([warna, t], i) => { s += teksDi(LEBAR / 2, y + 18 + i * 26, t, { ukuran: 19, warna }); });
  return [s, y + daftar.length * 26 + 8];
}

/**
 * Matriks 3×3 yang sudah lengkap. `kunci`: opsi yang mengisi tanda tanya di kotak `tanya`
 * ("baris-kolom", misalnya '33'), atau {'22': 'D1', '32': 'D2'} bila ada dua tanda tanya.
 * `atas`: aturan di atas kisi; `tanda`: simbol di sela kolom; `p`: penanda per kotak; `ket`:
 * keterangan di bawah kotak (warna `warnaKet`); `tepi`: warna bingkai per kotak.
 */
function matriks(nama, kunci, { tanya = '33', atas = [], tanda = ['→', '→'], p = {}, ket = {}, warnaKet = ORANYE, tepi = {} } = {}) {
  const isiTanya = typeof kunci === 'string' ? { [tanya]: kunci } : kunci;
  const b = 148;
  const sela = 44;
  const x0 = (LEBAR - 3 * b - 2 * sela) / 2;
  let [s, y] = aturan(atas, TEPI - 4);
  const t = (b * sel(nama, '11').tinggi) / 100;
  for (let r = 1; r <= 3; r++) {
    let adaKet = false;
    for (let k = 1; k <= 3; k++) {
      const id = `${r}${k}`;
      const jwb = isiTanya[id];
      const x = x0 + (k - 1) * (b + sela);
      s += kotak(x, y, b, t, sel(nama, jwb || id, p[id] || ''), !!jwb, tepi[id]);
      if (jwb || ket[id]) adaKet = true;
      // Nilai kotak jawaban ikut ditulis: "Jawaban A: 5" atau "Jawaban B (depan)"
      const nilai = ket[id] && (/^[\d-]+$/.test(ket[id]) ? `: ${ket[id]}` : ` (${ket[id]})`);
      if (jwb) s += teksDi(x + b / 2, y + t + 23, `Jawaban ${jwb[0]}${nilai || ''}`, { ukuran: String(nilai || '').length > 6 ? 17 : 19, warna: HIJAU });
      else if (ket[id]) s += teksDi(x + b / 2, y + t + 23, ket[id], { ukuran: 18, warna: warnaKet });
      if (k < 3 && tanda[k - 1]) s += teksDi(x + b + sela / 2, y + t / 2 + 10, tanda[k - 1], { ukuran: 30, warna: ORANYE });
    }
    y += t + (adaKet ? 36 : 14);
  }
  return bungkus(y, s);
}

/**
 * Pola diagonal: matriks kecil dengan kotak sekelompok berbingkai oranye, lalu ketiga kotak itu
 * dideretkan besar-besar dengan `teks` di atas panahnya. `grup`: tiga id kotak, yang terakhir kunci.
 */
function diagonal(nama, kunci, grup, { atas = [], teks = '', p = [] } = {}) {
  const kecil = 92;
  let [s, y] = aturan(atas, TEPI - 4);
  const x0 = (LEBAR - 3 * kecil) / 2;
  const tepi = [];
  for (let r = 1; r <= 3; r++) {
    for (let k = 1; k <= 3; k++) {
      const id = `${r}${k}`;
      const [x, yk] = [x0 + (k - 1) * kecil, y + (r - 1) * kecil];
      const g = kotak(x, yk, kecil, kecil, sel(nama, id === grup[2] ? kunci : id), id === grup[2], grup.includes(id) ? ORANYE : '');
      if (grup.includes(id)) tepi.push(g); else s += g;
    }
  }
  s += tepi.join('');
  y += 3 * kecil + 24;
  const b = 136;
  const sela = 66;
  const x1 = (LEBAR - 3 * b - 2 * sela) / 2;
  grup.forEach((id, i) => {
    const x = x1 + i * (b + sela);
    const jwb = i === 2;
    s += kotak(x, y, b, b, sel(nama, jwb ? kunci : id, p[i] || ''), jwb, ORANYE);
    s += jwb ? labelKotak(x + b / 2, y + b + 26, `Jawaban ${kunci}`) : teksDi(x + b / 2, y + b + 25, `baris ${id[0]}`, { ukuran: 18 });
    if (!jwb) {
      s += `<line x1="${r1(x + b + 10)}" y1="${r1(y + b / 2)}" x2="${r1(x + b + sela - 12)}" y2="${r1(y + b / 2)}" stroke="${ORANYE}" stroke-width="3" marker-end="url(#p)"/>`;
      s += teksDi(x + b + sela / 2, y + b / 2 - 13, teks, { ukuran: 19, warna: ORANYE });
    }
  });
  return bungkus(y + b + 40, s);
}

const O = (...a) => lingkar(ORANYE, ...a);
const B = (...a) => lingkar(BIRU, ...a);
const gambar = {};

// ── Analogi gambar ──────────────────────────────────────────────────────────

// 25: bentuk dibelah tegak, belahan kiri (biru) dan kanan (oranye) bertukar tempat
{
  const belah = goresan('M50 8V92', ABU, 1.6, 'stroke-dasharray="4 4"');
  const g = (kiri, kanan, garis = '') => gambarSel(garis + goresan(kiri, BIRU, 3.5) + goresan(kanan, ORANYE, 3.5));
  gambar['jawab-analogi-25'] = analogi(
    [
      [g('M50 18A32 32 0 0 0 50 82', 'M50 18A32 32 0 0 1 50 82', belah), g('M82 18A32 32 0 0 0 82 82', 'M18 18A32 32 0 0 1 18 82', belah)],
      [g('M50 20L16 80H50', 'M50 20L84 80H50', belah), g('M84 20L50 80H84', 'M16 20L50 80H16', belah)],
    ],
    [['(1)', '(2)'], ['(3)', 'Jawaban A']],
    { teks: 'belahan kiri\n& kanan\nditukar' },
  );
}
gambar['jawab-analogi-26'] = susun('soal-analogi-26', 'E', [O(46, 49, 13, 28), O(27, 49, 14, 29), O(49, 48, 15, 31), O(20, 50, 16, 31)], { teks: 'bentuk tengah\nke kiri &\njadi hitam' });
gambar['jawab-tugas-07'] = susun('soal-tugas-07', 'C', ['', '', O(36, 25, 16, 19) + B(45, 77, 23, 13), O(65, 72, 16, 16) + B(56, 23, 23, 13)], { teks: 'putar 180°' });
gambar['jawab-analogi-32'] = susun('soal-analogi-32', 'A', [B(77, 36, 14, 28), B(21, 36, 14, 28), B(65, 78, 27, 13), B(37, 80, 28, 13)], { teks: 'bentuk besar\nputar 180°', bawah: 'persegi panjang\npindah ke depan' });
gambar['jawab-analogi-33'] = susun('soal-analogi-33', 'D', ['', '', O(49, 31, 11) + B(20, 64, 11), O(53, 70, 11) + B(79, 41, 11)], { teks: 'putar 180°' });
gambar['jawab-analogi-35'] = susun('soal-analogi-35', 'B', [O(27, 33, 26, 21) + B(44, 74, 27, 25), O(50, 74, 22, 25) + B(32, 29, 27, 26), O(28, 58, 22, 22) + B(63, 78, 25, 18), O(57, 73, 23, 25) + B(26, 41, 18, 25)], { teks: 'kiri & bawah\ntukar tempat', bawah: 'kanan atas\njadi hitam' });
gambar['jawab-analogi-36'] = susun('soal-analogi-36', 'D', [O(75, 47, 13), O(21, 76, 13), O(62, 41, 13), O(66, 83, 14)], { teks: 'panah putar\n135° searah\njarum jam' });
gambar['jawab-analogi-37'] = susun('soal-analogi-37', 'C', [O(74, 74, 11), O(25, 74, 11), O(15, 50, 11), O(50, 15, 11)], { teks: 'tepi: putar 90°\n& ganti warna', bawah: 'panah: 90°\nke arah lawan' });
{
  const kisi = (baris, warna) => {
    let s = '';
    baris.forEach((b, i) => [...b].forEach((c, k) => { s += `<rect x="${11 + k * 26}" y="${11 + i * 26}" width="26" height="26" fill="${c === 'H' ? TINTA : '#fff'}" stroke="${c === 'H' ? '#fff' : TINTA}" stroke-width="0.8"/>`; }));
    s += `<rect x="11" y="11" width="78" height="78" fill="none" stroke="${TINTA}" stroke-width="1.6"/>`;
    const tanda = (w, h) => `<rect x="11" y="11" width="${w}" height="${h}" fill="none" stroke="${ORANYE}" stroke-width="4"/>`;
    if (warna === 'baris') s += tanda(78, 26);
    if (warna === 'kolom') s += tanda(26, 78);
    return gambarSel(s);
  };
  gambar['jawab-analogi-39'] = analogi(
    [
      [kisi(['HHH', 'PPP', 'HPP'], 'baris'), kisi(['HPH', 'HPP', 'HPP'], 'kolom'), kisi(['PHP', 'PHH', 'PHH'], 'kolom')],
      [kisi(['HHP', 'PPP', 'HPH'], 'baris'), kisi(['HPH', 'HPP', 'PPH'], 'kolom'), kisi(['PHP', 'PHH', 'HHP'], 'kolom')],
    ],
    [['(1)', '', '(2)'], ['(3)', '', 'Jawaban D']],
    { teks: ['baris\njadi\nkolom', 'warna\ndibalik'], ukuranTeks: 18 },
  );
}
// 40: bentuk bergeser satu posisi searah jarum jam, lalu garis penghubungnya dibalik
{
  const titik = (i) => { const a = (i * 72 * Math.PI) / 180; return [r1(50 + 34 * Math.sin(a)), r1(53 - 34 * Math.cos(a))]; };
  const isiBentuk = (nama, [x, y]) => {
    const segi = (n, r, putar = 0) => `<polygon points="${Array.from({ length: n }, (_, i) => { const a = ((putar + (360 * i) / n) * Math.PI) / 180; return `${r1(x + r * Math.sin(a))},${r1(y - r * Math.cos(a))}`; }).join(' ')}" fill="#fff" stroke="${TINTA}" stroke-width="1.8"/>`;
    return { segitiga: () => segi(3, 10), persegi: () => segi(4, 9.5, 45), ketupat: () => segi(4, 10), segilima: () => segi(5, 9.5), bulat: () => `<circle cx="${x}" cy="${y}" r="7.5" fill="${TINTA}"/>` }[nama]();
  };
  const jaring = (urutan, hubung, lama = []) => {
    const garis = (ps, gaya) => ps.map((p) => { const [a, b] = p.split('-').map((n) => titik(urutan.indexOf(n))); return `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" ${gaya}/>`; }).join('');
    return gambarSel(garis(lama, `stroke="${ORANYE}" stroke-width="1.8" stroke-dasharray="4 3"`) + garis(hubung, `stroke="${TINTA}" stroke-width="2"`) + urutan.map((n, i) => isiBentuk(n, titik(i))).join(''));
  };
  const semua = ['segitiga', 'bulat', 'persegi', 'segilima', 'ketupat'];
  const kebalikan = (h) => semua.flatMap((a, i) => semua.slice(i + 1).map((b) => `${a}-${b}`)).filter((p) => !h.includes(p) && !h.includes(p.split('-').reverse().join('-')));
  const baris = (urutan, hubung) => {
    const geser = [urutan.at(-1), ...urutan.slice(0, -1)];
    return [jaring(urutan, hubung), jaring(geser, [], hubung), jaring(geser, kebalikan(hubung))];
  };
  gambar['jawab-analogi-40'] = analogi(
    [
      baris(['segitiga', 'bulat', 'persegi', 'segilima', 'ketupat'], ['ketupat-segilima', 'segilima-bulat', 'segitiga-bulat', 'segitiga-persegi']),
      baris(['persegi', 'ketupat', 'bulat', 'segitiga', 'segilima'], ['segilima-persegi', 'segilima-ketupat', 'persegi-bulat', 'ketupat-segitiga', 'segitiga-bulat']),
    ],
    [['(1)', '', '(2)'], ['(3)', '', 'Jawaban E']],
    { teks: ['geser\n1 posisi', 'garis\ndibalik'], ukuranTeks: 18 },
  );
}
gambar['jawab-tugas-08'] = susun('soal-tugas-08', 'B', [O(52, 55, 15) + B(84, 79, 15, 18), O(50, 57, 15) + B(85, 80, 14, 18), O(52, 57, 15) + B(79, 79, 19, 18), O(52, 54, 16) + B(81, 77, 17, 20)], { teks: 'putar 90°\nke kiri', bawah: 'bentuk tetap,\nujungnya\npindah' });
// Tugas 9: diputar, dibalik, lalu ukurannya bertukar
{
  const n = 'soal-tugas-09';
  const kiri = 'rotate(-90 50 50)';
  const balik = 'translate(0 100) scale(1 -1) rotate(-90 50 50)';
  const b = (no, jwb, label) => [
    { isi: sel(n, no), label: `(${no})` },
    { isi: sel(n, no, '', { ubah: kiri, sisip: 3 }), label: 'putar 90°' },
    { isi: sel(n, no, '', { ubah: balik, sisip: 3 }), label: 'balik' },
    { isi: sel(n, jwb), label },
  ];
  gambar['jawab-tugas-09'] = deret([...b('1', '2', '(2)'), ...b('3', 'A', 'Jawaban A')], { kolom: 4 });
}
gambar['jawab-analogi-27'] = susun('soal-analogi-27', 'D', [O(75, 25, 22) + B(27, 87, 22, 11), O(24, 26, 21) + B(27, 77, 23, 20), O(79, 21, 19) + B(26, 88, 22, 10), O(26, 23, 21) + B(27, 80, 22, 18)], { teks: 'luar–dalam\nditukar', bawah: 'tambah 1,\nwarna lawan' });
{
  const tanda = (o, b, u, t) => lingkar(ORANYE, ...o, 13) + lingkar(BIRU, ...b, 13) + lingkar(UNGU, ...u, 13) + lingkar(TOSKA, ...t, 13);
  gambar['jawab-analogi-28'] = susun('soal-analogi-28', 'C', [
    tanda([50, 54], [82, 18], [14, 20], [83, 80]) + coret(14, 83),
    tanda([17, 18], [55, 55], [83, 82], [17, 82]),
    tanda([53, 53], [81, 18], [18, 18], [84, 81]) + coret(17, 83),
    tanda([18, 20], [52, 55], [82, 86], [18, 82]),
  ], { teks: 'warna sama =\nasal → tujuan', ukuranTeks: 19 });
}
gambar['jawab-analogi-29'] = susun('soal-analogi-29', 'C', [O(18, 84, 15) + B(45, 47, 24, 36), O(79, 13, 16, 13) + B(50, 54, 32), O(15, 88, 14, 11) + B(39, 54, 16, 26), O(82, 15, 13, 12) + B(52, 60, 30)], { teks: 'warna tukar\ntempat', bawah: 'jadi dua &\nwarna dibalik' });
gambar['jawab-analogi-30'] = analogi(
  [
    [sel('soal-analogi-30', '2', O(14, 20, 12, 19) + B(80, 83, 19, 15)), sel('soal-analogi-30', '1', O(87, 78, 12, 20) + B(18, 80, 18, 18))],
    [sel('soal-analogi-30', '4', O(13, 22, 11, 20) + B(84, 87, 15, 10)), sel('soal-analogi-30', 'B', O(89, 72, 10, 21) + B(14, 85, 14, 11))],
  ],
  [['(2)', '(1)'], ['(4)', 'Jawaban B']],
  { teks: 'dibaca\nmundur' },
);
gambar['jawab-analogi-31'] = susun('soal-analogi-31', 'D', [O(12, 13, 13) + B(18, 81, 17), O(17, 87, 16, 12) + B(46, 52, 19, 24), O(15, 17, 15) + B(21, 81, 18), O(17, 84, 15) + B(56, 53, 20, 22)], { teks: 'ujungnya\ntambah 1', bawah: 'bagiannya\ntambah 1' });
gambar['jawab-analogi-34'] = susun('soal-analogi-34', 'A', [O(77, 24, 21) + O(29, 71, 22), O(77, 77, 21), O(74, 28, 25) + O(29, 76, 26, 23), O(69, 77, 21)], { teks: 'digabung,\nwarna tetap' });
gambar['jawab-analogi-38'] = susun('soal-analogi-38', 'A', [
  O(19, 19, 12) + B(81, 50, 12) + lingkar(UNGU, 50, 81, 12), O(81, 19, 12) + B(19, 50, 12) + lingkar(UNGU, 50, 81, 12),
  O(19, 49, 12) + B(81, 81, 12) + lingkar(UNGU, 50, 20, 12), O(81, 50, 12) + B(19, 81, 12) + lingkar(UNGU, 50, 18, 12),
], { teks: 'cermin\nkiri–kanan', bawah: 'bentuk & warna\nberganti' });
gambar['jawab-tugas-10'] = susun('soal-tugas-10', 'D', [bingkai(ORANYE, 50, 13, 86, 49), bingkai(ORANYE, 50, 49, 87, 86), bingkai(ORANYE, 16, 51, 52, 87), bingkai(ORANYE, 16, 14, 52, 51)], { teks: 'geser 1 petak\nsearah jarum\njam' });

// ── Serial gambar ───────────────────────────────────────────────────────────

gambar['jawab-tugas-04'] = urut('soal-tugas-04', 'C', 4, 4, { ket: ['1 + 6 = 7', '4 + 3 = 7', '2 + 5 = 7', '6 + 1 = 7'], kolom: 4 });
gambar['jawab-serial-01'] = urut('soal-serial-01', 'C', 5, 4, { ket: ['hitam', '+ putih', '+ hitam', '+ putih', '+ hitam'] });
gambar['jawab-serial-02'] = urut('soal-serial-02', 'D', 6, 6, { ket: ['1 silang', '+2 hati', '+3 tetes', '+4 centang', '+5 pir', '+6 penanda'] });
{
  // Ruas baru tiap langkah: busur/garis di lingkaran berpusat (x, y)
  const busur = (x, y, r, dari, ke) => { const f = (a) => { const t = (a * Math.PI) / 180; return `${r1(x + r * Math.sin(t))} ${r1(y - r * Math.cos(t))}`; }; return goresan(`M${f(dari)}A${r} ${r} 0 0 1 ${f(ke)}`, '#ea580c', 5); };
  const garis = (x1, y1, x2, y2) => goresan(`M${x1} ${y1}L${x2} ${y2}`, '#ea580c', 5);
  gambar['jawab-serial-03'] = urut('soal-serial-03', 'A', 6, 6, {
    ket: ['', '+2 ruas', '+2 ruas', '+2 ruas', '+2 ruas', '+2 ruas'],
    p: [
      '',
      busur(51, 50, 40, 270, 360) + garis(52, 50, 91, 50),
      busur(54.5, 49.5, 41, 180, 270) + garis(14, 49.5, 54, 49.5),
      busur(54, 47.5, 38, 90, 180) + busur(54, 47.5, 24, 180, 270),
      busur(54, 46, 25, 90, 180) + garis(55, 33, 93, 33),
      busur(51.5, 50.5, 24, 270, 360) + busur(51.5, 50.5, 24, 0, 53),
    ],
  });
}
gambar['jawab-tugas-01'] = urut('soal-tugas-01', 'C', 6, 6, { ket: ['1', '2', '3', '4', '5', '6'] });
gambar['jawab-tugas-02'] = urut('soal-tugas-02', 'A', 6, 6, { ket: ['1 huruf c', '+2 titik', '+3 huruf c', '+4 titik', '+5 huruf c', '+6 titik'] });
gambar['jawab-serial-04'] = urut('soal-serial-04', 'D', 6, 6, { ket: ['', 'bingkai hilang', 'bingkai hilang', 'U hilang', 'busur hilang', 'busur hilang'] });
gambar['jawab-serial-05'] = urut('soal-serial-05', 'B', 5, 4, { ket: [['atas: 6, depan', 'bawah: 3'], ['atas: 5, belakang', 'bawah: 3'], ['atas: 5, depan', 'bawah: 4'], ['atas: 4, belakang', 'bawah: 4'], ['atas: 4, depan', 'bawah: 5']] });
gambar['jawab-serial-06'] = urut('soal-serial-06', 'D', 6, 6, { ket: ['14 silang', '12 silang', '10 silang', '8 silang', '6 silang', '4 silang'] });
gambar['jawab-tugas-06'] = urut('soal-tugas-06', 'E', 6, 6, { ket: [['5 garis', '1 titik'], ['4 garis', '2 titik'], ['3 garis', '3 titik'], ['2 garis', '4 titik'], ['1 garis', '5 titik'], ['0 garis', '6 titik']] });
gambar['jawab-serial-07'] = urut('soal-serial-07', 'A', 6, 6, { ket: ['', '1 langkah', '½ langkah', '1 langkah', '½ langkah', '1 langkah'],
  p: ['', jalan('M13 50V80H32'), jalan('M44 79H66'), jalan('M79 78V34'), jalan('M78 18H58'), jalan('M45 18H14V36')],
});
gambar['jawab-serial-08'] = urut('soal-serial-08', 'E', 5, 4, {
  ket: ['', 'diam', 'pindah', 'diam', 'pindah'],
  p: [O(73, 77, 14) + B(73, 24, 15), O(77, 77, 14) + B(27, 24, 15), O(75, 24, 14) + B(25, 75, 15), O(74, 22, 14) + B(75, 75, 15), O(21, 24, 14) + B(73, 24, 15)],
});
gambar['jawab-serial-12'] = urut('soal-serial-12', 'A', 5, 5, {
  ket: [['bawah', 'dalam'], ['kanan bawah', 'luar'], ['kanan', 'dalam'], ['kanan atas', 'luar'], ['atas', 'dalam']],
  p: [O(50, 83, 11) + B(39, 39, 9), O(67, 67, 11) + B(74, 18, 9), O(84, 49, 11) + B(59, 56, 9), O(70, 30, 11) + B(21, 74, 9), O(48, 14, 11) + B(38, 39, 9)],
});
gambar['jawab-tugas-03'] = urut('soal-tugas-03', 'C', 6, 6, { ket: ['', 'geser + balik', 'tukar pinggir', 'geser + balik', 'tukar pinggir', 'geser + balik'], p: ['', '', '', '', O(11, 55, 9, 42), O(88, 55, 9, 42)] });
gambar['jawab-serial-09'] = urut('soal-serial-09', 'B', 6, 6, { ket: [['1 panah', 'kiri'], ['1 panah', 'bawah'], ['2 cabang', 'kanan'], ['2 cabang', 'atas'], ['3 jarum', 'kiri'], ['3 jarum', 'bawah']] });
gambar['jawab-serial-10'] = urut('soal-serial-10', 'B', 6, 6, { ket: ['', '+45°', '+45°', '+45°', '+45°', '+45°'] });
gambar['jawab-serial-11'] = urut('soal-serial-11', 'C', 5, 4, {
  ket: ['kiri', 'atas', 'kanan', 'bawah', 'kiri'],
  p: [O(20, 51, 14), O(50, 20, 14), O(79, 51, 14), O(50, 79, 14), O(20, 51, 14)],
});
// Lengkung nomor 1–6 berjajar di diagonal; kapsul melingkari lengkung yang berbalik arah
const kapsul = (a, b) => {
  const di = (n) => [17 + (n - 1) * 13.8, 16 + (n - 1) * 14];
  const [x, y] = di((a + b) / 2);
  return `<ellipse cx="${r1(x)}" cy="${r1(y)}" rx="${r1((b - a) * 10.5 + 12)}" ry="12" fill="none" stroke="${ORANYE}" stroke-width="2.4" transform="rotate(45 ${r1(x)} ${r1(y)})"/>`;
};
gambar['jawab-tugas-05'] = urut('soal-tugas-05', 'C', 6, 6, { ket: ['', 'balik 1–2', 'balik 3–5', 'balik 6 & 1', 'balik 2–4', 'balik 5–6'],
  p: ['', kapsul(1, 2), kapsul(3, 5), kapsul(6, 6) + kapsul(1, 1), kapsul(2, 4), kapsul(5, 6)],
});

// ── Penalaran matriks ───────────────────────────────────────────────────────

const NOMOR = ['11', '12', '13', '21', '22', '23', '31', '32', '33'];
/** Sembilan nilai (urut baris) menjadi {'11': …, '12': …, …}. */
const per9 = (daftar, f = (v) => v) => Object.fromEntries(NOMOR.map((id, i) => [id, f(daftar[i], i)]));
const sama9 = (v) => per9(Array(9).fill(v));

{
  const [kr, tg, kn, at, bw] = [22, 50, 79, 26, 79];
  const tandai = (warna, titik) => titik.map(([x, y]) => lingkar(warna, x, y, 12)).join('');
  const satu = [[[kr, at], [kn, bw]], [[kn, at], [tg, bw]], [[kn, at], [kn, bw]]];
  const dua = [[[kn, at], [kr, bw]], [[tg, tg]], [[kr, at], [tg, at], [kr, bw]]];
  gambar['jawab-matriks-20'] = matriks('soal-matriks-20', 'A', {
    atas: [[ORANYE, 'kotak 1 + kotak 2 = kotak 3']],
    tanda: ['+', '='],
    p: per9(NOMOR, (_, i) => {
      const r = Math.floor(i / 3);
      return [tandai(ORANYE, satu[r]), tandai(BIRU, dua[r]), tandai(ORANYE, satu[r]) + tandai(BIRU, dua[r])][i % 3];
    }),
  });
}
gambar['jawab-matriks-21'] = matriks('soal-matriks-21', 'A', { atas: [[ORANYE, 'jumlah petak abu-abu selalu 5']], tanda: [], ket: sama9('5') });
gambar['jawab-matriks-22'] = matriks('soal-matriks-22', 'C', { atas: [[ORANYE, 'jumlah garis miring selalu 8 (silang = 2 garis)']], tanda: [], ket: sama9('8') });
{
  // Sektor ke-1…8, searah jarum jam dari atas
  const sektor = (n) => { const a = ((n * 45 - 22.5) * Math.PI) / 180; return [r1(50 + 33 * Math.sin(a)), r1(50 - 33 * Math.cos(a)), 11]; };
  const silang = [4, 3, 2, 3, 2, 1, 1, 8, 7];
  gambar['jawab-matriks-23'] = matriks('soal-matriks-23', 'C', {
    atas: [[ORANYE, 'bintang: maju 2 sektor searah jarum jam'], [BIRU, 'silang: mundur 1 sektor']],
    p: per9([5, 7, 1, 2, 4, 6, 4, 6, 8], (n, i) => O(...sektor(n)) + B(...sektor(silang[i]))),
  });
}
gambar['jawab-matriks-24'] = matriks('soal-matriks-24', 'B', {
  atas: [[ORANYE, 'setengah lingkaran: putar 90° berlawanan jarum jam'], [ORANYE, 'dan hitam ↔ putih bergantian'], [BIRU, 'persegi panjang: di depan ↔ di belakang bergantian']],
  p: per9([[22, 49], [32, 18], [78, 29], [78, 36], [70, 80], [22, 78], [70, 23], [22, 31], [32, 81]], ([x, y]) => O(x, y, 19)),
  ket: per9(Array.from({ length: 9 }, (_, i) => (i % 3 === 1 ? 'belakang' : 'depan'))),
  warnaKet: BIRU,
});
gambar['jawab-matriks-25'] = matriks('soal-matriks-25', 'A', {
  atas: [[ORANYE, 'panah tengah: putar 90° berlawanan jarum jam'], [BIRU, 'panah tepi: tetap, lalu pindah ke sisi seberang']],
  ket: per9(['ke atas', 'ke kiri', 'ke bawah', 'ke bawah', 'ke kanan', 'ke atas', 'ke kanan', 'ke atas', 'ke kiri']),
});
gambar['jawab-matriks-26'] = matriks('soal-matriks-26', 'D', {
  atas: [[ORANYE, 'bintang putar 135° berlawanan jarum jam'], [BIRU, 'dua kotak biru sama, jadi kotak sesudahnya juga sama']],
  p: per9([[22, 50], [72, 68], [50, 24], [50, 76], [72, 33], [22, 50], [26, 33], [50, 77], [78, 26]], ([x, y]) => O(x, y, 12)),
  tepi: { 21: BIRU, 32: BIRU },
});
gambar['jawab-matriks-27'] = matriks('soal-matriks-27', 'B', {
  tanya: '32',
  atas: [[ORANYE, 'susunan turun satu tingkat, yang terbawah naik ke atas'], [BIRU, 'hitam ↔ putih ditukar tiap langkah']],
  ket: per9(Array.from({ length: 9 }, (_, i) => ['1-2-3', '3-1-2', '2-3-1'][i % 3])),
});
{
  const kecil = [[24, 77], [24, 65], [26, 69], [20, 75], [33, 78], [25, 77], [28, 77], [27, 72], [32, 78]];
  gambar['jawab-matriks-28'] = matriks('soal-matriks-28', 'A', {
    tanya: '22',
    atas: [[ORANYE, 'lingkaran besar: ke sudut berikutnya, berlawanan jarum jam'], [BIRU, 'gambar kecil: putar 90° berlawanan jarum jam']],
    p: per9([[71, 56], [75, 25], [61, 18], [34, 30], [33, 54], [57, 63], [73, 55], [73, 25], [51, 18]], ([x, y], i) => O(x, y, 14) + B(...kecil[i], 20)),
  });
}
gambar['jawab-matriks-29'] = matriks('soal-matriks-29', 'D', {
  tanya: '22',
  atas: [[ORANYE, 'segitiga kiri bawah naik ke kiri atas'], [BIRU, 'dua segitiga atas digabung jadi segitiga kanan atas'], [TOSKA, 'garis ombak +1']],
  p: per9(Array.from({ length: 9 }, (_, i) => [O(50, 65, 15) + B(66, 31, 33, 17), O(50, 33, 15) + B(83, 33, 15), ''][i % 3])),
});
{
  const K = { atas: [50, 20], kanan: [79, 50], bawah: [50, 79], kiri: [21, 50] };
  const P = { ka: [11, 11], kn: [89, 10], nb: [88, 89], kb: [11, 89] };
  const titik = ['kb', 'nb', 'kn', 'kn', 'ka', 'kb', 'ka', 'kb', 'nb'];
  gambar['jawab-matriks-30'] = matriks('soal-matriks-30', 'D', {
    atas: [[ORANYE, 'lingkaran arsir: putar 90° searah jarum jam'], [BIRU, 'titik pojok: 1 pojok berlawanan jarum jam'], [TOSKA, 'garis miring: 1 pojok searah jarum jam']],
    p: per9(['kiri', 'atas', 'kanan', 'bawah', 'kiri', 'atas', 'atas', 'kanan', 'bawah'], (k, i) => O(...K[k], 14) + B(...P[titik[i]], 11)),
  });
}
gambar['jawab-matriks-31'] = diagonal('soal-matriks-31', 'A', ['13', '21', '32'], { atas: [[ORANYE, 'gambar sekelompok: berbingkai oranye'], [BIRU, 'putar 90° searah jarum jam']], teks: '90°' });
gambar['jawab-matriks-32'] = diagonal('soal-matriks-32', 'A', ['11', '22', '33'], { atas: [[ORANYE, 'gambar sekelompok: berbingkai oranye'], [BIRU, 'putar 90° berlawanan jarum jam']], teks: '90°' });
gambar['jawab-matriks-tugas-07'] = matriks('soal-matriks-tugas-07', 'E', {
  atas: [[ORANYE, 'panah putar 45° searah jarum jam'], [BIRU, 'garis melintang +1'], [TOSKA, 'ekor: kanan → bawah → kiri → atas']],
  ket: per9([1, 2, 3, 3, 4, 5, 1, 2, 3], (n) => `${n} garis`),
  warnaKet: BIRU,
});
{
  const L = { ka: [30, 29], at: [50, 22], kn: [69, 31], ki: [21, 50], na: [77, 50], kb: [30, 69], bw: [50, 78], nb: [69, 69] };
  const P = { ka: [28, 12], kn: [73, 12], kb: [28, 88], nb: [74, 88] };
  const panah = ['kb', 'ka', 'kn', 'nb', 'kb', 'ka', 'ka', 'kn', 'nb'];
  gambar['jawab-matriks-tugas-08'] = matriks('soal-matriks-tugas-08', 'C', {
    atas: [[ORANYE, 'lingkaran putih: geser 45° searah jarum jam'], [BIRU, 'panah putih: pindah 1 pojok searah jarum jam']],
    p: per9(['ka', 'at', 'kn', 'na', 'nb', 'bw', 'kb', 'ki', 'ka'], (k, i) => O(...L[k], 12) + B(...P[panah[i]], 17, 8)),
  });
}
gambar['jawab-matriks-tugas-09'] = matriks('soal-matriks-tugas-09', { 22: 'D1', 32: 'D2' }, {
  atas: [[ORANYE, 'gambar putar 45° searah jarum jam'], [BIRU, 'jumlah lingkaran di sisi kiri panah +1']],
  ket: per9([1, 2, 3, 2, 3, 4, 3, 4, 5]),
  warnaKet: BIRU,
});
gambar['jawab-matriks-tugas-10'] = matriks('soal-matriks-tugas-10', { 22: 'B1', 32: 'B2' }, {
  atas: [[ORANYE, 'gambar atas turun, gambar bawah naik'], [BIRU, 'garis yang berimpit hilang']],
});
gambar['jawab-matriks-tugas-11'] = matriks('soal-matriks-tugas-11', 'A', {
  atas: [[ORANYE, 'gambar kecil: 1 pojok, lalu 2 pojok searah jarum jam'], [BIRU, 'garis: putar 45°, lalu 90° searah jarum jam']],
  p: per9([[17, 17], [83, 17], [25, 84], [83, 15], [83, 80], [16, 17], [81, 85], [16, 85], [88, 17]], ([x, y]) => O(x, y, 17)),
});
{
  const U = { kiri: [16, 43], atas: [50, 18], kanan: [84, 43], kanbaw: [72, 83], kirbaw: [28, 83] };
  gambar['jawab-matriks-tugas-12'] = matriks('soal-matriks-tugas-12', 'E', {
    atas: [[ORANYE, 'garis dari ujung bintang: pindah 1 ujung'], [ORANYE, 'berlawanan jarum jam'], [BIRU, 'dua garis lain: tetap dalam satu baris']],
    p: per9(['kiri', 'kirbaw', 'kanbaw', 'kanan', 'atas', 'kiri', 'kirbaw', 'kanbaw', 'kanan'], (k) => O(...U[k], 9)),
  });
}

// ── Tulis ───────────────────────────────────────────────────────────────────

const pilih = new Set(process.argv.slice(2));
for (const [nama, g] of Object.entries(gambar)) {
  if (pilih.size && !pilih.has(nama)) continue;
  writeFileSync(join(DIR, `${nama}.svg`), g.svg);
  console.log(`${nama}.svg  ${g.lebar}×${g.tinggi}  ${Math.round(g.svg.length / 1024)} KB`);
}
