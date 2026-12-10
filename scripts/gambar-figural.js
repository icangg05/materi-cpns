// Membuat gambar SVG untuk materi figural TIU (serial gambar & analogi gambar) di
// materi/gambar/figural/. Jalankan: node scripts/gambar-figural.js
//
// Semua gambar soal digambar dari data di bawah, bukan disalin dari sumber, supaya garisnya tajam
// saat diperbesar di HP dan mudah diperbaiki: ubah datanya, jalankan ulang, lalu cocokkan
// `width`/`height` yang dicetak dengan blok gambar di materi/tiu.json.
//
// Koordinat isi kotak: 0–100 (kiri atas 0,0). Sudut putar: derajat searah jarum jam dari atas.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'materi', 'gambar', 'figural');

const TINTA = '#111827';
const FONT = 'Arial, Helvetica, sans-serif';
const r1 = (n) => Math.round(n * 100) / 100;

// ── Bentuk dasar (koordinat kotak 0–100) ────────────────────────────────────

const isi = (hitam) => (hitam ? TINTA : '#fff');
const garis = (w = 3) => `stroke="${TINTA}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

/** Titik hitam. */
const titik = (x, y, r = 6) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${TINTA}"/>`;
/** Lingkaran; hitam = diisi. */
const lingkaran = (x, y, r, hitam = false, w = 3) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="${isi(hitam)}" ${garis(w)}/>`;

/** Titik-titik sudut segi-n beraturan, sudut pertama di atas lalu searah jarum jam. */
function sudutSegi(n, x, y, r, putar = 0) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((putar + (360 * i) / n) * Math.PI) / 180;
    return [x + r * Math.sin(a), y - r * Math.cos(a)];
  });
}
const poligon = (pts, hitam = false, w = 3) => `<polygon points="${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' ')}" fill="${isi(hitam)}" ${garis(w)}/>`;
const segi = (n, x, y, r, hitam = false, putar = 0, w = 3) => poligon(sudutSegi(n, x, y, r, putar), hitam, w);
const segitiga = (x, y, r, hitam = false, putar = 0, w = 3) => segi(3, x, y, r, hitam, putar, w);
const persegi = (x, y, r, hitam = false, putar = 0, w = 3) => segi(4, x, y, r, hitam, putar + 45, w);
const belah = (x, y, r, hitam = false, w = 3) => segi(4, x, y, r, hitam, 0, w);
function bintang(x, y, r, hitam = false, putar = 0, w = 2.5) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = ((putar + 36 * i) * Math.PI) / 180;
    pts.push([x + rr * Math.sin(a), y - rr * Math.cos(a)]);
  }
  return poligon(pts, hitam, w);
}
const ruas = (x1, y1, x2, y2, w = 3) => `<line x1="${r1(x1)}" y1="${r1(y1)}" x2="${r1(x2)}" y2="${r1(y2)}" ${garis(w)}/>`;
/** Tanda silang ×. */
const silang = (x, y, s = 5, w = 2.5) => ruas(x - s, y - s, x + s, y + s, w) + ruas(x - s, y + s, x + s, y - s, w);
/** Tanda tambah +. */
const tambah = (x, y, s = 9, w = 3.5) => ruas(x - s, y, x + s, y, w) + ruas(x, y - s, x, y + s, w);
/** Ruas dari titik pusat ke arah sudut tertentu (jari-jari a sampai b). */
function jari(x, y, sudut, a, b, w = 3.5) {
  const t = (sudut * Math.PI) / 180;
  return ruas(x + a * Math.sin(t), y - a * Math.cos(t), x + b * Math.sin(t), y - b * Math.cos(t), w);
}
/** Putar sekelompok bentuk terhadap titik (x, y). */
const putarG = (sudut, isiG, x = 50, y = 50) => (sudut ? `<g transform="rotate(${sudut} ${x} ${y})">${isiG}</g>` : isiG);
/** Cerminkan kiri–kanan (sumbu tegak di tengah kotak). */
const cerminKK = (isiG) => `<g transform="translate(100 0) scale(-1 1)">${isiG}</g>`;
/** Cerminkan atas–bawah (sumbu datar di tengah kotak). */
const cerminAB = (isiG) => `<g transform="translate(0 100) scale(1 -1)">${isiG}</g>`;

/** Panah garis dari pusat kotak menunjuk ke arah sudut. */
function panah(sudut, panjang = 58, w = 4.5) {
  const h = panjang / 2;
  const isiP = `<line x1="50" y1="${50 + h}" x2="50" y2="${50 - h + 3}" ${garis(w)}/>`
    + `<polyline points="${50 - 12},${50 - h + 14} 50,${50 - h} ${50 + 12},${50 - h + 14}" fill="none" ${garis(w)}/>`;
  return putarG(sudut, isiP);
}

/** Panah blok (bisa diisi hitam) berpusat di (x, y) menunjuk ke arah sudut. */
function panahBlok(x, y, s, sudut, hitam = true) {
  const p = [[0, -1], [0.75, -0.1], [0.32, -0.1], [0.32, 0.9], [-0.32, 0.9], [-0.32, -0.1], [-0.75, -0.1]]
    .map(([a, b]) => [x + a * s, y + b * s]);
  return putarG(sudut, poligon(p, hitam, 2.5), x, y);
}

/** Bentuk "F" (tidak simetris), dipakai untuk soal rotasi & cermin. */
function bentukF(sudut = 0, cermin = false) {
  const p = [[-20, -30], [22, -30], [22, -18], [-8, -18], [-8, -6], [12, -6], [12, 6], [-8, 6], [-8, 30], [-20, 30]]
    .map(([a, b]) => [50 + a, 50 + b]);
  const g = poligon(p, true, 2);
  return putarG(sudut, cermin ? cerminKK(g) : g);
}

// 8 posisi di tepi kotak, searah jarum jam dari pojok kiri atas.
// Pindah satu posisi = 45° = ½ langkah; dua posisi = 90° = 1 langkah.
const POS = [[17, 17], [50, 17], [83, 17], [83, 50], [83, 83], [50, 83], [17, 83], [17, 50]];

/** n titik hitam dalam baris berisi `kolom` titik, rata tengah. */
function kisiTitik(n, { kolom = 4, r = 6, jarak = 20, y0 = null, hitam = true } = {}) {
  const baris = Math.ceil(n / kolom);
  const top = y0 ?? 50 - ((baris - 1) * jarak) / 2;
  let s = '';
  for (let i = 0; i < n; i++) {
    const b = Math.floor(i / kolom);
    const k = i % kolom;
    const dalamBaris = Math.min(kolom, n - b * kolom);
    const x = 50 - ((dalamBaris - 1) * jarak) / 2 + k * jarak;
    s += hitam ? titik(x, top + b * jarak, r) : lingkaran(x, top + b * jarak, r - 0.5, false, 2.2);
  }
  return s;
}

// ── Tata letak ──────────────────────────────────────────────────────────────

const KOTAK = 100;
const JARAK = 12;
const TEPI = 14;
const LEBAR5 = TEPI * 2 + KOTAK * 5 + JARAK * 4;

const kotak = (x, y, isiK, { tebal = 2.5, latar = '#fff', ukuran = KOTAK } = {}) =>
  `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="${ukuran}" height="${ukuran}" fill="${latar}" stroke="${TINTA}" stroke-width="${tebal}"/>`
  + `<svg x="0" y="0" width="${ukuran}" height="${ukuran}" viewBox="0 0 100 100" overflow="hidden">${isiK}</svg></g>`;
const tanya = `<text x="50" y="66" text-anchor="middle" font-family="${FONT}" font-size="48" font-weight="700" fill="${TINTA}">?</text>`;
const label = (x, y, t, besar = false) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${besar ? 19 : 16}" font-weight="700" fill="${TINTA}">${t}</text>`;
const pemisah = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="34" font-weight="700" fill="${TINTA}">${t}</text>`;

function bungkus(lebar, tinggi, isiS) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}">`
    + `<rect width="${lebar}" height="${tinggi}" fill="#fff"/>${isiS}</svg>\n`;
}

/** Baris 5 kotak berlabel. `isiKotak` boleh berisi '?' untuk kotak yang ditanyakan. */
function baris5(y, isiKotak, labels) {
  let s = '';
  isiKotak.forEach((k, i) => {
    const x = TEPI + i * (KOTAK + JARAK);
    s += kotak(x, y, k === '?' ? tanya : k);
    s += label(x + KOTAK / 2, y + KOTAK + 20, labels[i], labels[i].length === 1);
  });
  return s;
}

const OPSI = ['A', 'B', 'C', 'D', 'E'];

/** Soal serial: 5 kotak soal (satu berisi '?') dan 5 opsi. */
function serial(soal, opsi) {
  const y2 = TEPI + KOTAK + 46;
  const tinggi = y2 + KOTAK + 34;
  return {
    lebar: LEBAR5,
    tinggi,
    svg: bungkus(LEBAR5, tinggi, baris5(TEPI, soal, ['(1)', '(2)', '(3)', '(4)', '(5)']) + baris5(y2, opsi, OPSI)),
  };
}

/** Soal analogi: (1) : (2) = (3) : (4), salah satunya '?', lalu 5 opsi (tanpa opsi: contoh saja). */
function analogi(soal, opsi = null) {
  const sela = [26, 40, 26];
  const lebarAtas = KOTAK * 4 + sela.reduce((a, b) => a + b, 0);
  let x = (LEBAR5 - lebarAtas) / 2;
  let s = '';
  soal.forEach((k, i) => {
    s += kotak(x, TEPI, k === '?' ? tanya : k);
    s += label(x + KOTAK / 2, TEPI + KOTAK + 20, `(${i + 1})`);
    x += KOTAK;
    if (i < 3) {
      s += pemisah(x + sela[i] / 2, TEPI + KOTAK / 2 + 12, i === 1 ? '=' : ':');
      x += sela[i];
    }
  });
  if (!opsi) {
    const tinggi = TEPI + KOTAK + 34;
    return { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s) };
  }
  const y2 = TEPI + KOTAK + 46;
  const tinggi = y2 + KOTAK + 34;
  return { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s + baris5(y2, opsi, OPSI)) };
}

/** Satu baris kotak berketerangan (ilustrasi materi). */
function deret(isiKotak, labels, { atas = [], lebarKotak = KOTAK, kanvas = 0, sela = JARAK, panahSela = false } = {}) {
  const n = isiKotak.length;
  const isiLebar = TEPI * 2 + n * lebarKotak + (n - 1) * sela;
  // `kanvas`: lebar gambar minimal, isi di tengah. Gambar materi selalu dibentangkan selebar
  // kolom teks, jadi deret pendek perlu kanvas lebar agar tidak ikut membesar.
  const lebar = Math.max(isiLebar, kanvas);
  const geser = (lebar - isiLebar) / 2;
  const yKotak = TEPI + (atas.length ? 30 : 0);
  let s = '';
  isiKotak.forEach((k, i) => {
    const x = geser + TEPI + i * (lebarKotak + sela);
    s += kotak(x, yKotak, k === '?' ? tanya : k, { ukuran: lebarKotak });
    if (labels[i]) s += label(x + lebarKotak / 2, yKotak + lebarKotak + 20, labels[i], lebarKotak > KOTAK);
    // Keterangan perubahan di atas celah antara kotak i dan i+1
    if (atas[i]) s += `<text x="${x + lebarKotak + sela / 2}" y="${TEPI + 18}" text-anchor="middle" font-family="${FONT}" font-size="21" font-weight="700" fill="#b45309">${atas[i]}</text>`;
    if (panahSela && i < n - 1) s += pemisah(x + lebarKotak + sela / 2, yKotak + lebarKotak / 2 + 12, '→');
  });
  const tinggi = yKotak + lebarKotak + (labels.some(Boolean) ? 34 : TEPI);
  return { lebar, tinggi, svg: bungkus(lebar, tinggi, s) };
}

// ── Isi kotak yang dipakai berulang ─────────────────────────────────────────

/** Matahari: lingkaran di tengah dan jari-jari pada sudut-sudut tertentu. */
const matahari = (sudut) => lingkaran(50, 50, 13) + sudut.map((a) => jari(50, 50, a, 21, 38)).join('');
/** Jarum jam: jarum panjang & pendek di dalam piringan. */
const jam = (panjang, pendek) => lingkaran(50, 50, 40, false, 2.5) + jari(50, 50, panjang, 0, 33, 4) + jari(50, 50, pendek, 0, 21, 6.5) + titik(50, 50, 4.5);
/** Silang di kolom kiri & kanan (n per sisi) dan titik di kolom tengah. */
function silangTitik(perSisi, nTitik) {
  let s = '';
  const ys = (n) => Array.from({ length: n }, (_, i) => (n === 1 ? 50 : 16 + (68 * i) / (n - 1)));
  for (const y of ys(perSisi)) s += silang(17, y, 5) + silang(83, y, 5);
  for (const y of ys(nTitik)) s += titik(50, y, 5.5);
  return s;
}
/** Bersarang: persegi ⊃ lingkaran ⊃ segitiga ⊃ titik; `ada` = bagian yang masih tampil. */
function sarang(ada) {
  let s = '';
  if (ada.includes('persegi')) s += `<rect x="12" y="12" width="76" height="76" fill="none" ${garis(3)}/>`;
  if (ada.includes('lingkaran')) s += `<circle cx="50" cy="50" r="33" fill="none" ${garis(3)}/>`;
  if (ada.includes('segitiga')) s += poligon(sudutSegi(3, 50, 53, 24), false).replace('fill="#fff"', 'fill="none"');
  if (ada.includes('titik')) s += titik(50, 55, 5.5);
  return s;
}
/** Petak 3×3; `hitam` = daftar [baris, kolom] yang diisi hitam. */
function petak3(hitam) {
  let s = '';
  for (let b = 0; b < 3; b++) {
    for (let k = 0; k < 3; k++) {
      const h = hitam.some(([x, y]) => x === b && y === k);
      s += `<rect x="${14 + k * 24}" y="${14 + b * 24}" width="24" height="24" fill="${isi(h)}" stroke="${TINTA}" stroke-width="2"/>`;
    }
  }
  return s;
}
const balikPetak = (hitam) => {
  const semua = [];
  for (let b = 0; b < 3; b++) for (let k = 0; k < 3; k++) if (!hitam.some(([x, y]) => x === b && y === k)) semua.push([b, k]);
  return semua;
};
/** Bentuk kecil di petak 2×2 (pusat sel: 30/70). */
const SEL = { ka: [30, 30], kn: [70, 30], kb: [30, 70], nb: [70, 70] };
const kecil = {
  segitiga: (x, y) => segitiga(x, y + 2, 14, true),
  lingkaran: (x, y) => lingkaran(x, y, 11),
  persegi: (x, y) => persegi(x, y, 14, true),
  bintang: (x, y) => bintang(x, y, 15),
  belah: (x, y) => belah(x, y, 14, true),
  tambah: (x, y) => tambah(x, y, 11, 4),
  segienam: (x, y) => segi(6, x, y, 13),
  bulat: (x, y) => lingkaran(x, y, 11, true),
};
function petak2(isiSel) {
  let s = `<line x1="50" y1="10" x2="50" y2="90" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="4 4"/><line x1="10" y1="50" x2="90" y2="50" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  for (const [sel, nama] of Object.entries(isiSel)) s += kecil[nama](...SEL[sel]);
  return s;
}
/** Huruf L dengan lingkaran kecil di ujung kakinya. */
const bentukL = `<polyline points="38,20 38,76 66,76" fill="none" ${garis(6)}/>` + lingkaran(77, 76, 7, false, 3);
/** Bendera: tiang di kiri, kain segitiga hitam di atas ke kanan, titik di kaki tiang. */
const bendera = ruas(36, 18, 36, 82, 4.5) + poligon([[38, 18], [72, 29], [38, 40]], true, 2) + titik(56, 80, 6);
/** Segitiga siku-siku (siku di kiri bawah) dengan lingkaran kecil di puncaknya. */
const siku = poligon([[24, 80], [24, 26], [64, 80]], false, 3.5) + lingkaran(24, 17, 7, true, 2);
/** Komposisi untuk soal rotasi seluruh isi kotak. */
const komposisiA = segitiga(24, 26, 12, true) + lingkaran(80, 50, 9) + panah(0, 40, 4);
const komposisiB = persegi(50, 20, 10, true) + bintang(78, 78, 12) + panah(90, 40, 4);
/** Belah ketupat dipotong tegak, kedua belahannya ditukar (tepi lurus jadi di luar). */
const belahUtuh = poligon([[50, 14], [86, 50], [50, 86], [14, 50]], false, 3);
const belahTukar = poligon([[14, 14], [50, 50], [14, 86]], false, 3) + poligon([[86, 14], [50, 50], [86, 86]], false, 3);
const segitigaUtuh = poligon([[50, 16], [86, 84], [14, 84]], false, 3);
// Belahan kanan (tepi lurus di kiri) pindah ke kiri, belahan kiri pindah ke kanan → bentuk "M"
const segitigaTukar = poligon([[14, 16], [50, 84], [14, 84]], false, 3) + poligon([[86, 16], [86, 84], [50, 84]], false, 3);
const segitigaTukarSalah1 = poligon([[50, 84], [14, 16], [86, 16]], false, 3); // segitiga terbalik
const segitigaTukarSalah2 = poligon([[14, 84], [14, 16], [50, 16]], false, 3) + poligon([[86, 84], [50, 16], [86, 16]], false, 3); // "W" terbalik
const segitigaBelah = poligon([[50, 16], [50, 84], [14, 84]], false, 3) + poligon([[50, 16], [86, 84], [50, 84]], false, 3);
const jajarTukar = poligon([[12, 22], [41, 22], [41, 78], [30, 78]], false, 3) + poligon([[59, 22], [70, 22], [88, 78], [59, 78]], false, 3);

// ── Gambar ──────────────────────────────────────────────────────────────────

const R = [0, 45, 90, 135, 180, 225, 270, 315];
const kecuali = (hapus) => R.filter((a) => !hapus.includes(a));
const gambar = {};

// ---------- Serial gambar: konsep ----------
// Titik hitam pindah 1 langkah (90°) searah jarum jam; garis di tengah berputar 45° searah jarum jam.
const garisPutar = (a) => putarG(a, ruas(50, 30, 50, 70, 4.5));
const titikGaris = (pos, a) => titik(...POS[pos], 7) + garisPutar(a);
gambar['serial-konsep-01'] = serial(
  [titikGaris(0, 0), titikGaris(2, 45), titikGaris(4, 90), titikGaris(6, 135), '?'],
  [titikGaris(0, 45), titikGaris(6, 0), titikGaris(0, 0), titikGaris(2, 0), titikGaris(0, 90)],
);
// Contoh paling dasar: bertambah satu tiap langkah
gambar['serial-pola-dasar'] = deret(
  [kisiTitik(1), kisiTitik(2), kisiTitik(3), kisiTitik(4), '?'],
  ['(1)', '(2)', '(3)', '(4)', '(5)'],
  { atas: ['+1', '+1', '+1', '+1'] },
);

// ---------- Penambahan elemen ----------
gambar['serial-tambah-pola'] = deret(
  [kisiTitik(1), kisiTitik(1), kisiTitik(2), kisiTitik(2), kisiTitik(3)],
  ['(1)', '(2)', '(3)', '(4)', '(5)'],
  { atas: ['+0', '+1', '+0', '+1'] },
);
// 1, 2, 4, 7, ? → 11 (bertambah 1, 2, 3, 4)
gambar['serial-tambah-01'] = serial(
  [kisiTitik(1), kisiTitik(2), kisiTitik(4), kisiTitik(7), '?'],
  [kisiTitik(10), kisiTitik(12), kisiTitik(11, { hitam: false }), kisiTitik(11), kisiTitik(9)],
);
// Jari-jari bertambah satu searah jarum jam mulai dari atas
gambar['serial-tambah-02'] = serial(
  [matahari([0]), matahari([0, 45]), matahari([0, 45, 90]), '?', matahari([0, 45, 90, 135, 180])],
  [matahari([0, 45, 90, 135]), matahari([0, 45, 90, 225]), matahari([0, 315, 270, 225]), matahari([0, 45, 90]), matahari([0, 45, 90, 135, 180])],
);
// Jumlah sisi bertambah satu: segitiga, segi-4, segi-5, segi-6, ? → segi-7
gambar['serial-tambah-03'] = serial(
  [segi(3, 50, 54, 36), segi(4, 50, 50, 36, false, 45), segi(5, 50, 52, 36), segi(6, 50, 50, 36), '?'],
  [segi(8, 50, 50, 36, false, 22.5), segi(6, 50, 50, 36), segi(7, 50, 51, 36) + titik(50, 51, 6), segi(5, 50, 52, 36), segi(7, 50, 51, 36)],
);

// ---------- Penghapusan elemen ----------
gambar['serial-kurang-pola'] = deret(
  [kisiTitik(5, { kolom: 3 }), kisiTitik(4, { kolom: 3 }), kisiTitik(4, { kolom: 3 }), kisiTitik(3, { kolom: 3 }), kisiTitik(3, { kolom: 3 })],
  ['(1)', '(2)', '(3)', '(4)', '(5)'],
  { atas: ['−1', 'tetap', '−1', 'tetap'] },
);
// Bentuk terluar hilang satu per satu
gambar['serial-kurang-01'] = serial(
  [sarang(['persegi', 'lingkaran', 'segitiga', 'titik']), sarang(['lingkaran', 'segitiga', 'titik']), sarang(['segitiga', 'titik']), '?', ''],
  [sarang(['segitiga']), sarang(['titik']), '', sarang(['lingkaran', 'titik']), sarang(['segitiga', 'titik'])],
);
// Jari-jari hilang sepasang (berseberangan) tiap langkah, berputar 45° searah jarum jam
const roda = (sudut) => lingkaran(50, 50, 9, true, 2) + sudut.map((a) => jari(50, 50, a, 16, 40)).join('');
gambar['serial-kurang-02'] = serial(
  [roda(R), roda(kecuali([0, 180])), roda(kecuali([0, 180, 45, 225])), '?', roda([])],
  [roda([45, 225]), roda([90, 270]), roda([135, 315]), roda([0, 180]), roda([90, 135, 270, 315])],
);
// Silang berkurang 2 (satu tiap sisi), titik bertambah 1
gambar['serial-kurang-03'] = serial(
  [silangTitik(5, 1), silangTitik(4, 2), silangTitik(3, 3), '?', silangTitik(1, 5)],
  [silangTitik(2, 3), silangTitik(3, 4), silangTitik(1, 4), silangTitik(2, 5), silangTitik(2, 4)],
);

// ---------- Pergerakan elemen ----------
// Peta 8 posisi: pojok ke tengah sisi = ½ langkah (45°), pojok ke pojok = 1 langkah (90°).
// Kotak di kiri, keterangan besar di kanan, supaya tetap terbaca saat diperkecil di HP.
{
  const lebar = LEBAR5;
  const tinggi = 300;
  const s5 = 196; // sisi kotak besar
  const ox = 46;
  const oy = 64;
  const ORANYE = '#b45309';
  const BIRU = '#1d4ed8';
  const P = [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]].map(([a, b]) => [ox + a * s5, oy + b * s5]);
  const teks = (x, y, t, { ukuran = 22, warna = TINTA, tebal = 700, rata = 'start' } = {}) =>
    `<text x="${x}" y="${y}" text-anchor="${rata}" font-family="${FONT}" font-size="${ukuran}" font-weight="${tebal}" fill="${warna}">${t}</text>`;
  let s = `<rect x="${ox}" y="${oy}" width="${s5}" height="${s5}" fill="#fff" stroke="${TINTA}" stroke-width="2.5"/>`;
  for (const i of [0, 1, 2]) {
    s += `<line x1="${ox + s5 / 2}" y1="${oy + s5 / 2}" x2="${P[i][0]}" y2="${P[i][1]}" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  }
  P.forEach(([x, y], i) => {
    s += `<circle cx="${x}" cy="${y}" r="16" fill="${i % 2 ? '#fff' : TINTA}" stroke="${TINTA}" stroke-width="2.5"/>`;
    s += teks(x, y + 6, i + 1, { ukuran: 17, warna: i % 2 ? TINTA : '#fff', rata: 'middle' });
  });
  // Busur 1 → 2 (½ langkah) di atas, 3 → 5 (1 langkah) di kanan
  s += `<path d="M ${P[0][0] + 14} ${P[0][1] - 22} Q ${(P[0][0] + P[1][0]) / 2} ${oy - 52} ${P[1][0] - 14} ${P[1][1] - 22}" fill="none" stroke="${ORANYE}" stroke-width="3" marker-end="url(#ujung)"/>`;
  s += teks((P[0][0] + P[1][0]) / 2, oy - 46, '½', { warna: ORANYE, rata: 'middle' });
  s += `<path d="M ${P[2][0] + 22} ${P[2][1] + 14} Q ${ox + s5 + 58} ${oy + s5 / 2} ${P[4][0] + 22} ${P[4][1] - 14}" fill="none" stroke="${BIRU}" stroke-width="3" marker-end="url(#ujungBiru)"/>`;
  s += teks(ox + s5 + 52, oy + s5 / 2 + 8, '1', { warna: BIRU, rata: 'middle' });
  // Keterangan
  const kx = 330;
  const baris = [
    ['1 → 2', '½ langkah = 45°', ORANYE],
    ['3 → 5', '1 langkah = 90°', BIRU],
    ['1 → 5', '2 langkah = 180°', TINTA],
  ];
  baris.forEach(([dari, arti, warna], i) => {
    const y = 92 + i * 76;
    s += teks(kx, y, dari, { ukuran: 20, warna });
    s += teks(kx, y + 30, arti, { ukuran: 22 });
  });
  const defs = `<defs><marker id="ujung" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${ORANYE}"/></marker>`
    + `<marker id="ujungBiru" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${BIRU}"/></marker></defs>`;
  gambar['serial-gerak-peta'] = { lebar, tinggi, svg: bungkus(lebar, tinggi, defs + s) };
}
// Contoh langkah bertambah: ½, 1, 1½, 2
gambar['serial-gerak-pola'] = deret(
  [titik(...POS[0], 8), titik(...POS[1], 8), titik(...POS[3], 8), titik(...POS[6], 8), titik(...POS[2], 8)],
  ['(1)', '(2)', '(3)', '(4)', '(5)'],
  { atas: ['½', '1', '1½', '2'] },
);
// Titik bergerak ½, 1, 1½, 2 langkah searah jarum jam: posisi 0, 1, 3, 6, ? → 2
gambar['serial-gerak-01'] = serial(
  [titik(...POS[0], 8), titik(...POS[1], 8), titik(...POS[3], 8), titik(...POS[6], 8), '?'],
  [titik(...POS[4], 8), titik(...POS[2], 8), titik(...POS[7], 8), titik(...POS[1], 8), titik(...POS[3], 8)],
);
// Titik hitam: 1 langkah searah jarum jam; lingkaran putih: ½ langkah berlawanan
const duaBenda = (h, p) => titik(...POS[h], 8) + lingkaran(...POS[p], 8);
gambar['serial-gerak-02'] = serial(
  [duaBenda(0, 5), duaBenda(2, 4), duaBenda(4, 3), duaBenda(6, 2), '?'],
  [duaBenda(0, 3), duaBenda(6, 1), duaBenda(2, 1), duaBenda(0, 1), duaBenda(1, 0)],
);
// Tanda tambah bergerak selang-seling 1 langkah lalu ½ langkah searah jarum jam: 7, 1, 2, 4, ? → 5
const plusDi = (p) => tambah(...POS[p], 9);
gambar['serial-gerak-03'] = serial(
  [plusDi(7), plusDi(1), plusDi(2), plusDi(4), '?'],
  [plusDi(5), plusDi(6), plusDi(3), plusDi(4), plusDi(0)],
);

// ---------- Perputaran elemen ----------
gambar['serial-putar-arah'] = deret(
  [panah(0), panah(45), panah(90), panah(180), panah(270)],
  ['0°', '45°', '90°', '180°', '270°'],
);
// Panah berputar 45°, 90°, 135°, 180° searah jarum jam: 0, 45, 135, 270, ? → 90
gambar['serial-putar-01'] = serial(
  [panah(0), panah(45), panah(135), panah(270), '?'],
  [panah(180), panah(315), panah(0), panah(225), panah(90)],
);
// Jarum panjang 90° searah jarum jam; jarum pendek 45° berlawanan
gambar['serial-putar-02'] = serial(
  [jam(0, 225), jam(90, 180), jam(180, 135), jam(270, 90), '?'],
  [jam(0, 135), jam(0, 45), jam(90, 45), jam(0, 90), jam(270, 45)],
);
// Bentuk F berputar 90° searah jarum jam
gambar['serial-putar-03'] = serial(
  [bentukF(0), bentukF(90), bentukF(180), '?', bentukF(0)],
  [bentukF(90), bentukF(270, true), bentukF(90, true), bentukF(270), bentukF(180)],
);

// ---------- Analogi gambar: konsep ----------
// Contoh tanpa opsi: besar putih → kecil hitam
gambar['analogi-contoh'] = analogi(
  [persegi(50, 50, 38), persegi(50, 50, 20, true), lingkaran(50, 50, 30), lingkaran(50, 50, 14, true)],
);
// Bentuk luar dan bentuk dalam bertukar
const luarDalam = (luar, dalam, luarHitam = false) => {
  const besar = {
    segitiga: segitiga(50, 56, 42, luarHitam),
    lingkaran: lingkaran(50, 50, 38, luarHitam),
    persegi: persegi(50, 50, 40, luarHitam),
    bintang: bintang(50, 54, 44, luarHitam, 0, 3),
  }[luar];
  const kcl = {
    segitiga: segitiga(50, 57, 11, false, 0, 2.5),
    lingkaran: lingkaran(50, 54, 9, false, 2.5),
    persegi: persegi(50, 56, 9, false, 0, 2.5),
    bintang: bintang(50, 54, 12, false, 0, 2.2),
  }[dalam];
  return besar + kcl;
};
gambar['analogi-konsep-01'] = analogi(
  [luarDalam('segitiga', 'lingkaran'), luarDalam('lingkaran', 'segitiga'), luarDalam('persegi', 'bintang'), '?'],
  [luarDalam('bintang', 'persegi'), luarDalam('persegi', 'bintang'), luarDalam('bintang', 'lingkaran'), luarDalam('lingkaran', 'persegi'), luarDalam('bintang', 'persegi', true)],
);
// Ditanya gambar (3): baca dari belakang. Titik di (1)→(2) jadi dua kali lipat.
const dalamPersegi = (n) => `<rect x="14" y="14" width="72" height="72" fill="none" ${garis(3)}/>` + kisiTitik(n, { kolom: 2, r: 5.5, jarak: 18 });
const dalamSegitiga = (n) => poligon([[50, 12], [90, 86], [10, 86]], false, 3) + kisiTitik(n, { kolom: 3, r: 5, jarak: 15, y0: 64 });
const dalamLingkaran = (n) => lingkaran(50, 50, 39) + kisiTitik(n, { kolom: n > 9 ? 4 : 3, r: 5, jarak: 15 });
gambar['analogi-konsep-02'] = analogi(
  [dalamPersegi(2), dalamPersegi(4), '?', dalamLingkaran(6)],
  [dalamLingkaran(12), dalamPersegi(3), dalamLingkaran(3), dalamLingkaran(4), dalamSegitiga(3)],
);

// ---------- Rotasi & pencerminan ----------
// Bandingkan: asli, putar 90°, putar 180°, cermin kiri–kanan, cermin atas–bawah
gambar['analogi-rotasi-cermin'] = deret(
  [bentukF(0), bentukF(90), bentukF(180), bentukF(0, true), cerminAB(bentukF(0))],
  ['asli', 'putar 90°', 'putar 180°', 'cermin ↔', 'cermin ↕'],
);
gambar['analogi-rotasi-01'] = analogi(
  [bendera, putarG(90, bendera), bentukL, '?'],
  [putarG(-90, bentukL), putarG(90, bentukL), cerminKK(bentukL), putarG(180, bentukL), cerminKK(putarG(90, bentukL))],
);
gambar['analogi-rotasi-02'] = analogi(
  [siku, cerminKK(siku), bendera, '?'],
  [putarG(180, bendera), cerminAB(bendera), bendera, putarG(90, bendera), cerminKK(bendera)],
);
gambar['analogi-rotasi-03'] = analogi(
  [komposisiA, putarG(-90, komposisiA), komposisiB, '?'],
  [putarG(90, komposisiB), cerminKK(komposisiB), persegi(20, 50, 10, true) + bintang(78, 22, 12) + panah(90, 40, 4), putarG(-90, komposisiB), putarG(180, komposisiB)],
);

// ---------- Warna, posisi & bentuk ----------
const P1 = [[0, 0], [0, 1], [1, 2], [2, 0]];
const P3 = [[0, 0], [1, 1], [1, 2], [2, 1]];
const P3balik = balikPetak(P3);
gambar['analogi-warna-01'] = analogi(
  [petak3(P1), petak3(balikPetak(P1)), petak3(P3), '?'],
  [
    petak3(P3),
    petak3(P3balik),
    petak3(P3balik.map(([b, k]) => [b, 2 - k])),
    petak3(P3balik.filter(([b, k]) => !(b === 2 && k === 2))),
    petak3(P3.map(([b, k]) => [k, 2 - b])),
  ],
);
// Pojok kiri atas ↔ kanan bawah bertukar; dua sel lain tetap
gambar['analogi-posisi-contoh'] = deret(
  [petak2({ ka: 'segitiga', kn: 'lingkaran', kb: 'persegi', nb: 'bintang' }), petak2({ ka: 'bintang', kn: 'lingkaran', kb: 'persegi', nb: 'segitiga' })],
  ['(1)', '(2)'],
  { kanvas: LEBAR5, lebarKotak: 180, sela: 64, panahSela: true },
);
gambar['analogi-posisi-01'] = analogi(
  [
    petak2({ ka: 'segitiga', kn: 'lingkaran', kb: 'persegi', nb: 'bintang' }),
    petak2({ ka: 'bintang', kn: 'lingkaran', kb: 'persegi', nb: 'segitiga' }),
    petak2({ ka: 'belah', kn: 'tambah', kb: 'bulat', nb: 'segienam' }),
    '?',
  ],
  [
    petak2({ ka: 'segienam', kn: 'tambah', kb: 'bulat', nb: 'belah' }),
    petak2({ ka: 'bulat', kn: 'belah', kb: 'segienam', nb: 'tambah' }),
    petak2({ ka: 'tambah', kn: 'belah', kb: 'segienam', nb: 'bulat' }),
    petak2({ ka: 'belah', kn: 'bulat', kb: 'tambah', nb: 'segienam' }),
    petak2({ ka: 'tambah', kn: 'segienam', kb: 'belah', nb: 'bulat' }),
  ],
);
// Bentuk dipotong tegak di tengah, belahan kiri & kanan bertukar tempat
gambar['analogi-bentuk-01'] = analogi(
  [belahUtuh, belahTukar, segitigaUtuh, '?'],
  [segitigaTukarSalah1, segitigaBelah, segitigaTukarSalah2, jajarTukar, segitigaTukar],
);
// Putar 90° searah jarum jam, lalu warna dibalik
gambar['analogi-gabungan-01'] = analogi(
  [
    panahBlok(50, 26, 20, 90, true) + lingkaran(22, 78, 10),
    panahBlok(74, 50, 20, 180, false) + lingkaran(22, 22, 10, true),
    segitiga(75, 27, 14, true) + persegi(50, 78, 11),
    '?',
  ],
  [
    segitiga(75, 75, 14, true, 90) + persegi(22, 50, 11),
    segitiga(75, 27, 14, false) + persegi(50, 78, 11, true),
    segitiga(75, 75, 14, false, 90) + persegi(22, 50, 11, true),
    segitiga(25, 25, 14, false, 270) + persegi(78, 50, 11, true),
    segitiga(25, 27, 14, false) + persegi(50, 78, 11, true),
  ],
);

// ── Tulis ───────────────────────────────────────────────────────────────────

mkdirSync(OUT, { recursive: true });
for (const [nama, g] of Object.entries(gambar)) {
  writeFileSync(join(OUT, `${nama}.svg`), g.svg);
  console.log(`${nama}.svg  ${g.lebar}×${g.tinggi}`);
}
