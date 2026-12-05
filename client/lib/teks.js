// Format teks materi dan id judul bagian.
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape HTML. null/undefined → string kosong. */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);
}

/** Escape HTML lalu terapkan format inline: **tebal**, *miring*, baris baru. */
export function fmt(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-slate-900">$1</strong>')
    .replace(/\*([^*\s][^*]*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
}

/**
 * Untuk dangerouslySetInnerHTML: teks materi yang sudah di-escape lalu diformat (fmt), jadi aman
 * walau isinya berasal dari file materi. Contoh: <p dangerouslySetInnerHTML={html(b.text)} />.
 */
export const html = (s) => ({ __html: fmt(s) });

export function slugify(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Id unik untuk setiap blok heading di satu subbab (isi materi lalu pertanyaan & pembahasan soal),
 * dihitung sekali sebelum dirender. `headings` = judul tingkat 2 di isi materi, untuk panel
 * Isi halaman.
 * @returns {{peta: Map<object,string>, headings: Array<{id:string,text:string}>}}
 */
export function siapkanJudul(konten, soal = []) {
  const ids = new Set();
  const peta = new Map();
  const headings = [];
  const idUnik = (text) => {
    const base = `h-${slugify(text) || 'bagian'}`;
    let id = base;
    let i = 2;
    while (ids.has(id)) id = `${base}-${i++}`;
    ids.add(id);
    return id;
  };
  const jalan = (bs, catat) => {
    for (const b of bs || []) {
      if (b?.type === 'heading') {
        const id = idUnik(b.text);
        peta.set(b, id);
        if (catat && (b.level || 2) <= 2) headings.push({ id, text: b.text });
      } else if (b?.type === 'media' || b?.type === 'callout') {
        jalan(b.content, catat);
      }
    }
  };
  jalan(konten, true);
  for (const q of soal || []) {
    if (Array.isArray(q.pertanyaan)) jalan(q.pertanyaan, false);
    jalan(q.pembahasan, false);
  }
  return { peta, headings };
}

/** Path gambar di JSON ("materi/gambar/...") → absolut, karena alamat halaman bertingkat. */
export function srcGambar(src) {
  const s = String(src || '');
  return /^(https?:)?\/\//.test(s) || s.startsWith('/') ? s : `/${s}`;
}
