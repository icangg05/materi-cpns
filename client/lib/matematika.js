// Perender rumus (KaTeX). Teks materi menulis rumus sebagai $…$ (shared/matematika.js); fmt() di
// lib/teks.js mengubahnya menjadi penanda <span class="mat" data-tex="…">teks datar</span>, dan blok
// rumus menjadi <span class="mat-tampil" data-tex="…" data-tampil>. Berkas ini menggambar rumusnya.
//
// Kenapa lewat penanda, bukan HTML KaTeX langsung di fmt(): keluaran HTML KaTeX memakai atribut style,
// yang ditolak Content-Security-Policy situs (style-src 'self', server/app.js). katex.render()
// menyusun elemennya lewat DOM, dan gaya yang dipasang lewat DOM tidak dibatasi CSP.
//
// Penanda digambar oleh satu MutationObserver di seluruh halaman (pantauRumus, dipasang di main.jsx):
// callback-nya berjalan sebagai microtask sesudah React menulis DOM, sebelum browser menggambar, jadi
// teks datar tidak sempat berkedip. KaTeX (±270 kB) dipisah dari app.js dan baru diunduh saat ada
// rumus: loader data (client/data.js) memanggil muatMatematika() bila isi halamannya memuat "$".
let katex = null;
let janji = null;

/** Unduh KaTeX sekali; aman dipanggil berulang. */
export function muatMatematika() {
  janji ||= import('katex').then(
    (m) => { katex = m.default; },
    (e) => { janji = null; throw e; },
  );
  return janji;
}

const PILIHAN = {
  throwOnError: false,
  strict: 'ignore',
  // HTML untuk tampilan, MathML untuk pembaca layar
  output: 'htmlAndMathml',
  trust: false,
};

function gambar(el) {
  const tex = el.getAttribute('data-tex');
  const tampil = el.hasAttribute('data-tampil');
  el.setAttribute('data-siap', '');
  try {
    // Rumus di dalam kalimat memakai ukuran tampilan (\displaystyle): pecahan setinggi dua baris teks,
    // bukan pecahan mini ala buku, supaya angkanya tidak terlalu kecil dibaca di HP
    katex.render(tampil ? tex : `\\displaystyle ${tex}`, el, { ...PILIHAN, displayMode: tampil });
  } catch (e) {
    el.removeAttribute('data-siap');
    console.warn('Rumus gagal digambar:', tex, e);
  }
}

const SELEKTOR = '[data-tex]:not([data-siap])';

function gambarDi(akar) {
  const daftar = akar.querySelectorAll(SELEKTOR);
  if (!daftar.length) return;
  if (katex) daftar.forEach(gambar);
  // Belum dimuat (mis. halaman tanpa loader): gambar setelah KaTeX tiba, teks datar tampil sementara
  else muatMatematika().then(() => document.querySelectorAll(SELEKTOR).forEach(gambar), () => {});
}

/** Pantau seluruh dokumen: tiap penanda rumus baru langsung digambar. Dipanggil sekali. */
export function pantauRumus(akar = document.body) {
  const amati = new MutationObserver((catatan) => {
    // Cukup periksa induk tiap penambahan (React menyisipkan subpohon utuh; dangerouslySetInnerHTML
    // mengganti isi elemennya). Teks yang berganti tiap detik (stopwatch) tidak menambah elemen.
    const induk = new Set();
    for (const c of catatan) if (c.addedNodes.length && c.target.nodeType === 1) induk.add(c.target);
    for (const el of induk) if (el.isConnected) gambarDi(el);
  });
  amati.observe(akar, { childList: true, subtree: true });
  gambarDi(akar);
}
