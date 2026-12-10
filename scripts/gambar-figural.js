// Membuat SVG ilustrasi materi figural TIU (serial gambar & analogi gambar) di
// materi/gambar/figural/. Jalankan: node scripts/gambar-figural.js
//
// Ilustrasi digambar dari data di bawah supaya garisnya tajam saat diperbesar di HP dan mudah
// diperbaiki: ubah datanya, jalankan ulang, lalu cocokkan `width`/`height` yang dicetak dengan
// blok gambar di materi/tiu.json. Gambar soal latihan (soal-*.svg) tidak dibuat di sini: itu
// jiplakan bingkai video kelas, lihat scripts/jiplak-figural.py.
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

/** Bentuk "F" (tidak simetris), dipakai untuk ilustrasi rotasi & cermin. */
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

/** Contoh analogi tanpa opsi: (1) : (2) = (3) : (4). */
function analogi(soal) {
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
  const tinggi = TEPI + KOTAK + 34;
  return { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s) };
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

// ── Petak 2×2 ───────────────────────────────────────────────────────────────

/** Bentuk kecil di petak 2×2 (pusat sel: 30/70). */
const SEL = { ka: [30, 30], kn: [70, 30], kb: [30, 70], nb: [70, 70] };
const kecil = {
  segitiga: (x, y) => segitiga(x, y + 2, 14, true),
  lingkaran: (x, y) => lingkaran(x, y, 11),
  persegi: (x, y) => persegi(x, y, 14, true),
  bintang: (x, y) => bintang(x, y, 15),
};
function petak2(isiSel) {
  let s = `<line x1="50" y1="10" x2="50" y2="90" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="4 4"/><line x1="10" y1="50" x2="90" y2="50" stroke="#9ca3af" stroke-width="1.5" stroke-dasharray="4 4"/>`;
  for (const [sel, nama] of Object.entries(isiSel)) s += kecil[nama](...SEL[sel]);
  return s;
}

// ── Gambar ──────────────────────────────────────────────────────────────────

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

// ---------- Penghapusan elemen ----------
gambar['serial-kurang-pola'] = deret(
  [kisiTitik(5, { kolom: 3 }), kisiTitik(4, { kolom: 3 }), kisiTitik(4, { kolom: 3 }), kisiTitik(3, { kolom: 3 }), kisiTitik(3, { kolom: 3 })],
  ['(1)', '(2)', '(3)', '(4)', '(5)'],
  { atas: ['−1', 'tetap', '−1', 'tetap'] },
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

// ---------- Perputaran elemen ----------
gambar['serial-putar-arah'] = deret(
  [panah(0), panah(45), panah(90), panah(180), panah(270)],
  ['0°', '45°', '90°', '180°', '270°'],
);

// ---------- Analogi gambar: konsep ----------
// Contoh tanpa opsi: besar putih → kecil hitam
gambar['analogi-contoh'] = analogi(
  [persegi(50, 50, 38), persegi(50, 50, 20, true), lingkaran(50, 50, 30), lingkaran(50, 50, 14, true)],
);

// ---------- Rotasi & pencerminan ----------
// Bandingkan: asli, putar 90°, putar 180°, cermin kiri–kanan, cermin atas–bawah
gambar['analogi-rotasi-cermin'] = deret(
  [bentukF(0), bentukF(90), bentukF(180), bentukF(0, true), cerminAB(bentukF(0))],
  ['asli', 'putar 90°', 'putar 180°', 'cermin ↔', 'cermin ↕'],
);

// ---------- Warna, posisi & bentuk ----------
// Pojok kiri atas ↔ kanan bawah bertukar; dua sel lain tetap
gambar['analogi-posisi-contoh'] = deret(
  [petak2({ ka: 'segitiga', kn: 'lingkaran', kb: 'persegi', nb: 'bintang' }), petak2({ ka: 'bintang', kn: 'lingkaran', kb: 'persegi', nb: 'segitiga' })],
  ['(1)', '(2)'],
  { kanvas: LEBAR5, lebarKotak: 180, sela: 64, panahSela: true },
);

// ── Tulis ───────────────────────────────────────────────────────────────────

mkdirSync(OUT, { recursive: true });
for (const [nama, g] of Object.entries(gambar)) {
  writeFileSync(join(OUT, `${nama}.svg`), g.svg);
  console.log(`${nama}.svg  ${g.lebar}×${g.tinggi}`);
}
