// Pencarian materi di browser, di atas indeks dari GET /data/cari (server/cari.js).
// - Tidak peka huruf besar/kecil dan tanda diakritik ("pancasila" = "Pancasila", "é" = "e").
// - Tiap kata dicocokkan dengan AWAL kata di teks: "pemuda" cocok dengan "Pemuda" dan "pemudanya",
//   tidak dengan kata yang hanya memuatnya di tengah. Semua kata harus ada, tetapi boleh tersebar di
//   judul subbab/bab dan teks bagiannya, mis. "nasionalisme sumpah pemuda".
// - Hasil per bagian materi (per judul), menuju langsung ke judul itu. Subbab yang judulnya sendiri
//   sudah memuat semua kata tampil paling atas sebagai satu hasil.
import { url } from '../../shared/materi.js';

const MAKS_HASIL = 60;
const MAKS_PER_SUBBAB = 3;
const PANJANG_CUPLIKAN = 170;

// ---------- Pelipat huruf: kecil + tanpa diakritik, panjang teks TETAP sama ----------
// Indeks di teks terlipat sama dengan indeks di teks aslinya, jadi posisi temuan bisa langsung dipakai
// untuk memotong cuplikan dan menandai kata di teks asli.
const petaHuruf = new Map();
function lipatHuruf(c) {
  let f = petaHuruf.get(c);
  if (f === undefined) {
    f = c.toLowerCase().normalize('NFD')[0] || c;
    petaHuruf.set(c, f);
  }
  return f;
}
export function lipat(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) out += lipatHuruf(s[i]);
  return out;
}

const hurufKata = (c) => /[\p{L}\p{N}]/u.test(c);

/** Semua posisi `kata` yang berada di awal kata dalam teks terlipat `t`. */
function posisiKata(t, kata) {
  const hasil = [];
  let i = t.indexOf(kata);
  while (i !== -1) {
    if (i === 0 || !hurufKata(t[i - 1])) hasil.push(i);
    i = t.indexOf(kata, i + 1);
  }
  return hasil;
}

const ada = (t, kata) => posisiKata(t, kata).length > 0;

/** Kata-kata pencarian (terlipat, tanpa duplikat). */
export function kataCari(q) {
  return [...new Set(lipat(String(q || '')).split(/[^\p{L}\p{N}]+/u).filter(Boolean))];
}

/** Siapkan indeks dari server: tambahkan versi terlipat tiap teks (sekali saja). */
export function siapkanIndeks(isi) {
  return (isi?.entri || []).map((e) => ({
    ...e,
    konteks: lipat(`${e.j} ${e.bj} ${e.sj}`),
    bagian: e.bagian.map((g) => ({ ...g, hl: lipat(g.h), tl: lipat(g.t) })),
  }));
}

// ---------- Cuplikan & penanda ----------
/**
 * Potongan teks di sekitar temuan pertama, dipotong di batas kata, sebagai bagian-bagian
 * [{teks, tanda}] (tanda = kata yang dicari). Tanpa temuan: awal teks.
 */
function cuplikan(teks, terlipat, kata) {
  let pusat = -1;
  for (const k of kata) {
    const p = posisiKata(terlipat, k)[0];
    if (p !== undefined && (pusat === -1 || p < pusat)) pusat = p;
  }
  let awal = 0;
  if (pusat > 60) {
    awal = teks.lastIndexOf(' ', pusat - 50);
    awal = awal === -1 ? 0 : awal + 1;
  }
  let akhir = Math.min(teks.length, awal + PANJANG_CUPLIKAN);
  if (akhir < teks.length) {
    const spasi = teks.lastIndexOf(' ', akhir);
    if (spasi > awal + 40) akhir = spasi;
  }
  const bagian = tandai(teks.slice(awal, akhir), terlipat.slice(awal, akhir), kata);
  if (awal > 0) bagian.unshift({ teks: '…', tanda: false });
  if (akhir < teks.length) bagian.push({ teks: '…', tanda: false });
  return bagian;
}

/** Pecah teks menjadi [{teks, tanda}] dengan kata yang dicari ditandai. */
export function tandai(teks, terlipat, kata) {
  const rentang = [];
  for (const k of kata) for (const p of posisiKata(terlipat, k)) rentang.push([p, p + k.length]);
  rentang.sort((a, b) => a[0] - b[0]);
  const hasil = [];
  let i = 0;
  for (const [a, b] of rentang) {
    if (b <= i) continue;
    const mulai = Math.max(a, i);
    if (mulai > i) hasil.push({ teks: teks.slice(i, mulai), tanda: false });
    hasil.push({ teks: teks.slice(mulai, b), tanda: true });
    i = b;
  }
  if (i < teks.length) hasil.push({ teks: teks.slice(i), tanda: false });
  return hasil;
}

// ---------- Pencarian ----------
/**
 * @param {ReturnType<typeof siapkanIndeks>} indeks
 * @param {string} q
 * @returns {{kata: string[], hasil: Array<{kunci: string, href: string, kode: string, s: string, jejak: string, judul: Array<{teks: string, tanda: boolean}>, cuplikan: Array<{teks: string, tanda: boolean}>}>, total: number}}
 */
export function cari(indeks, q) {
  const kata = kataCari(q);
  if (!kata.length || kata.join('').length < 2) return { kata, hasil: [], total: 0 };
  const frasa = kata.length > 1 ? lipat(String(q).trim().replace(/\s+/g, ' ')) : '';
  // Kata pendek ("ke" di "sila ke-3", "di") tetap wajib ada, tetapi tidak disorot dan tidak menambah
  // skor: ia cocok dengan awal banyak kata lain (kesatuan, kepentingan)
  const utama = kata.filter((k) => k.length >= 3 || /^\d+$/.test(k));
  const sorot = utama.length ? utama : kata;
  const temuan = [];
  indeks.forEach((e, urut) => {
    const href = url.subbab(e.s, e.b, e.sb);
    const dasar = { kode: e.k, s: e.s, jejak: e.bj };
    // Judul subbab (beserta bab & subjudulnya) sudah memuat semua kata: satu hasil untuk subbabnya
    const judulCocok = kata.every((k) => ada(e.konteks, k));
    if (judulCocok) {
      const pertama = e.bagian[0];
      temuan.push({
        ...dasar,
        kunci: `${e.s}/${e.b}/${e.sb}`,
        href,
        skor: 1000 + sorot.filter((k) => ada(lipat(e.j), k)).length * 50,
        urut,
        judul: tandai(e.j, lipat(e.j), sorot),
        cuplikan: e.sj ? tandai(e.sj, lipat(e.sj), sorot) : pertama ? cuplikan(pertama.t, pertama.tl, sorot) : [],
      });
    }
    for (const g of e.bagian) {
      const isi = `${g.hl} ${g.tl}`;
      // Judul subbab cocok: bagian hanya ikut bila isinya sendiri memuat semua kata (tidak dobel)
      const cocok = judulCocok ? kata.every((k) => ada(isi, k)) : kata.every((k) => ada(isi, k) || ada(e.konteks, k)) && kata.some((k) => ada(isi, k));
      if (!cocok) continue;
      let skor = 0;
      for (const k of sorot) {
        if (ada(g.hl, k)) skor += 30;
        if (ada(e.konteks, k)) skor += 10;
        skor += Math.min(5, posisiKata(g.tl, k).length) * 3;
      }
      if (frasa && (g.hl.includes(frasa) || g.tl.includes(frasa))) skor += 40;
      temuan.push({
        ...dasar,
        kunci: `${e.s}/${e.b}/${e.sb}#${g.id}`,
        href: g.id ? `${href}#${encodeURIComponent(g.id)}` : href,
        skor,
        urut,
        judul: tandai(g.h || e.j, g.h ? g.hl : lipat(e.j), sorot),
        sub: e.j,
        cuplikan: cuplikan(g.t, g.tl, sorot),
      });
    }
  });
  // Skor tertinggi dulu, lalu urutan materi; tiap subbab paling banyak MAKS_PER_SUBBAB hasil
  temuan.sort((a, b) => b.skor - a.skor || a.urut - b.urut);
  const perSubbab = new Map();
  const hasil = [];
  for (const t of temuan) {
    const k = `${t.s}/${t.urut}`;
    const c = perSubbab.get(k) || 0;
    if (c >= MAKS_PER_SUBBAB) continue;
    perSubbab.set(k, c + 1);
    hasil.push(t);
  }
  return { kata, hasil: hasil.slice(0, MAKS_HASIL), total: hasil.length };
}

// ---------- Pencarian terakhir (localStorage, per perangkat) ----------
const KUNCI_TERAKHIR = 'cpns2026.cariTerakhir';
const MAKS_TERAKHIR = 5;

export function bacaPencarianTerakhir() {
  try {
    const d = JSON.parse(localStorage.getItem(KUNCI_TERAKHIR));
    return Array.isArray(d) ? d.filter((x) => typeof x === 'string' && x.trim()).slice(0, MAKS_TERAKHIR) : [];
  } catch {
    return [];
  }
}

/** Simpan pencarian yang menghasilkan klik (terbaru di depan, tanpa duplikat). */
export function simpanPencarian(q) {
  const t = String(q || '').trim().replace(/\s+/g, ' ');
  if (!t) return bacaPencarianTerakhir();
  const daftar = [t, ...bacaPencarianTerakhir().filter((x) => lipat(x) !== lipat(t))].slice(0, MAKS_TERAKHIR);
  try {
    localStorage.setItem(KUNCI_TERAKHIR, JSON.stringify(daftar));
  } catch {
    // Penyimpanan penuh atau diblokir: tidak diingat
  }
  return daftar;
}

export function hapusPencarianTerakhir() {
  try {
    localStorage.removeItem(KUNCI_TERAKHIR);
  } catch {
    // Diblokir: biarkan
  }
}
