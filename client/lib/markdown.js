// Isi satu subbab sebagai teks Markdown, untuk tombol "Salin materi" (komponen/SalinMateri.jsx):
// disalin atau diunduh sebagai file .md, lalu ditempel ke model AI untuk ditanyakan. Isinya sama
// dengan halaman: materi, referensi, lalu latihan soal beserta kunci dan pembahasannya.
// Teks materi sudah memakai **tebal**, *miring*, dan rumus LaTeX $…$ gaya Markdown, jadi dipakai apa
// adanya: model AI membaca LaTeX dengan baik. Blok rumus menjadi $$…$$. Gambar tidak bisa ikut (hanya
// bisa dibuka setelah masuk), jadi ditulis sebagai keterangan [Gambar: …].
import { teksSumber, aspekSoal } from '../../shared/latihan.js';

const teks = (s) => String(s ?? '').trim();

/** Baris kedua dan seterusnya diberi jarak sepanjang `awal`, supaya tetap di dalam butir daftar. */
function butirDaftar(isi, awal) {
  const jarak = ' '.repeat(awal.length);
  return isi.split('\n').map((l, i) => (i ? (l ? jarak + l : '') : awal + l)).join('\n');
}

/** Kutipan: tiap baris diawali "> ". */
const kutip = (isi) => isi.split('\n').map((l) => (l ? `> ${l}` : '>')).join('\n');

/** Isi sel tabel: satu baris, tanpa | yang memecah kolom. */
const sel = (s) => teks(s).replace(/\|/g, '\\|').replace(/\n+/g, '<br>');

const isiButir = (x) => (typeof x === 'string' ? teks(x) : `${x?.label ? `**${teks(x.label)}:** ` : ''}${teks(x?.text)}`);

function gambar(img) {
  if (!img?.src) return '';
  const ket = [teks(img.alt), teks(img.caption)].filter(Boolean);
  // Caption sering mengulang alt: cukup sekali
  if (ket.length === 2 && ket[0] === ket[1]) ket.pop();
  return `[Gambar${ket.length ? `: ${ket.join(' — ')}` : ''}]`;
}

function tabel(b) {
  const kolom = (b.columns || []).map(sel);
  const baris = (b.rows || []).map((r) => r.map(sel));
  const n = Math.max(kolom.length, ...baris.map((r) => r.length), 1);
  const isi = (r) => `| ${Array.from({ length: n }, (_, i) => r[i] ?? '').join(' | ')} |`;
  return [
    b.caption ? `*${teks(b.caption)}*\n` : '',
    isi(kolom),
    `|${' --- |'.repeat(n)}`,
    ...baris.map(isi),
  ].filter(Boolean).join('\n');
}

/** Satu blok konten. `geser` = tambahan tingkat judul (judul di dalam soal turun di bawah "### Soal"). */
function blok(b, geser) {
  switch (b?.type) {
    case 'heading':
      return `${'#'.repeat(Math.min(6, (Number(b.level) || 2) + geser))} ${teks(b.text)}`;
    case 'paragraph':
      return teks(b.text);
    case 'rumus':
      return `$$${teks(b.text)}$$`;
    case 'quote':
      return kutip(`“${teks(b.text)}”`);
    case 'list':
    case 'langkah':
      return (b.items || []).map((x, i) => butirDaftar(isiButir(x), b.ordered || b.type === 'langkah' ? `${i + 1}. ` : '- ')).join('\n');
    case 'table':
      return tabel(b);
    case 'image':
      return gambar(b);
    case 'media':
      return [gambar(b.image), bloks(b.content, geser)].filter(Boolean).join('\n\n');
    case 'callout': {
      const judul = teks(b.title) || (b.variant === 'penting' ? 'Penting' : 'Info');
      return kutip([`**${judul}**`, bloks(b.content, geser)].filter(Boolean).join('\n\n'));
    }
    default:
      return '';
  }
}

function bloks(daftar, geser = 0) {
  return (daftar || []).map((b) => blok(b, geser)).filter(Boolean).join('\n\n');
}

function soal(q, nomor, subtes) {
  const label = [aspekSoal(q, subtes), teksSumber(q.sumber)].filter(Boolean).join(' · ');
  const bagian = [`### Soal ${nomor}${label ? ` (${label})` : ''}`];
  bagian.push(Array.isArray(q.pertanyaan) ? bloks(q.pertanyaan, 2) : teks(q.pertanyaan));
  const opsi = Object.entries(q.opsi || {});
  if (opsi.length) bagian.push(opsi.map(([k, v]) => butirDaftar(teks(v), `- ${k}. `)).join('\n'));
  if (q.skor) bagian.push(`**Skor tiap pilihan:** ${Object.entries(q.skor).map(([k, v]) => `${k} = ${v}`).join(', ')}`);
  else if (q.jawaban) bagian.push(`**Kunci:** ${q.jawaban}`);
  const pembahasan = bloks(q.pembahasan, 2);
  if (pembahasan) bagian.push(`**Pembahasan:**\n\n${pembahasan}`);
  return bagian.filter(Boolean).join('\n\n');
}

/**
 * Markdown satu subbab.
 * @param {{s: object, subtes: {kode: string, nama?: string, topik?: Array}, bab: {judul: string}, situs?: string}} p
 */
export function subbabMarkdown({ s, subtes, bab, situs = 'Ruang SKD CPNS 2026' }) {
  const bagian = [`# ${teks(s.judul)}${s.subjudul ? `: ${teks(s.subjudul)}` : ''}`];
  const info = [`${situs} · ${subtes.kode}${subtes.nama ? ` (${subtes.nama})` : ''} › ${teks(bab.judul)} › ${teks(s.judul)}`];
  if (s.lambang) info.push(`Lambang: ${teks(s.lambang)}`);
  // Dua baris kutipan dipisah baris kosong, supaya tidak menyatu saat dirender
  bagian.push(kutip(info.join('\n\n')));

  const materi = bloks(s.konten);
  if (materi) bagian.push(materi);

  const referensi = (s.referensi || []).filter((r) => r?.url);
  if (referensi.length) {
    bagian.push('## Referensi Materi', referensi.map((r) => `- [${teks(r.judul) || r.url}](${r.url})`).join('\n'));
  }

  if (s.soal?.length) {
    bagian.push('## Latihan Soal', ...s.soal.map((q, i) => soal(q, i + 1, subtes)));
  }
  return `${bagian.join('\n\n')}\n`;
}

/** Nama file unduhan, mis. "twk-pancasila-sila-1.md". */
export const namaFileMarkdown = (subtesId, babId, subId) => `${[subtesId, babId, subId].join('-').toLowerCase()}.md`;
