// Indeks pencarian materi (GET /data/cari): teks polos rangkuman semua subbab yang berisi, dipotong
// per bagian (per judul, id-nya sama dengan id judul di halaman: shared/judul.js). Pencariannya
// sendiri dilakukan di browser (client/lib/cari.js), jadi hasil muncul seketika saat mengetik dan
// indeks cukup diambil sekali selama aplikasi terbuka.
//
// Sengaja hanya rangkuman materi: soal, kunci, dan pembahasan tidak ikut, supaya pencarian tidak
// membocorkan jawaban latihan (jawaban tetap tersembunyi sampai dibuka sendiri).
import * as data from './data.js';
import { PROD } from './config.js';
import { siapkanJudul } from '../shared/judul.js';
import { strukturKisi } from '../shared/materi.js';
import { teksDatar, texDatar } from '../shared/matematika.js';

/** Teks materi tanpa penanda **tebal** / *miring*, rumus $…$ ditulis datar, tanpa baris baru. */
const polos = (s) =>
  teksDatar(s)
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*([^*\s][^*]*?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

const butir = (x) => (typeof x === 'string' ? polos(x) : [polos(x?.label), polos(x?.text)].filter(Boolean).join(': '));

/**
 * Bagian-bagian satu subbab: bagian pertama (id '') = teks sebelum judul pertama, lalu satu bagian
 * per judul (tingkat berapa pun, termasuk judul di dalam kotak info).
 * @returns {Array<{id: string, h: string, t: string}>}
 */
function bagianSubbab(s) {
  const { peta } = siapkanJudul(s.konten, s.soal);
  const bagian = [{ id: '', h: '', t: [] }];
  const tulis = (teks) => teks && bagian.at(-1).t.push(teks);
  const jalan = (bs) => {
    for (const b of bs || []) {
      switch (b?.type) {
        case 'heading':
          bagian.push({ id: peta.get(b) || '', h: polos(b.text), t: [] });
          break;
        case 'paragraph':
        case 'quote':
          tulis(polos(b.text));
          break;
        case 'rumus':
          // Isi blok rumus LaTeX utuh (tanpa $)
          tulis(texDatar(b.text));
          break;
        case 'list':
        case 'langkah':
          for (const x of b.items || []) tulis(butir(x));
          break;
        case 'table':
          tulis(polos(b.caption));
          tulis((b.columns || []).map(polos).join(' · '));
          for (const r of b.rows || []) tulis(r.map(polos).join(' · '));
          break;
        case 'image':
          tulis(polos(b.caption || b.alt));
          break;
        case 'media':
          tulis(polos(b.image?.caption || b.image?.alt));
          jalan(b.content);
          break;
        case 'callout':
          tulis(polos(b.title));
          jalan(b.content);
          break;
        default:
          break;
      }
    }
  };
  jalan(s.konten);
  return bagian.map((x) => ({ ...x, t: x.t.join(' ') })).filter((x) => x.h || x.t);
}

let tersimpan = null; // produksi: file materi tidak berubah selama instance hidup

/**
 * Indeks semua subtes, urut mengikuti kisi-kisi (sama dengan Daftar Materi).
 * @returns {{entri: Array<{s: string, k: string, b: string, bj: string, sb: string, j: string, sj: string, bagian: Array<{id: string, h: string, t: string}>}>}}
 */
export function indeksCari() {
  if (PROD && tersimpan) return tersimpan;
  const entri = [];
  for (const st of data.kisiKisi().subtes) {
    let m;
    try {
      m = data.materiSubtes(st.id);
    } catch (e) {
      // File materi rusak: subtes ini dilewati, yang lain tetap bisa dicari
      console.error(e);
      continue;
    }
    for (const { bab } of strukturKisi(st, m).urutan) {
      for (const s of bab.subbab || []) {
        if (!s.konten?.length) continue;
        entri.push({ s: st.id, k: st.kode, b: bab.id, bj: polos(bab.judul), sb: s.id, j: polos(s.judul), sj: polos(s.subjudul), bagian: bagianSubbab(s) });
      }
    }
  }
  const hasil = { entri };
  if (PROD) tersimpan = hasil;
  return hasil;
}
