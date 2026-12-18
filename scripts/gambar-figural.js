// Membuat SVG ilustrasi materi figural TIU (serial gambar, analogi gambar, penalaran matriks) di
// materi/gambar/figural/. Jalankan: node scripts/gambar-figural.js
//
// Ilustrasi digambar dari data di bawah supaya garisnya tajam saat diperbesar di HP dan mudah
// diperbaiki: ubah datanya, jalankan ulang, lalu cocokkan `width`/`height` yang dicetak dengan
// blok gambar di materi/tiu.json. Gambar soal latihan (soal-*.svg) tidak dibuat di sini: itu
// jiplakan video atau PDF kelas, lihat scripts/jiplak-figural.py.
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

const kotak = (x, y, isiK, { tebal = 2.5, latar = '#fff', ukuran = KOTAK, tepi = TINTA } = {}) =>
  `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="${ukuran}" height="${ukuran}" fill="${latar}" stroke="${tepi}" stroke-width="${tebal}"/>`
  + `<svg x="0" y="0" width="${ukuran}" height="${ukuran}" viewBox="0 0 100 100" overflow="hidden">${isiK}</svg></g>`;
const tanya = `<text x="50" y="66" text-anchor="middle" font-family="${FONT}" font-size="48" font-weight="700" fill="${TINTA}">?</text>`;
const label = (x, y, t, besar = false) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${besar ? 19 : 16}" font-weight="700" fill="${TINTA}">${t}</text>`;
const pemisah = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="34" font-weight="700" fill="${TINTA}">${t}</text>`;

const ORANYE = '#b45309';
const BIRU = '#1d4ed8';
const ABU = '#9ca3af';
const HIJAU = '#15803d'; // bingkai kotak jawaban
// Ujung panah garis: mO oranye, mB biru, mA abu-abu, mK oranye kecil (untuk panah pendek di dalam kotak).
const ujung = (id, warna, ukuran = 5) => `<marker id="${id}" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="${ukuran}" markerHeight="${ukuran}" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="${warna}"/></marker>`;
const DEFS = `<defs>${ujung('mO', ORANYE)}${ujung('mB', BIRU)}${ujung('mA', '#6b7280', 4)}${ujung('mK', ORANYE, 3.2)}</defs>`;

function bungkus(lebar, tinggi, isiS) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lebar}" height="${tinggi}" viewBox="0 0 ${lebar} ${tinggi}">`
    + `<rect width="${lebar}" height="${tinggi}" fill="#fff"/>${isiS.includes('url(#m') ? DEFS : ''}${isiS}</svg>\n`;
}

const BINGKAI_JAWABAN = { tepi: HIJAU, tebal: 6 };

/** Teks bebas (keterangan di luar kotak). */
const tulisan = (x, y, t, { ukuran = 21, warna = ORANYE, rata = 'middle' } = {}) =>
  `<text x="${r1(x)}" y="${r1(y)}" text-anchor="${rata}" font-family="${FONT}" font-size="${ukuran}" font-weight="700" fill="${warna}">${t}</text>`;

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
function deret(isiKotak, labels, { atas = [], lebarKotak = KOTAK, kanvas = 0, sela = JARAK, panahSela = false, jawab = -1 } = {}) {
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
    s += kotak(x, yKotak, k === '?' ? tanya : k, i === jawab ? { ukuran: lebarKotak, ...BINGKAI_JAWABAN } : { ukuran: lebarKotak });
    // `jawab`: indeks kotak jawaban, dibingkai hijau
    if (i === jawab) s += tulisan(x + lebarKotak / 2, yKotak + lebarKotak + 21, labels[i], { ukuran: 18, warna: HIJAU });
    else if (labels[i]) s += label(x + lebarKotak / 2, yKotak + lebarKotak + 20, labels[i], lebarKotak > KOTAK);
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

// ── Ilustrasi poin materi ───────────────────────────────────────────────────

/**
 * Kotak-kotak besar dengan panah di antaranya; `teks[i]` = keterangan perubahan di atas panah ke-i
 * ('\n' untuk dua baris). Dipakai untuk pasangan sebelum → sesudah.
 */
function alur(isiKotak, { teks = [], labels = [], ukuran = 130, sela = 130, kanvas = LEBAR5 } = {}) {
  const n = isiKotak.length;
  const isiLebar = TEPI * 2 + n * ukuran + (n - 1) * sela;
  const lebar = Math.max(isiLebar, kanvas);
  const geser = (lebar - isiLebar) / 2;
  const yPanah = TEPI + ukuran / 2 + 16;
  let s = '';
  isiKotak.forEach((k, i) => {
    const x = geser + TEPI + i * (ukuran + sela);
    s += kotak(x, TEPI, k === '?' ? tanya : k, { ukuran });
    if (labels[i]) s += label(x + ukuran / 2, TEPI + ukuran + 22, labels[i], true);
    if (i < n - 1) {
      s += `<line x1="${x + ukuran + 12}" y1="${yPanah}" x2="${x + ukuran + sela - 14}" y2="${yPanah}" stroke="${ORANYE}" stroke-width="3" marker-end="url(#mO)"/>`;
      const baris = String(teks[i] || '').split('\n').filter(Boolean);
      baris.forEach((b, j) => { s += tulisan(x + ukuran + sela / 2, yPanah - 14 - (baris.length - 1 - j) * 24, b); });
    }
  });
  const tinggi = TEPI + ukuran + (labels.some(Boolean) ? 36 : TEPI);
  return { lebar, tinggi, svg: bungkus(lebar, tinggi, s) };
}

/**
 * Analogi (1) : (2) = (3) : (4) dengan busur panah urutan berpikir.
 * `busur`: [{dari, ke, teks, warna: 'biru'|'oranye', bawah}] (indeks kotak 0–3).
 * `jawab`: baris kedua yang menunjukkan jawabannya, {asal: nomor kotak, teks: aturan, isi, ke: nomor kotak}.
 */
function analogiArah(soal, busur, jawab) {
  const sela = [26, 40, 26];
  const lebarAtas = KOTAK * 4 + sela.reduce((a, b) => a + b, 0);
  const yK = TEPI + (busur.some((b) => !b.bawah) ? 62 : 0);
  const xs = [];
  let x = (LEBAR5 - lebarAtas) / 2;
  let s = '';
  soal.forEach((k, i) => {
    xs.push(x);
    s += kotak(x, yK, k === '?' ? tanya : k);
    s += label(x + KOTAK / 2, yK + KOTAK + 20, `(${i + 1})`);
    x += KOTAK;
    if (i < 3) {
      s += pemisah(x + sela[i] / 2, yK + KOTAK / 2 + 12, i === 1 ? '=' : ':');
      x += sela[i];
    }
  });
  let tinggi = yK + KOTAK + 34;
  for (const b of busur) {
    const warna = b.warna === 'biru' ? BIRU : ORANYE;
    const xa = xs[b.dari] + KOTAK / 2;
    const xb = xs[b.ke] + KOTAK / 2;
    const arah = Math.sign(xb - xa);
    const x1 = xa + arah * 10;
    const x2 = xb - arah * 10;
    const jauh = Math.abs(xb - xa) > 150;
    const h = jauh ? 30 : 22; // tinggi puncak busur
    const y0 = b.bawah ? yK + KOTAK + 30 : yK - 4;
    const yc = b.bawah ? y0 + 2 * h : y0 - 2 * h;
    s += `<path d="M ${x1} ${y0} Q ${(x1 + x2) / 2} ${yc} ${x2} ${y0}" fill="none" stroke="${warna}" stroke-width="3" marker-end="url(#${b.warna === 'biru' ? 'mB' : 'mO'})"/>`;
    const yT = b.bawah ? y0 + h + 26 : y0 - h - 10;
    s += tulisan((x1 + x2) / 2, yT, b.teks, { warna });
    if (b.bawah) tinggi = Math.max(tinggi, yT + 12);
  }
  if (jawab) {
    const sisi = 118;
    const celah = 178;
    const xA = (LEBAR5 - 2 * sisi - celah) / 2;
    const xB = xA + sisi + celah;
    const y = tinggi + 20;
    const yP = y + sisi / 2 + 16;
    const baris = jawab.teks.split('\n');
    s += `<line x1="${TEPI}" y1="${tinggi + 3}" x2="${LEBAR5 - TEPI}" y2="${tinggi + 3}" stroke="#d1d5db" stroke-width="1.5"/>`;
    s += kotak(xA, y, soal[jawab.asal - 1], { ukuran: sisi }) + label(xA + sisi / 2, y + sisi + 23, `(${jawab.asal})`, true);
    s += `<line x1="${xA + sisi + 12}" y1="${yP}" x2="${xB - 14}" y2="${yP}" stroke="${ORANYE}" stroke-width="3" marker-end="url(#mO)"/>`;
    baris.forEach((t, j) => { s += tulisan(xA + sisi + celah / 2, yP - 14 - (baris.length - 1 - j) * 24, t); });
    s += kotak(xB, y, jawab.isi, { ukuran: sisi, ...BINGKAI_JAWABAN }) + tulisan(xB + sisi / 2, y + sisi + 25, `jawaban (${jawab.ke})`, { warna: HIJAU });
    tinggi = y + sisi + 38;
  }
  return { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s) };
}

/** Panah garis kecil berpusat di (x, y) menunjuk ke arah sudut. */
function panahKecil(x, y, sudut, panjang = 34, w = 4.5) {
  const h = panjang / 2;
  const isiP = `<line x1="${x}" y1="${y + h}" x2="${x}" y2="${y - h + 3}" ${garis(w)}/>`
    + `<polyline points="${x - 9},${y - h + 10} ${x},${y - h} ${x + 9},${y - h + 10}" fill="none" ${garis(w)}/>`;
  return putarG(sudut, isiP, x, y);
}
/** Garis sumbu cermin putus-putus: 'tegak' (cermin kiri–kanan) atau 'datar' (atas–bawah). */
const sumbu = (arah) => (arah === 'tegak'
  ? `<line x1="50" y1="4" x2="50" y2="96" stroke="${ABU}" stroke-width="2" stroke-dasharray="5 4"/>`
  : `<line x1="4" y1="50" x2="96" y2="50" stroke="${ABU}" stroke-width="2" stroke-dasharray="5 4"/>`);
/** Bekas posisi semula: lingkaran abu-abu putus-putus. */
const bekas = (x, y, r = 8) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="none" stroke="${ABU}" stroke-width="2" stroke-dasharray="3 3"/>`;
/** Penanda elemen yang baru muncul: lingkaran oranye putus-putus. */
const baru = (x, y, r = 13) => `<circle cx="${r1(x)}" cy="${r1(y)}" r="${r}" fill="none" stroke="${ORANYE}" stroke-width="2.5" stroke-dasharray="4 3"/>`;
const tanpaIsi = (svg) => svg.replace('fill="#fff"', 'fill="none"');

/** Komposisi rotasi/cermin: panah kecil di pojok kiri atas menghadap kanan, titik di pojok kanan bawah. */
const komRotasi = panahKecil(30, 30, 90) + titik(72, 72, 8);
/** Komposisi warna: lingkaran (hitam), segitiga & persegi (putih). `balik` membalik semua warna. */
const komWarna = ({ balik = false, segitigaHitam = false } = {}) =>
  lingkaran(30, 31, 14, !balik) + segitiga(70, 35, 18, balik || segitigaHitam) + persegi(50, 72, 16, balik);
/** Komposisi jebakan cermin: separuh kiri hitam, titik hitam di kanan atas. */
const komSeparuh = ({ balik = false } = {}) => (balik
  ? `<rect x="50" y="0" width="50" height="100" fill="${TINTA}"/>${lingkaran(75, 28, 8, false, 2)}`
  : `<rect x="0" y="0" width="50" height="100" fill="${TINTA}"/>${titik(75, 28, 8)}`);
/** Tiga bentuk melingkar untuk urutan searah jarum jam, dengan panah baca searah jarum jam di tengah. */
const komUrutan = segitiga(50, 22, 13, true) + lingkaran(76, 72, 11) + persegi(24, 72, 12, true);
const panahBaca = `<path d="M 50 39 A 11 11 0 1 1 39 50" fill="none" stroke="${ABU}" stroke-width="2.5" marker-end="url(#mA)"/>`;
/** Orang (biru muda) yang dibayangkan berdiri di dalam gambar, dilihat dari belakang. */
const orang = (() => {
  const g = `stroke="#60a5fa" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  return `<circle cx="50" cy="22" r="9" ${g}/><line x1="50" y1="31" x2="50" y2="62" ${g}/>`
    + `<polyline points="27,54 50,41 73,54" ${g}/><polyline points="36,86 50,62 64,86" ${g}/>`;
})();
const benda = persegi(78, 58, 9, true);

/** Belah ketupat dipotong tegak, kedua belahannya ditukar (tepi lurus jadi di luar). */
const belahUtuh = poligon([[50, 14], [86, 50], [50, 86], [14, 50]], false, 3);
const belahTukar = poligon([[14, 14], [50, 50], [14, 86]], false, 3) + poligon([[86, 14], [50, 50], [86, 86]], false, 3);
/** Bentuk besar di luar, bentuk kecil di dalam. */
const luarDalam = (luar, dalam) => {
  const besar = { segitiga: segitiga(50, 56, 42), lingkaran: lingkaran(50, 50, 38) }[luar];
  const kcl = { segitiga: segitiga(50, 55, 13, true), lingkaran: lingkaran(50, 54, 10, true) }[dalam];
  return besar + kcl;
};
/** Bersarang: persegi ⊃ lingkaran ⊃ segitiga ⊃ titik; `ada` = bagian yang masih tampil. */
function sarang(ada) {
  let s = '';
  if (ada.includes('persegi')) s += `<rect x="12" y="12" width="76" height="76" fill="none" ${garis(3)}/>`;
  if (ada.includes('lingkaran')) s += `<circle cx="50" cy="50" r="33" fill="none" ${garis(3)}/>`;
  if (ada.includes('segitiga')) s += tanpaIsi(poligon(sudutSegi(3, 50, 53, 24), false));
  if (ada.includes('titik')) s += titik(50, 55, 5.5);
  return s;
}
/** Ruas dari titik pusat ke arah sudut tertentu (jari-jari a sampai b). */
function jari(x, y, sudut, a, b, w = 3.5) {
  const t = (sudut * Math.PI) / 180;
  return ruas(x + a * Math.sin(t), y - a * Math.cos(t), x + b * Math.sin(t), y - b * Math.cos(t), w);
}
/** Jarum jam: jarum panjang & pendek di dalam piringan. */
const jam = (panjang, pendek) => lingkaran(50, 50, 40, false, 2.5) + jari(50, 50, panjang, 0, 33, 4) + jari(50, 50, pendek, 0, 21, 6.5) + titik(50, 50, 4.5);
/** Huruf L dengan lingkaran kecil di ujung kakinya. */
const bentukL = `<polyline points="38,20 38,76 66,76" fill="none" ${garis(6)}/>` + lingkaran(77, 76, 7, false, 3);
/** Titik pindah `banyak` posisi searah jarum jam dari POS[dari]: bekas, jejak panah, dan posisi akhir. */
function jejak(dari, banyak) {
  const dalam = ([x, y]) => [50 + (x - 50) * 0.6, 50 + (y - 50) * 0.6];
  const pts = Array.from({ length: banyak + 1 }, (_, i) => dalam(POS[(dari + i) % 8]));
  const akhir = POS[(dari + banyak) % 8];
  return bekas(...POS[dari]) + titik(...akhir, 8)
    + `<polyline points="${pts.map(([a, b]) => `${r1(a)},${r1(b)}`).join(' ')}" fill="none" stroke="${ORANYE}" stroke-width="3" stroke-linejoin="round" marker-end="url(#mK)"/>`;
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
// Deret yang sama, sudah terisi jawabannya
gambar['serial-konsep-01-jawaban'] = deret(
  [titikGaris(0, 0), titikGaris(2, 45), titikGaris(4, 90), titikGaris(6, 135), titikGaris(0, 0)],
  ['(1)', '(2)', '(3)', '(4)', 'jawaban C'],
  { jawab: 4 },
);
// Contoh paling dasar: bertambah satu tiap langkah
gambar['serial-pola-dasar'] = deret(
  [kisiTitik(1), kisiTitik(2), kisiTitik(3), kisiTitik(4), kisiTitik(5, { kolom: 5, jarak: 17 })],
  ['(1)', '(2)', '(3)', '(4)', 'jawaban'],
  { atas: ['+1', '+1', '+1', '+1'], jawab: 4 },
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

// ---------- Analogi: arah membaca hubungan ----------
// Biru = cari aturan pada pasangan yang lengkap; oranye = terapkan ke pasangan bertanda tanya.
gambar['analogi-arah-4'] = analogiArah(
  [persegi(50, 50, 38), persegi(50, 50, 20, true), lingkaran(50, 50, 30), '?'],
  [{ dari: 0, ke: 1, teks: 'cari aturan', warna: 'biru' }, { dari: 2, ke: 3, teks: 'terapkan' }],
  { asal: 3, teks: 'mengecil,\njadi hitam', isi: lingkaran(50, 50, 16, true), ke: 4 },
);
gambar['analogi-arah-3'] = analogiArah(
  [panah(0), panah(90), '?', panah(180)],
  [{ dari: 1, ke: 0, teks: 'cari aturan', warna: 'biru' }, { dari: 3, ke: 2, teks: 'terapkan' }],
  { asal: 4, teks: 'putar 90°\nke kiri', isi: panah(90), ke: 3 },
);
// (1) → (2) dua perubahan (putar 180° + warna dibalik), (1) → (3) hanya satu: tambah titik
{
  const atas = (hitam, dot) => segitiga(50, 56, 38, hitam) + (dot ? lingkaran(50, 62, 7, !hitam, 2) : '');
  const bawah = (dot) => segitiga(50, 44, 38, true, 180) + (dot ? lingkaran(50, 38, 7, false, 2) : '');
  gambar['analogi-arah-silang'] = analogiArah(
    [atas(false, false), bawah(false), atas(false, true), '?'],
    [{ dari: 0, ke: 2, teks: 'cari aturan', warna: 'biru' }, { dari: 1, ke: 3, teks: 'terapkan', bawah: true }],
    { asal: 2, teks: 'tambah titik', isi: bawah(true), ke: 4 },
  );
}

// ---------- Analogi: jenis hubungan (pasangan sebelum → sesudah) ----------
gambar['analogi-jenis-rotasi'] = alur([komRotasi, putarG(90, komRotasi)], { teks: ['putar 90°'] });
gambar['analogi-jenis-cermin'] = alur([komRotasi, sumbu('tegak') + cerminKK(komRotasi)], { teks: ['cermin ↔'] });
gambar['analogi-jenis-warna'] = alur([komWarna(), komWarna({ balik: true })], { teks: ['warna\ndibalik'] });
gambar['analogi-jenis-ukuran'] = alur([segitiga(50, 56, 40) + titik(50, 62, 6), segitiga(50, 56, 20) + titik(50, 59, 3.5)], { teks: ['mengecil'] });
gambar['analogi-jenis-jumlah'] = alur([kisiTitik(2, { r: 7, jarak: 24 }), kisiTitik(4, { kolom: 2, r: 7, jarak: 24 })], { teks: ['+2 titik'] });
gambar['analogi-jenis-posisi'] = alur(
  [segitiga(28, 54, 18, true) + lingkaran(72, 50, 14), lingkaran(28, 50, 14) + segitiga(72, 54, 18, true)],
  { teks: ['bertukar\ntempat'] },
);
gambar['analogi-jenis-bentuk'] = alur([belahUtuh, belahTukar], { teks: ['dibelah,\nditukar'] });

// ---------- Rotasi & pencerminan ----------
gambar['analogi-rotasi-sudut'] = deret(
  [komRotasi, putarG(90, komRotasi), putarG(180, komRotasi), putarG(270, komRotasi)],
  ['asli', '90°', '180°', '270°'],
  { atas: ['+90°', '+90°', '+90°'], kanvas: LEBAR5 },
);
gambar['analogi-cermin-dua'] = deret(
  [komRotasi, sumbu('tegak') + cerminKK(komRotasi), sumbu('datar') + cerminAB(komRotasi)],
  ['asli', 'cermin ↔', 'cermin ↕'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);
gambar['analogi-urutan'] = deret(
  [komUrutan + panahBaca, putarG(90, komUrutan) + panahBaca, cerminKK(komUrutan) + panahBaca],
  ['asli', 'putar 90°', 'cermin ↔'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);
// Titik di pojok kiri atas: putar 180° → pojok seberang (diagonal); cermin → hanya ke sisi seberang
{
  const pindah = (x, y) => {
    const d = Math.hypot(x - 25, y - 25);
    const [ux, uy] = [(x - 25) / d, (y - 25) / d];
    return bekas(25, 25) + titik(x, y, 9)
      + `<line x1="${r1(25 + ux * 12)}" y1="${r1(25 + uy * 12)}" x2="${r1(x - ux * 15)}" y2="${r1(y - uy * 15)}" stroke="#6b7280" stroke-width="2.5" stroke-dasharray="4 3" marker-end="url(#mA)"/>`;
  };
  gambar['analogi-180-cermin'] = deret(
    [titik(25, 25, 9), pindah(75, 75), pindah(75, 25), pindah(25, 75)],
    ['asli', 'putar 180°', 'cermin ↔', 'cermin ↕'],
    { kanvas: LEBAR5 },
  );
}
gambar['analogi-orang'] = deret(
  [orang + benda, putarG(90, orang + benda), orang + cerminKK(benda)],
  ['asli', 'putar 90°', 'cermin ↔'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);

// ---------- Warna, posisi & bentuk ----------
gambar['analogi-warna'] = deret(
  [komWarna(), komWarna({ balik: true }), komWarna({ segitigaHitam: true })],
  ['asli', 'semua dibalik', 'hanya segitiga'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);
gambar['analogi-warna-jebakan'] = deret(
  [komSeparuh(), cerminKK(komSeparuh()), komSeparuh({ balik: true })],
  ['asli', 'cermin ↔', 'warna dibalik'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);
gambar['analogi-bentuk-luar-dalam'] = alur([luarDalam('segitiga', 'lingkaran'), luarDalam('lingkaran', 'segitiga')], { teks: ['luar–dalam\nbertukar'] });
gambar['analogi-bentuk-gabung'] = alur(
  [segitiga(28, 54, 19) + segitiga(72, 46, 19, false, 180), segitiga(50, 50, 34) + tanpaIsi(segitiga(50, 50, 34, false, 180))],
  { teks: ['digabung'] },
);
gambar['analogi-bentuk-tumpuk'] = alur(
  [lingkaran(42, 42, 24) + persegi(62, 62, 26, true), persegi(62, 62, 26, true) + lingkaran(42, 42, 24)],
  { teks: ['tumpukan\nditukar'] },
);
gambar['analogi-gabungan'] = alur(
  [komWarna(), putarG(90, komWarna()), putarG(90, komWarna({ balik: true }))],
  { teks: ['putar 90°', 'warna\ndibalik'], ukuran: 104, sela: 116 },
);

// ---------- Serial: empat pola dasar ----------
const urut4 = ['(1)', '(2)', '(3)', '(4)'];
gambar['serial-pola-kurang'] = deret([kisiTitik(4), kisiTitik(3), kisiTitik(2), kisiTitik(1)], urut4, { atas: ['−1', '−1', '−1'], kanvas: LEBAR5 });
gambar['serial-pola-gerak'] = deret([0, 1, 2, 3].map((p) => titik(...POS[p], 8)), urut4, { atas: ['½', '½', '½'], kanvas: LEBAR5 });
gambar['serial-pola-putar'] = deret([panah(0), panah(90), panah(180), panah(270)], urut4, { atas: ['90°', '90°', '90°'], kanvas: LEBAR5 });

// ---------- Serial: penambahan ----------
gambar['serial-tambah-tetap'] = deret([1, 3, 5, 7].map((n) => kisiTitik(n)), urut4, { atas: ['+2', '+2', '+2'], kanvas: LEBAR5 });
gambar['serial-tambah-cepat'] = deret([1, 2, 4, 7].map((n) => kisiTitik(n)), urut4, { atas: ['+1', '+2', '+3'], kanvas: LEBAR5 });
{
  const urutan = [['ka', 'lingkaran'], ['kn', 'segitiga'], ['kb', 'persegi'], ['nb', 'bintang']];
  const sampai = (n) => urutan.slice(0, n).map(([sel, nama]) => kecil[nama](...SEL[sel])).join('');
  gambar['serial-tambah-baru'] = deret([1, 2, 3, 4].map(sampai), urut4, { atas: ['+1', '+1', '+1'], kanvas: LEBAR5 });
  // Titik baru muncul di pojok berikutnya searah jarum jam (ditandai lingkaran oranye)
  const pojok = [0, 2, 4, 6];
  const sudah = (n) => pojok.slice(0, n).map((p) => titik(...POS[p], 8)).join('') + baru(...POS[pojok[n - 1]]);
  gambar['serial-tambah-posisi'] = deret([1, 2, 3, 4].map(sudah), urut4, { atas: ['+1', '+1', '+1'], kanvas: LEBAR5 });
}

// ---------- Serial: penghapusan ----------
gambar['serial-kurang-tetap'] = deret(
  [10, 8, 6, 4].map((n) => kisiTitik(n, { kolom: 5, jarak: 16, r: 5.5 })),
  urut4,
  { atas: ['−2', '−2', '−2'], kanvas: LEBAR5 },
);
gambar['serial-kurang-urutan'] = deret(
  [['persegi', 'lingkaran', 'segitiga', 'titik'], ['lingkaran', 'segitiga', 'titik'], ['segitiga', 'titik'], ['titik']].map(sarang),
  urut4,
  { atas: ['−1', '−1', '−1'], kanvas: LEBAR5 },
);
{
  const dua = (nTitik, nGaris) => {
    let s = kisiTitik(nTitik, { y0: 30, jarak: 18 });
    for (let i = 0; i < nGaris; i++) {
      const x = 50 - ((nGaris - 1) * 16) / 2 + i * 16;
      s += ruas(x, 56, x, 82, 4);
    }
    return s;
  };
  gambar['serial-kurang-dua'] = deret([dua(4, 1), dua(3, 2), dua(2, 3), dua(1, 4)], urut4, { kanvas: LEBAR5 });
}

// ---------- Serial: pergerakan ----------
gambar['serial-gerak-langkah'] = deret([jejak(0, 1), jejak(0, 2), jejak(0, 4), jejak(0, 6)], ['½ langkah', '1 langkah', '2 langkah', '3 langkah'], { kanvas: LEBAR5 });
gambar['serial-gerak-searah'] = deret([1, 3, 5, 7].map((p) => titik(...POS[p], 8)), ['atas', 'kanan', 'bawah', 'kiri'], { kanvas: LEBAR5 });
gambar['serial-gerak-berlawanan'] = deret([1, 7, 5, 3].map((p) => titik(...POS[p], 8)), ['atas', 'kiri', 'bawah', 'kanan'], { kanvas: LEBAR5 });
gambar['serial-gerak-tetap'] = deret([0, 2, 4, 6].map((p) => titik(...POS[p], 8)), urut4, { atas: ['1', '1', '1'], kanvas: LEBAR5 });
gambar['serial-gerak-seling'] = deret([0, 2, 3, 5, 6].map((p) => titik(...POS[p], 8)), ['(1)', '(2)', '(3)', '(4)', '(5)'], { atas: ['1', '½', '1', '½'] });
gambar['serial-gerak-diam'] = deret([0, 0, 2, 2, 4].map((p) => titik(...POS[p], 8)), ['(1)', '(2)', '(3)', '(4)', '(5)'], { atas: ['diam', '1', 'diam', '1'] });
// Titik hitam 1 langkah searah jarum jam; lingkaran putih ½ langkah berlawanan arah
gambar['serial-gerak-dua'] = deret(
  [[0, 4], [2, 3], [4, 2], [6, 1]].map(([h, p]) => titik(...POS[h], 8) + lingkaran(...POS[p], 8, false, 3)),
  urut4,
  { kanvas: LEBAR5 },
);

// ---------- Serial: perputaran ----------
gambar['serial-putar-tetap'] = deret([0, 270, 180, 90].map((a) => panah(a)), urut4, { atas: ['90°', '90°', '90°'], kanvas: LEBAR5 });
gambar['serial-putar-bertambah'] = deret([0, 45, 135, 270, 90].map((a) => panah(a)), ['(1)', '(2)', '(3)', '(4)', '(5)'], { atas: ['45°', '90°', '135°', '180°'] });
// Jarum panjang 90° searah jarum jam, jarum pendek 90° berlawanan arah
gambar['serial-putar-dua'] = deret([[0, 90], [90, 0], [180, 270], [270, 180]].map(([p, d]) => jam(p, d)), urut4, { kanvas: LEBAR5 });
gambar['serial-putar-berubah'] = deret(
  [1, 2, 3, 4].map((n, i) => panahKecil(50, 58, 90 * i, 40) + kisiTitik(n, { y0: 14, r: 5, jarak: 14 })),
  urut4,
  { atas: ['90°', '90°', '90°'], kanvas: LEBAR5 },
);
gambar['serial-putar-cermin'] = deret(
  [bentukL, putarG(90, bentukL), cerminKK(bentukL)],
  ['asli', 'putar 90°', 'cermin ↔'],
  { lebarKotak: 130, sela: 50, kanvas: LEBAR5 },
);

// ── Penalaran matriks ───────────────────────────────────────────────────────

const JINGGA_MUDA = '#ffedd5';
const BIRU_MUDA = '#dbeafe';
const ABU_MUDA = '#f3f4f6';
const cincin = (x, y, r = 14, warna = ORANYE) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${warna}" stroke-width="3.5"/>`;

/**
 * Kisi 3×3 yang kotaknya menempel, pojok kiri atas di (x, y), sisi kotak `u`. `latar`/`tepi`: warna
 * per indeks 0–8; `jawab`: indeks kotak jawaban (bingkai hijau).
 */
function kisi9(x, y, u, isi9, { latar = {}, tepi = {}, jawab = -1 } = {}) {
  let s = '';
  let depan = '';
  isi9.forEach((k, i) => {
    const di = [x + (i % 3) * u, y + Math.floor(i / 3) * u];
    const isiK = k === '?' ? tanya : k;
    if (i === jawab) depan += kotak(...di, isiK, { ukuran: u, ...BINGKAI_JAWABAN });
    else if (tepi[i]) depan += kotak(...di, isiK, { ukuran: u, tepi: tepi[i], tebal: 5, latar: latar[i] || '#fff' });
    else s += kotak(...di, isiK, { ukuran: u, latar: latar[i] || '#fff' });
  });
  return s + depan;
}

/**
 * Tiga kotak sebaris dengan tanda di antaranya (`+`, `=`, `→`) dan keterangan oranye di bawah tiap
 * kotak. `atas`: keterangan di atas celah.
 */
function baris3(isi3, { tanda = ['→', '→'], ket = [], atas = [], jawab = -1 } = {}) {
  const u = 130;
  const sela = 56;
  const x0 = (LEBAR5 - 3 * u - 2 * sela) / 2;
  const y = TEPI + (atas.length ? 28 : 0);
  let s = '';
  isi3.forEach((k, i) => {
    const x = x0 + i * (u + sela);
    s += kotak(x, y, k === '?' ? tanya : k, i === jawab ? { ukuran: u, ...BINGKAI_JAWABAN } : { ukuran: u });
    if (i < isi3.length - 1) {
      if (tanda[i]) s += pemisah(x + u + sela / 2, y + u / 2 + 12, tanda[i]);
      if (atas[i]) s += tulisan(x + u + sela / 2, TEPI + 16, atas[i], { ukuran: 20 });
    }
    if (ket[i]) s += tulisan(x + u / 2, y + u + 25, ket[i], { ukuran: 19, warna: i === jawab ? HIJAU : ORANYE });
  });
  const tinggi = y + u + (ket.length ? 38 : TEPI);
  return { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s) };
}

// Arah baca: baris, kolom, diagonal
{
  const u = 54;
  const w = 3 * u;
  const sela = (LEBAR5 - 2 * TEPI - 3 * w) / 2;
  const x = (i) => TEPI + i * (w + sela);
  const garisPanah = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ORANYE}" stroke-width="4" marker-end="url(#mK)"/>`;
  const kosong = Array(8).fill('').concat('?');
  let s = kisi9(x(0), TEPI, u, kosong) + kisi9(x(1), TEPI, u, kosong);
  for (let i = 0; i < 3; i++) {
    const tengah = TEPI + i * u + u / 2;
    const ujungnya = i === 2 ? 2 * u - 6 : w - 10;
    s += garisPanah(x(0) + 10, tengah, x(0) + ujungnya, tengah);
    const xk = x(1) + i * u + u / 2;
    s += garisPanah(xk, TEPI + 10, xk, TEPI + ujungnya);
  }
  const [a, b, c] = [segitiga(50, 56, 30, true), lingkaran(50, 50, 25), persegi(50, 50, 33)];
  const warna = [JINGGA_MUDA, BIRU_MUDA, ABU_MUDA];
  s += kisi9(x(2), TEPI, u, [a, b, c, c, a, b, b, c, '?'], { latar: Object.fromEntries([0, 1, 2, 2, 0, 1, 1, 2, 0].map((g, i) => [i, warna[g]])) });
  ['baris', 'kolom', 'diagonal'].forEach((t, i) => { s += tulisan(x(i) + w / 2, TEPI + w + 27, t, { ukuran: 20, warna: TINTA }); });
  gambar['matriks-arah-baca'] = { lebar: LEBAR5, tinggi: TEPI + w + 42, svg: bungkus(LEBAR5, TEPI + w + 42, s) };
}

// Contoh mengerjakan: panah berputar 90° per kolom dan per baris, titik bertambah 1 per kolom
{
  const isiK = (sudut, n, hitam = true) => {
    let s = `<g transform="translate(0 9)">${panah(sudut, 54, 5)}</g>`;
    for (let i = 0; i < n; i++) s += hitam ? titik(14 + i * 15, 13, 5.5) : lingkaran(14 + i * 15, 13, 4.6, false, 2.2);
    return s;
  };
  const soal = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => isiK((i % 3 + Math.floor(i / 3)) * 90, (i % 3) + 1));
  const u = 92;
  const x0 = (LEBAR5 - 3 * u) / 2;
  const y2 = TEPI + 3 * u + 22;
  const opsi = [isiK(270, 3), isiK(0, 2), isiK(0, 3), isiK(180, 3), isiK(0, 3, false)];
  gambar['matriks-contoh'] = { lebar: LEBAR5, tinggi: y2 + 134, svg: bungkus(LEBAR5, y2 + 134, kisi9(x0, TEPI, u, [...soal, '?']) + baris5(y2, opsi, OPSI)) };
  let s = kisi9(x0, TEPI, u, [...soal, isiK(0, 3)], { jawab: 8 });
  s += tulisan(x0 + 2.5 * u, TEPI + 3 * u + 26, 'Jawaban C', { ukuran: 20, warna: HIJAU });
  gambar['matriks-contoh-jawaban'] = { lebar: LEBAR5, tinggi: TEPI + 3 * u + 40, svg: bungkus(LEBAR5, TEPI + 3 * u + 40, s) };
}

// Contek posisi: kotak biru sama, jadi kotak sesudahnya juga sama
{
  const u = 100;
  const sela = 56;
  const x0 = (LEBAR5 - 3 * u - 2 * sela) / 2 + 34;
  const bar = [[45, 180, 315], [270, 45, 180]];
  let s = '';
  bar.forEach((sudut, r) => {
    const y = TEPI + r * (u + 22);
    s += tulisan(x0 - 50, y + u / 2 + 6, r ? 'baris 3' : 'baris 1', { ukuran: 18, warna: TINTA });
    sudut.forEach((a, i) => {
      const x = x0 + i * (u + sela);
      const sama = a === 45 ? { tepi: BIRU, tebal: 6 } : {};
      s += kotak(x, y, panah(a, 62, 5), r && i === 2 ? BINGKAI_JAWABAN : sama);
      if (i < 2) s += pemisah(x + u + sela / 2, y + u / 2 + 12, '→');
    });
  });
  const tinggi = TEPI * 2 + 2 * u + 22;
  gambar['matriks-contek'] = { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, s) };
}

// Putar atau cermin: titik tetap di sisi kanan panah, atau pindah ke kiri
{
  const asli = panah(0, 66, 5) + titik(76, 56, 8);
  gambar['matriks-putar-cermin'] = baris3([asli, putarG(90, asli), cerminKK(asli)], { tanda: [], ket: ['asli', 'diputar', 'dicermin'] });
}

// Menggabung dan menghitung
{
  const A = ruas(50, 16, 50, 84, 4) + titik(22, 24, 8);
  const C = ruas(16, 50, 84, 50, 4) + titik(78, 76, 8);
  gambar['matriks-gabung'] = baris3([A, C, A + C], { tanda: ['+', '='], ket: ['kotak 1', 'kotak 2', 'kotak 3'] });
  const tgk = [[50, 16], [84, 80], [16, 80]];
  const alas = [[34, 46], [66, 46]].map(([x, y]) => [x, y + 2]);
  const puncak = poligon([tgk[0], alas[1], alas[0]], true);
  const kaki = poligon([alas[0], alas[1], tgk[1], tgk[2]], true);
  const garisLuar = poligon(tgk);
  gambar['matriks-belah'] = baris3([garisLuar + puncak, garisLuar + kaki, poligon(tgk, true)], { tanda: ['+', '='] });
  const balok = (y) => `<rect x="18" y="${y}" width="64" height="26" fill="#fff" ${garis(3)}/>`;
  const tudung = (y, tutup) => `<path d="M18 ${y}V${y + 12}Q50 ${y + 40} 82 ${y + 12}V${y}${tutup ? 'Z' : ''}" fill="#fff" ${garis(3)}/>`;
  const rapat = `<path d="M18 50V24H82V50" fill="#fff" ${garis(3)}/><path d="M18 50V62Q50 90 82 62V50" fill="#fff" ${garis(3)}/>`;
  gambar['matriks-rapat'] = alur([balok(14) + tudung(54, true), rapat], { teks: ['saling\nmendekat'] });
  const petak = (isiP) => isiP.map(([b, k]) => `<rect x="${17 + k * 22}" y="${17 + b * 22}" width="22" height="22" fill="#9ca3af"/>`).join('') + [0, 1, 2, 3].map((i) => ruas(17 + i * 22, 17, 17 + i * 22, 83, 2.5) + ruas(17, 17 + i * 22, 83, 17 + i * 22, 2.5)).join('');
  gambar['matriks-hitung-petak'] = baris3([petak([[0, 0], [1, 1], [1, 2], [2, 0]]), petak([[0, 1], [0, 2], [2, 1], [2, 2]]), petak([[0, 0], [1, 0], [2, 0], [2, 2]])], { tanda: [], ket: ['4 petak', '4 petak', '4 petak'] });
  const [m, n] = [20, 80];
  const bingkaiP = `<rect x="${m}" y="${m}" width="60" height="60" fill="#fff" ${garis(2.5)}/>`;
  const silang2 = ruas(50, 20, 50, 80, 2.5) + ruas(20, 50, 80, 50, 2.5);
  gambar['matriks-hitung-garis'] = baris3([
    bingkaiP + ruas(m, n, n, m),
    bingkaiP + ruas(m, n, n, m) + ruas(m, m, n, n),
    bingkaiP + silang2 + ruas(20, 50, 50, 20) + ruas(20, 20, 50, 50) + ruas(50, 50, 80, 20) + ruas(20, 50, 50, 80),
  ], { tanda: [], ket: ['1 garis', 'silang = 2', '2 + 1 + 1 = 4'] });
}

// Putar dan geser
gambar['matriks-putar'] = baris3([0, 90, 180].map((a) => panah(a, 62, 5)), { atas: ['90°', '90°'] });
gambar['matriks-geser'] = baris3([0, 2, 6].map((i) => persegi(50, 50, 26) + titik(...POS[i], 8)), { atas: ['1 pojok', '2 pojok'] });
{
  const bulan = (a) => putarG(a, `<path d="M30 40H70A20 22 0 0 1 30 40Z" fill="${TINTA}" ${garis(3)}/><line x1="50" y1="66" x2="50" y2="88" stroke="${ORANYE}" stroke-width="4.5" marker-end="url(#mK)"/>`);
  gambar['matriks-bulan'] = baris3([90, 0, 270].map(bulan), { ket: ['cembung kiri', 'cembung bawah', 'cembung kanan'] });
}
{
  const tetap = segi(5, 50, 52, 24);
  gambar['matriks-tetap'] = baris3([1, 3, 5].map((i) => tetap + titik(...POS[i], 7) + cincin(...POS[i], 14)), {});
}

// Beberapa aturan sekaligus
gambar['matriks-dua-aturan'] = baris3([[0, 0], [90, 6], [180, 4]].map(([a, i]) => `<g transform="translate(14 14) scale(0.72)">${panah(a, 66, 6)}</g>` + titik(...POS[i], 7) + cincin(...POS[i], 13, BIRU)), {});
gambar['matriks-warna'] = baris3([true, false, true].map((h) => segitiga(50, 56, 32, h)), { ket: ['hitam', 'putih', 'hitam'] });
{
  const pipih = `<rect x="46" y="14" width="22" height="72" fill="#fff" ${garis(3)}/>`;
  const bulat = `<circle cx="42" cy="50" r="25" fill="#d1d5db" ${garis(3)}/>`;
  gambar['matriks-tumpuk'] = baris3([bulat + pipih, pipih + bulat, bulat + pipih], { ket: ['di depan', 'di belakang', 'di depan'] });
}

// Pola 1-2-3 dan diagonal
{
  const u = 88;
  const x0 = (LEBAR5 - 3 * u) / 2;
  const tinggi = TEPI * 2 + 3 * u;
  const b = { 1: segitiga(50, 56, 32, true), 2: lingkaran(50, 50, 26), 3: persegi(50, 50, 34, true) };
  const angka = (n) => `<text x="14" y="26" text-anchor="middle" font-family="${FONT}" font-size="22" font-weight="700" fill="${ORANYE}">${n}</text>`;
  gambar['matriks-123'] = { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, kisi9(x0, TEPI, u, [1, 2, 3, 3, 1, 2, 2, 3, 1].map((n) => b[n] + angka(n)), { jawab: 8 })) };
  const bentukL = poligon([[34, 20], [50, 20], [50, 62], [74, 62], [74, 78], [34, 78]], true, 2);
  const lain = [segitiga(44, 54, 28) + titik(78, 26, 7), bintang(50, 52, 32, true)];
  const isi9 = [bentukL, lain[0], lain[1], putarG(90, lain[1]), putarG(90, bentukL), putarG(90, lain[0]), putarG(180, lain[0]), putarG(180, lain[1]), putarG(180, bentukL)];
  gambar['matriks-diagonal'] = { lebar: LEBAR5, tinggi, svg: bungkus(LEBAR5, tinggi, kisi9(x0, TEPI, u, isi9, { latar: { 0: JINGGA_MUDA, 4: JINGGA_MUDA }, tepi: { 0: ORANYE, 4: ORANYE }, jawab: 8 })) };
}

// ── Tulis ───────────────────────────────────────────────────────────────────

mkdirSync(OUT, { recursive: true });
for (const [nama, g] of Object.entries(gambar)) {
  writeFileSync(join(OUT, `${nama}.svg`), g.svg);
  console.log(`${nama}.svg  ${g.lebar}×${g.tinggi}`);
}
