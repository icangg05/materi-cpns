// Id judul bagian materi, dipakai bersama klien (halaman subbab, panel Isi halaman) dan server
// (indeks pencarian, shared/cari.js), supaya hasil pencarian bisa langsung menuju bagiannya.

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
 * Isi halaman. Id judul isi materi tidak dipengaruhi soal (soal dihitung sesudahnya).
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
