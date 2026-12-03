// Renderer blok konten materi + kartu latihan soal.
import { esc, fmt, slugify, ICON } from './core.js';

/**
 * @param {Array} blocks
 * @param {object} ctx  { ids: Set (id heading unik), headings: [] (kumpulan h2 untuk daftar isi) }
 */
export function renderBlocks(blocks = [], ctx = {}) {
  ctx.ids ??= new Set();
  ctx.headings ??= [];
  return (blocks || []).map((b) => renderBlock(b, ctx)).join('');
}

function uniqueId(text, ctx) {
  let base = `h-${slugify(text) || 'bagian'}`;
  let id = base;
  let i = 2;
  while (ctx.ids.has(id)) id = `${base}-${i++}`;
  ctx.ids.add(id);
  return id;
}

function itemHTML(item) {
  if (typeof item === 'string') return fmt(item);
  const label = item.label ? `<strong class="font-sans font-semibold text-slate-900">${fmt(item.label)}:</strong> ` : '';
  return `${label}${fmt(item.text)}`;
}

function renderList(b) {
  const items = b.items || [];
  if (b.ordered) {
    return `<ol role="list" class="my-4 max-w-baca space-y-3">${items
      .map(
        (it, i) => `
        <li class="flex gap-3">
          <span class="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded bg-korpri-100 text-sm font-bold text-korpri-800" aria-hidden="true">${i + 1}</span>
          <div class="min-w-0 flex-1 font-baca leading-relaxed">${itemHTML(it)}</div>
        </li>`,
      )
      .join('')}</ol>`;
  }
  return `<ul role="list" class="my-4 max-w-baca space-y-2.5">${items
    .map(
      (it) => `
      <li class="flex gap-3">
        <span class="mt-[0.65em] h-2 w-2 shrink-0 rounded-full bg-emas-500" aria-hidden="true"></span>
        <div class="min-w-0 flex-1 font-baca leading-relaxed">${itemHTML(it)}</div>
      </li>`,
    )
    .join('')}</ul>`;
}

function renderTable(b) {
  const cols = b.columns || [];
  const rows = b.rows || [];
  // Kolom pertama yang isinya pendek (mis. "No") ditampilkan sempit & rata tengah.
  const sempit = rows.every((r) => String(r[0] ?? '').length <= 3);

  const thead = cols
    .map(
      (c, i) =>
        `<th scope="col" class="px-4 py-3 text-sm font-bold ${i === 0 && sempit ? 'w-14 text-center' : ''} ${i === 0 && !sempit ? 'w-40' : ''}">${fmt(c)}</th>`,
    )
    .join('');

  const tbody = rows
    .map(
      (r) => `
      <tr class="align-top even:bg-slate-50/70">
        ${r
          .map((cell, i) =>
            i === 0
              ? `<th scope="row" class="border-r border-slate-200 bg-korpri-50 px-4 py-3 font-bold text-korpri-900 ${sempit ? 'text-center' : ''}">${fmt(cell)}</th>`
              : `<td class="px-4 py-3 font-baca text-slate-700">${fmt(cell)}</td>`,
          )
          .join('')}
      </tr>`,
    )
    .join('');

  const kartu = rows
    .map((r) => {
      const judul = sempit ? `${esc(cols[0] || '')} ${esc(r[0])}` : fmt(r[0]);
      const isi = r
        .slice(1)
        .map(
          (cell, i) => `
          <div>
            <dt class="text-xs font-bold uppercase tracking-wide text-emas-800">${fmt(cols[i + 1] || '')}</dt>
            <dd class="mt-0.5 font-baca leading-relaxed text-slate-900">${fmt(cell)}</dd>
          </div>`,
        )
        .join('');
      return `
        <div class="overflow-hidden rounded border border-slate-200 bg-white">
          <p class="border-b border-slate-200 bg-slate-50 px-4 py-2 text-sm font-bold text-korpri-800">${judul}</p>
          <dl class="space-y-3 p-4">${isi}</dl>
        </div>`;
    })
    .join('');

  const caption = b.caption ? `<caption class="sr-only">${esc(b.caption)}</caption>` : '';
  return `
    <div class="my-6 hidden overflow-hidden rounded border border-slate-200 shadow-sm md:block">
      <table class="w-full border-collapse text-left text-[13.5px] leading-relaxed">
        ${caption}
        <thead class="bg-korpri-800 text-white"><tr>${thead}</tr></thead>
        <tbody class="divide-y divide-slate-200">${tbody}</tbody>
      </table>
    </div>
    <div class="my-6 space-y-3 md:hidden">${kartu}</div>`;
}

function renderImage(img, { kecil = false } = {}) {
  if (!img?.src) return '';
  // width/height (ukuran asli) menyisakan ruang sebelum gambar termuat, jadi teks di bawahnya tidak melompat
  const ukuran = img.width && img.height ? ` width="${Number(img.width)}" height="${Number(img.height)}"` : '';
  return `
    <figure class="${kecil ? 'mx-auto w-36 sm:w-full' : 'my-6'}">
      <div class="${kecil ? 'rounded border border-slate-200 bg-white p-3 shadow-sm' : ''}">
        <img src="${esc(img.src)}" alt="${esc(img.alt || '')}"${ukuran} loading="lazy" decoding="async" class="h-auto w-full ${kecil ? '' : 'rounded border border-slate-200'}">
      </div>
      ${img.caption ? `<figcaption class="mt-2 text-center text-xs font-medium text-slate-600">${fmt(img.caption)}</figcaption>` : ''}
    </figure>`;
}

function renderBlock(b, ctx) {
  switch (b?.type) {
    case 'heading': {
      const id = uniqueId(b.text, ctx);
      if ((b.level || 2) <= 2) {
        ctx.headings.push({ id, text: b.text });
        return `
          <h2 id="${id}" class="mb-4 mt-12 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 first:mt-0 sm:text-2xl" tabindex="-1">
            <span class="h-6 w-1.5 shrink-0 rounded bg-emas-500" aria-hidden="true"></span>${fmt(b.text)}
          </h2>`;
      }
      return `<h3 id="${id}" class="mb-2 mt-7 text-lg font-bold text-korpri-800">${fmt(b.text)}</h3>`;
    }
    case 'paragraph':
      return `<p class="my-3 max-w-baca font-baca leading-relaxed text-slate-700">${fmt(b.text)}</p>`;
    case 'quote':
      return `<blockquote class="my-5 rounded border border-emas-200 bg-emas-50 px-5 py-3 font-baca text-lg font-semibold italic text-korpri-900">“${fmt(b.text)}”</blockquote>`;
    case 'list':
      return renderList(b);
    case 'table':
      return renderTable(b);
    case 'image':
      return renderImage(b);
    case 'media':
      return `
        <div class="my-6 grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
          ${renderImage(b.image, { kecil: true })}
          <div class="min-w-0 [&>*:first-child]:mt-0">${renderBlocks(b.content, ctx)}</div>
        </div>`;
    case 'callout': {
      const penting = b.variant === 'penting';
      return `
        <aside role="note" class="my-8 rounded border p-5 sm:p-6 ${penting ? 'border-emas-300 bg-emas-50' : 'border-korpri-200 bg-korpri-50'}">
          <p class="flex items-center gap-2 text-base font-extrabold ${penting ? 'text-emas-800' : 'text-korpri-800'}">
            ${penting ? ICON.penting('h-5 w-5') : ICON.info('h-5 w-5')} ${fmt(b.title || (penting ? 'Penting' : 'Info'))}
          </p>
          <div class="[&>*:last-child]:mb-0">${renderBlocks(b.content, ctx)}</div>
        </aside>`;
    }
    default:
      console.warn('Tipe blok tidak dikenal:', b);
      return '';
  }
}

// ---------- Latihan soal ----------
const KUNCI_OPSI = (opsi) => Object.keys(opsi || {});

// Tombol di bawah opsi. Sebelum memilih tampil sekunder agar tidak mengundang mengintip; setelah
// memilih menjadi tombol utama "Cek jawaban"; setelah dibuka "Sembunyikan". Kunci yang pernah
// terlihat tidak bisa "dijawab ulang": pilihan tetap terkunci walau pembahasan disembunyikan.
const TOMBOL_BUKA = {
  dasar: 'inline-flex min-h-[48px] items-center justify-center gap-2 rounded px-4 py-2.5 text-sm font-bold transition focus:outline-none focus-visible:ring-4',
  intip: 'border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200',
  cek: 'bg-emas-500 text-korpri-950 shadow-sm hover:bg-emas-400 focus-visible:ring-emas-200',
  tutup: 'bg-slate-100 text-slate-800 hover:bg-slate-200 focus-visible:ring-slate-300',
};

/**
 * Kartu soal. Jawaban & pembahasan tersembunyi sampai tombol ditekan.
 * Soal pilihan ganda biasa memakai `jawaban`; soal TKP bisa memakai `skor` ({A:5, B:3, ...}).
 */
export function renderSoal(soal, nomor, { tersembunyi = false } = {}) {
  const pid = `pb-${esc(soal.id || nomor)}`;
  const pertanyaan = Array.isArray(soal.pertanyaan)
    ? renderBlocks(soal.pertanyaan, {})
    : `<p class="max-w-baca font-baca leading-relaxed">${fmt(soal.pertanyaan)}</p>`;
  const dataSkor = soal.skor ? ` data-skor='${esc(JSON.stringify(soal.skor))}'` : '';

  const opsi = KUNCI_OPSI(soal.opsi)
    .map(
      (k) => `
      <button type="button" data-opsi="${esc(k)}" role="radio" aria-checked="false"
        class="opsi flex min-h-[48px] w-full items-start gap-3 rounded border border-slate-200 bg-white p-3 text-left hover:border-korpri-300 hover:bg-korpri-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-1">
        <span class="opsi-key grid h-8 w-8 shrink-0 place-items-center rounded border border-slate-300 bg-white text-sm font-bold text-slate-700">${esc(k)}</span>
        <span class="min-w-0 flex-1 pt-1 font-baca leading-relaxed text-slate-800">${fmt(soal.opsi[k])}</span>
        <span class="opsi-tanda hidden shrink-0 pt-1"></span>
      </button>`,
    )
    .join('');

  return `
    <article class="soal scroll-mt-28 rounded border border-slate-200 bg-white p-4 shadow-sm sm:p-6" id="soal-${esc(soal.id || nomor)}"
      data-nomor="${nomor}" data-jawaban="${esc(soal.jawaban || '')}"${dataSkor} data-pilihan="" data-terbuka="0" data-dilihat="0"${tersembunyi ? ' hidden' : ''}>
      <h3 class="soal-judul mb-3 inline-flex items-center rounded bg-korpri-700 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white focus:outline-none" tabindex="-1">Soal ${nomor}</h3>
      <div class="text-slate-800 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">${pertanyaan}</div>
      <div class="mt-5 space-y-2.5" role="radiogroup" aria-label="Pilihan jawaban soal ${nomor}">${opsi}</div>
      <div class="soal-hasil mt-4 empty:hidden" aria-live="polite"></div>
      <div class="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
        <button type="button" class="soal-buka ${TOMBOL_BUKA.dasar} ${TOMBOL_BUKA.intip}"
          aria-expanded="false" aria-controls="${pid}">
          <span class="soal-buka-ikon">${ICON.mata('h-5 w-5')}</span>
          <span class="soal-buka-teks">Lihat kunci tanpa menjawab</span>
        </button>
        <span class="soal-hint text-center text-sm text-slate-600 sm:text-left">Pilih jawabanmu dulu, lalu cek.</span>
      </div>
      <div id="${pid}" class="pembahasan mt-5 border-t border-slate-200 pt-4" hidden>
        <p class="text-sm font-bold text-korpri-800">Pembahasan</p>
        <div class="mt-1 [&>*:last-child]:mb-0">${renderBlocks(soal.pembahasan || [], {})}</div>
      </div>
    </article>`;
}

function maksSkor(skor) {
  return Math.max(...Object.values(skor).map(Number));
}

/** Keadaan satu soal, dipakai untuk warna tombol nomor di navigasi. */
function statusSoal(card) {
  const { dilihat, pilihan, jawaban, skor } = card.dataset;
  if (dilihat !== '1') return pilihan ? 'dijawab' : 'kosong';
  if (!pilihan) return 'intip';
  if (skor) {
    const s = JSON.parse(skor);
    return Number(s[pilihan]) === maksSkor(s) ? 'benar' : 'dicek';
  }
  return pilihan === jawaban ? 'benar' : 'salah';
}
const LABEL_STATUS = { dijawab: 'sudah dijawab', benar: 'benar', salah: 'kurang tepat', intip: 'kunci dilihat', dicek: 'sudah dicek' };

/** Sinkronkan kartu soal (dan tombol nomornya, bila ada) dengan state di data-attribute. */
export function perbaruiSoal(card) {
  perbaruiKartu(card);
  const paket = card.closest('.paket-soal');
  const nomor = paket?.querySelector(`.nomor-soal[aria-controls="${CSS.escape(card.id)}"]`);
  if (!nomor) return;
  const st = statusSoal(card);
  nomor.dataset.status = st;
  nomor.setAttribute('aria-label', `Soal ${card.dataset.nomor}${LABEL_STATUS[st] ? `, ${LABEL_STATUS[st]}` : ''}`);
  perbaruiRekap(paket);
}

function perbaruiKartu(card) {
  const terbuka = card.dataset.terbuka === '1';
  const dilihat = card.dataset.dilihat === '1';
  const pilihan = card.dataset.pilihan;
  const jawaban = card.dataset.jawaban;
  const skor = card.dataset.skor ? JSON.parse(card.dataset.skor) : null;
  const terbaik = skor ? maksSkor(skor) : null;

  card.querySelectorAll('.opsi').forEach((btn) => {
    const k = btn.dataset.opsi;
    btn.setAttribute('aria-checked', String(k === pilihan));
    if (dilihat) btn.setAttribute('aria-disabled', 'true');
    else btn.removeAttribute('aria-disabled');
    let hasil = '';
    if (dilihat) {
      if (skor) hasil = Number(skor[k]) === terbaik ? 'benar' : '';
      else if (k === jawaban) hasil = 'benar';
      else if (k === pilihan) hasil = 'salah';
    }
    if (hasil) btn.dataset.hasil = hasil;
    else delete btn.dataset.hasil;

    const tanda = btn.querySelector('.opsi-tanda');
    let isi = '';
    if (dilihat && skor) {
      isi = `<span class="rounded bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 ring-1 ring-slate-200">Skor ${esc(skor[k] ?? 0)}</span>`;
    } else if (hasil === 'benar') {
      isi = `<span class="text-green-700">${ICON.cek('h-5 w-5')}</span><span class="sr-only">Jawaban benar</span>`;
    } else if (hasil === 'salah') {
      isi = `<span class="text-red-700">${ICON.silang('h-5 w-5')}</span><span class="sr-only">Pilihanmu, kurang tepat</span>`;
    }
    tanda.innerHTML = isi;
    tanda.classList.toggle('hidden', !isi);
  });

  const tombol = card.querySelector('.soal-buka');
  tombol.setAttribute('aria-expanded', String(terbuka));
  const keadaan = terbuka ? 'tutup' : dilihat ? 'lagi' : pilihan ? 'cek' : 'intip';
  tombol.className = `soal-buka ${TOMBOL_BUKA.dasar} ${TOMBOL_BUKA[keadaan === 'lagi' ? 'intip' : keadaan]}`;
  tombol.querySelector('.soal-buka-teks').textContent =
    { tutup: 'Sembunyikan pembahasan', lagi: 'Lihat pembahasan lagi', cek: 'Cek jawaban', intip: 'Lihat kunci tanpa menjawab' }[keadaan];
  tombol.querySelector('.soal-buka-ikon').innerHTML =
    keadaan === 'tutup' ? ICON.mataTutup('h-5 w-5') : keadaan === 'cek' ? ICON.cek('h-5 w-5') : ICON.mata('h-5 w-5');

  card.querySelector('.soal-hint').classList.toggle('hidden', dilihat || !!pilihan);
  card.querySelector('.pembahasan').hidden = !terbuka;

  const hasilEl = card.querySelector('.soal-hasil');
  if (!dilihat) {
    hasilEl.innerHTML = '';
    return;
  }
  if (skor) {
    hasilEl.innerHTML = pilihan
      ? `<span class="rounded bg-white px-3 py-1 text-sm font-bold text-korpri-800 ring-1 ring-korpri-200">Skor pilihanmu: ${esc(skor[pilihan] ?? 0)} dari ${terbaik}</span>`
      : `<span class="text-sm font-semibold text-slate-700">Skor tertinggi: ${terbaik}</span>`;
    return;
  }
  if (pilihan === jawaban) {
    hasilEl.innerHTML = `<p class="flex items-center gap-2 text-base font-bold text-green-800">${ICON.cek('h-5 w-5 shrink-0')} Benar, kuncinya ${esc(jawaban)}.</p>`;
  } else if (pilihan) {
    hasilEl.innerHTML = `<p class="flex items-center gap-2 text-base font-bold text-red-700">${ICON.silang('h-5 w-5 shrink-0')} Kurang tepat. Kamu memilih ${esc(pilihan)}, kuncinya ${esc(jawaban)}.</p>`;
  } else {
    hasilEl.innerHTML = `<p class="text-base font-bold text-slate-800">Kunci: ${esc(jawaban)}</p>`;
  }
}

// ---------- Paket soal: satu soal per layar + navigasi nomor ----------
const TOMBOL_GESER = 'inline-flex min-h-[44px] items-center gap-1.5 rounded px-3 py-2 text-sm font-bold transition focus:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-40 sm:px-4';

/**
 * Rangkaian latihan soal: deret nomor (gaya CAT), satu kartu soal tampil, tombol Sebelumnya/Berikutnya.
 * Setelah semua kunci terlihat, muncul rekap sesi (tidak disimpan) + tautan ke latihan berikutnya.
 * @param {{href: string, label: string}} [o.lanjut]  latihan berikutnya, untuk tombol di rekap
 */
export function renderPaketSoal(daftar = [], { lanjut = null } = {}) {
  const n = daftar.length;
  const idKartu = (q, i) => `soal-${esc(q.id || i + 1)}`;
  const nomor = daftar
    .map(
      (q, i) => `<li><button type="button" class="nomor-soal" data-ke="${i}" data-status="kosong" aria-controls="${idKartu(q, i)}" aria-label="Soal ${i + 1}"${i === 0 ? ' aria-current="step"' : ''}>${i + 1}</button></li>`,
    )
    .join('');
  const contoh = (st, teks) => `<span class="inline-flex items-center gap-1.5"><span class="nomor-contoh" data-status="${st}"></span>${teks}</span>`;
  return `
    <div class="paket-soal scroll-mt-20" data-aktif="0">
      <nav class="no-print" aria-label="Nomor soal">
        <ol role="list" class="flex flex-wrap gap-1.5">${nomor}</ol>
        <p class="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-hidden="true">
          ${contoh('dijawab', 'Dijawab')}${contoh('benar', 'Benar')}${contoh('salah', 'Kurang tepat')}${contoh('intip', 'Kunci dilihat')}
        </p>
      </nav>
      <div class="paket-kartu mt-4">${daftar.map((q, i) => renderSoal(q, i + 1, { tersembunyi: i > 0 })).join('')}</div>
      <div class="no-print mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <button type="button" data-geser="-1" class="${TOMBOL_GESER} justify-self-start border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200" disabled>
          ${ICON.panahKiri('h-4 w-4 shrink-0')}<span><span class="sr-only">Soal </span>Sebelumnya</span>
        </button>
        <p class="text-center text-sm tabular-nums text-slate-600" aria-live="polite" aria-atomic="true">
          <span class="sr-only">Soal </span><span class="paket-ke font-bold text-slate-900">1</span><span aria-hidden="true"> / </span><span class="sr-only"> dari </span>${n}
        </p>
        <button type="button" data-geser="1" class="${TOMBOL_GESER} justify-self-end border border-korpri-300 bg-korpri-50 text-korpri-800 hover:bg-korpri-100 focus-visible:ring-korpri-200"${n < 2 ? ' disabled' : ''}>
          <span><span class="sr-only">Soal </span>Berikutnya</span>${ICON.panahKanan('h-4 w-4 shrink-0')}
        </button>
      </div>
      <section class="paket-rekap no-print mt-6 rounded border border-korpri-200 bg-korpri-50 p-4 sm:p-5" aria-label="Rekap latihan" hidden>
        <p class="paket-rekap-angka text-lg font-extrabold tabular-nums text-korpri-900"></p>
        <p class="paket-rekap-rinci mt-0.5 text-sm text-slate-700"></p>
        <div class="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button type="button" data-aksi="ulangi" class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded border border-korpri-300 bg-white px-4 py-2 text-sm font-bold text-korpri-800 transition hover:bg-korpri-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-200">${ICON.ulang('h-4 w-4 shrink-0')}<span class="paket-ulangi-teks">Ulangi yang belum benar</span></button>
          ${lanjut ? `<a href="${esc(lanjut.href)}" class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded bg-korpri-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300">Latihan berikutnya: ${esc(lanjut.label)} ${ICON.panahKanan('h-4 w-4 shrink-0')}</a>` : ''}
        </div>
      </section>
      <p class="paket-umum sr-only" aria-live="polite"></p>
    </div>`;
}

/** Rekap sesi: tampil setelah kunci semua soal di paket terlihat. Tidak disimpan (lihat PRODUCT.md). */
function perbaruiRekap(paket) {
  const rekap = paket.querySelector('.paket-rekap');
  if (!rekap) return;
  const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
  const st = kartu.map(statusSoal);
  const selesai = st.every((x) => ['benar', 'salah', 'intip', 'dicek'].includes(x));
  const muncul = selesai && rekap.hidden;
  rekap.hidden = !selesai;
  if (!selesai) return;
  const hitung = (x) => st.filter((y) => y === x).length;
  const benar = hitung('benar');
  const belum = kartu.length - benar;
  rekap.querySelector('.paket-rekap-angka').textContent = `${benar} dari ${kartu.length} soal benar`;
  const rinci = [hitung('salah') && `${hitung('salah')} kurang tepat`, hitung('intip') && `${hitung('intip')} kunci dilihat tanpa menjawab`, hitung('dicek') && `${hitung('dicek')} sudah dicek`].filter(Boolean);
  rekap.querySelector('.paket-rekap-rinci').textContent = rinci.length ? `${rinci.join(', ')}. Hasil ini hanya untuk sesi ini.` : 'Semua benar. Hasil ini hanya untuk sesi ini.';
  const ulangi = rekap.querySelector('[data-aksi="ulangi"]');
  ulangi.hidden = belum === 0;
  rekap.querySelector('.paket-ulangi-teks').textContent = `Ulangi yang belum benar (${belum})`;
  // Rekap baru muncul: umumkan lewat live region yang selalu ada (rekapnya sendiri baru tampil)
  if (muncul) paket.querySelector('.paket-umum').textContent = `Rekap latihan: ${benar} dari ${kartu.length} soal benar.`;
}

/** Kosongkan soal yang belum benar dan tampilkan yang pertama, untuk dikerjakan lagi. */
function ulangiBelumBenar(paket) {
  const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
  let pertama = -1;
  kartu.forEach((card, i) => {
    if (statusSoal(card) === 'benar') return;
    Object.assign(card.dataset, { pilihan: '', terbuka: '0', dilihat: '0' });
    perbaruiSoal(card);
    if (pertama < 0) pertama = i;
  });
  if (pertama >= 0) tampilkanSoal(paket, pertama, { gulir: true });
  paket.dispatchEvent(new CustomEvent('soal:ulang', { bubbles: true }));
}

/** Tampilkan soal ke-`ke` (0-based) dalam paket. */
function tampilkanSoal(paket, ke, { gulir = false } = {}) {
  const kartu = [...paket.querySelectorAll('.paket-kartu > .soal')];
  if (!kartu.length) return;
  ke = Math.max(0, Math.min(kartu.length - 1, ke));
  paket.dataset.aktif = String(ke);
  kartu.forEach((c, i) => (c.hidden = i !== ke));
  paket.querySelectorAll('.nomor-soal').forEach((b, i) => {
    if (i === ke) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
  paket.querySelector('[data-geser="-1"]').disabled = ke === 0;
  paket.querySelector('[data-geser="1"]').disabled = ke === kartu.length - 1;
  paket.querySelector('.paket-ke').textContent = String(ke + 1);
  // Bila awal paket sudah tergulir lewat (mis. setelah membaca pembahasan panjang), naikkan lagi
  if (gulir && paket.getBoundingClientRect().top < 72) paket.scrollIntoView({ block: 'start' });
}

/** Pasang event delegation untuk semua kartu soal di dalam container. */
export function bindSoal(container) {
  container.addEventListener('click', (e) => {
    const paket = e.target.closest('.paket-soal');
    const nomor = e.target.closest('.nomor-soal');
    const geser = e.target.closest('[data-geser]');
    if (paket && nomor) return tampilkanSoal(paket, Number(nomor.dataset.ke));
    if (paket && geser) return tampilkanSoal(paket, Number(paket.dataset.aktif) + Number(geser.dataset.geser), { gulir: true });
    if (paket && e.target.closest('[data-aksi="ulangi"]')) return ulangiBelumBenar(paket);

    const opsi = e.target.closest('.opsi');
    const buka = e.target.closest('.soal-buka');
    const card = e.target.closest('.soal');
    if (!card) return;
    if (opsi) {
      if (card.dataset.dilihat === '1') return; // pilihan dikunci setelah kunci terlihat
      card.dataset.pilihan = card.dataset.pilihan === opsi.dataset.opsi ? '' : opsi.dataset.opsi;
      perbaruiSoal(card);
    } else if (buka) {
      const buka1 = card.dataset.terbuka !== '1';
      card.dataset.terbuka = buka1 ? '1' : '0';
      if (buka1) card.dataset.dilihat = '1';
      perbaruiSoal(card);
      // Hasil cek tepat di bawah opsi: pastikan terlihat tanpa harus menggulir sendiri
      const hasil = card.querySelector('.soal-hasil');
      if (buka1 && hasil.getBoundingClientRect().bottom > innerHeight - 16) {
        hasil.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
  });
}

/** Buka/tutup semua jawaban dalam satu section. */
export function setSemuaSoal(container, terbuka) {
  container.querySelectorAll('.soal').forEach((card) => {
    card.dataset.terbuka = terbuka ? '1' : '0';
    if (terbuka) card.dataset.dilihat = '1';
    perbaruiSoal(card);
  });
}
