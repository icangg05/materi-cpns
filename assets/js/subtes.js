// Halaman subtes (subtes.html?id=twk). Routing via hash: #ringkasan | #<bab> | #<bab>/<subbab>
import {
  fetchJSON, renderHeader, renderFooter, renderError, setupKisiModal, dialogBerriwayat, renderKisiSubtes,
  totalSoal, statsMateri, tautanTopik, adaIsi, aksen, esc, fmt, ICON, infoTautan, ikonYouTube, ikonDrive,
  simpanKerangka,
} from './core.js';
import { renderBlocks, renderPaketSoal, bindSoal, setSemuaSoal } from './blocks.js';

await window.cpnsAuth.ready;

const $ = (id) => document.getElementById(id);
const elPita = $('pita');
const elSidebar = $('sidebar');
const elIsi = $('isi');
const subtesId = new URLSearchParams(location.search).get('id')?.toLowerCase() || '';
const PETUNJUK_TUTUP = 'Pilih jawabanmu, lalu tekan <strong class="font-semibold text-slate-800">Cek jawaban</strong>. Kunci dan pembahasan tersembunyi sampai kamu membukanya.';

renderFooter();

let kisi;
try {
  kisi = await fetchJSON('materi/kisi-kisi.json');
} catch (err) {
  renderHeader({ aktif: subtesId });
  elPita.remove();
  renderError(elIsi, err);
  throw err;
}

const subtes = kisi.subtes.find((s) => s.id === subtesId);

if (!subtes) {
  renderHeader({ aktif: '' });
  tampilTidakDitemukan();
} else {
  let materi = null;
  try {
    materi = await fetchJSON(subtes.materi);
  } catch (err) {
    console.warn(err);
    renderHeader({ aktif: subtes.id });
    elPita.remove();
    elSidebar.remove();
    $('tata-letak').classList.remove('lg:grid');
    renderError(elIsi, err, { judul: `Materi ${subtes.kode} gagal dimuat` });
  }
  if (materi) mulai(subtes, materi);
}

// ---------------------------------------------------------------------------

function tampilTidakDitemukan() {
  elPita.remove();
  document.title = 'Subtes tidak ditemukan | Materi SKD CPNS 2026';
  elIsi.innerHTML = `
    <div class="mx-auto max-w-xl rounded border border-slate-200 bg-white p-8 text-center shadow-sm">
      <h1 class="text-2xl font-extrabold text-korpri-900">Subtes tidak ditemukan</h1>
      <p class="mt-2 text-slate-700">Pilih salah satu subtes berikut:</p>
      <div class="mt-6 grid gap-3 sm:grid-cols-3">
        ${kisi.subtes
          .map((s) => `<a href="subtes.html?id=${s.id}" class="inline-flex min-h-[48px] items-center justify-center rounded px-4 font-bold ${aksen(s.id).tombol}">${esc(s.kode)}</a>`)
          .join('')}
      </div>
      <a href="index.html" class="mt-6 inline-block text-sm font-semibold text-korpri-700 hover:underline">Kembali ke beranda</a>
    </div>`;
}

function mulai(subtes, materi) {
  const a = aksen(subtes.id);
  const bab = materi.bab || [];
  const adaBab = bab.length > 0;
  const tautan = tautanTopik(subtes.id, materi);
  const tautanPerSubtes = { [subtes.id]: tautan };

  // Urutan datar semua subbab (untuk navigasi Sebelumnya/Berikutnya)
  const urutan = bab.flatMap((b) => (b.subbab || []).map((s) => ({ bab: b, sub: s })));

  // Subbab pertama yang sudah berisi (tujuan tombol "Mulai")
  const pertamaIsi = urutan.find((u) => adaIsi(u.sub));

  const bukaKisi = setupKisiModal(kisi, tautanPerSubtes);
  const drawer = adaBab ? buatDrawer() : null;
  // Di HP, "Daftar Materi" ada di header yang menempel, jadi selalu terjangkau saat membaca
  renderHeader({ aktif: subtes.id, onKisi: () => bukaKisi(subtes.id), onDaftar: drawer ? () => drawer.buka() : null });

  if (!adaBab) {
    elSidebar.remove();
    $('tata-letak').classList.remove('lg:grid');
  } else {
    // Kerangka muat lama bisa saja tanpa sidebar; kembalikan grid dua kolom
    $('tata-letak').classList.add('lg:grid');
  }
  bindSoal(elIsi);

  // ---------- Pita ----------
  // Ringkasan: identitas subtes + tombol Kisi-Kisi. Subbab: satu baris breadcrumb + Kisi-Kisi,
  // supaya layar pertama di HP langsung berisi materi. Daftar Materi ada di header (HP) / sidebar.
  function renderPita(jejak) {
    const crumbs = [
      { label: 'Beranda', href: 'index.html' },
      { label: subtes.kode, href: jejak.length ? '#ringkasan' : null },
      ...jejak,
    ];
    const ringkas = jejak.length > 0;
    const breadcrumb = `
        <nav aria-label="Breadcrumb" class="min-w-0">
          <ol role="list" class="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-korpri-100">
            ${crumbs
              .map((c, i) => {
                const last = i === crumbs.length - 1;
                const isi = c.href && !last
                  ? `<a href="${c.href}" class="inline-flex min-h-[32px] items-center rounded underline-offset-4 hover:text-white hover:underline">${esc(c.label)}</a>`
                  : `<span class="font-semibold text-white" ${last ? 'aria-current="page"' : ''}>${esc(c.label)}</span>`;
                // Di pita ringkas (HP), "Beranda" disembunyikan agar jejak muat satu baris; logo tetap ke beranda
                const sembunyi = ringkas && i === 0 ? ' hidden sm:flex' : ' flex';
                const pemisah = i && !(ringkas && i === 1) ? ICON.chevron('h-3.5 w-3.5 text-korpri-300') : i ? `<span class="hidden sm:inline">${ICON.chevron('h-3.5 w-3.5 text-korpri-300')}</span>` : '';
                return `<li class="${sembunyi.trim()} items-center gap-1.5">${pemisah}${isi}</li>`;
              })
              .join('')}
          </ol>
        </nav>`;
    // Subtes tanpa bab menampilkan tabel kisi-kisi langsung di halaman; cukup tombol di header
    const tombolKisi = (cls) => !adaBab ? '' :
      `<button type="button" data-aksi="kisi" class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded bg-emas-500 px-4 py-2 text-sm font-bold text-korpri-950 transition hover:bg-emas-400 focus:outline-none focus-visible:ring-4 focus-visible:ring-emas-200 ${cls}" aria-haspopup="dialog">${ICON.tabel('h-4 w-4')} Kisi-Kisi<span class="sr-only"> ${esc(subtes.kode)}</span></button>`;

    elPita.innerHTML = ringkas
      ? `
      <div class="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        ${breadcrumb}
        ${tombolKisi('px-3')}
      </div>`
      : `
      <div class="mx-auto max-w-6xl px-4 py-4 sm:px-6 sm:py-6">
        ${breadcrumb}
        <div class="mt-3 flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <span class="grid h-12 w-12 shrink-0 place-items-center rounded text-base font-extrabold shadow-sm ${a.badge} ring-1 ring-white/20">${esc(subtes.kode)}</span>
            <div class="min-w-0">
              <p class="text-lg font-extrabold leading-tight sm:text-xl">${esc(subtes.nama)}</p>
              <p class="text-sm text-korpri-100">${totalSoal(subtes)} soal di ujian · ${subtes.topik.length} topik</p>
            </div>
          </div>
          ${tombolKisi('hidden sm:inline-flex')}
        </div>
        ${tombolKisi('mt-4 w-full sm:hidden')}
      </div>`;
    elPita.querySelectorAll('[data-aksi="kisi"]').forEach((b) => b.addEventListener('click', () => bukaKisi(subtes.id)));
  }

  // ---------- Daftar materi (sidebar & drawer) ----------
  function tocHTML(aktifKey, judulBagian = []) {
    const ringkasanOn = aktifKey === 'ringkasan';
    return `
      <nav aria-label="Daftar materi ${esc(subtes.kode)}" class="space-y-6 text-[13.5px]">
        <a href="#ringkasan" class="flex min-h-[44px] items-center gap-2 rounded px-3 py-2 font-semibold transition ${ringkasanOn ? 'bg-korpri-700 text-white' : 'text-slate-700 hover:bg-slate-100'}" ${ringkasanOn ? 'aria-current="page"' : ''}>
          ${ICON.rumah('h-4 w-4')} Ringkasan ${esc(subtes.kode)}
        </a>
        ${bab
          .map(
            (b) => `
          <div>
            <p class="mb-1.5 px-3 text-xs font-bold uppercase tracking-[0.12em] text-slate-600">${b.kode ? `${esc(b.kode)}. ` : ''}${esc(b.judul)}</p>
            <ul role="list" class="space-y-0.5 border-l border-slate-200 pl-2">
              ${(b.subbab || [])
                .map((s) => {
                  const key = `${b.id}/${s.id}`;
                  const on = key === aktifKey;
                  const isi = adaIsi(s);
                  const nSoal = s.soal?.length || 0;
                  const badge = !isi
                    ? '<span class="shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Segera hadir</span>'
                    : nSoal
                      ? `<span class="shrink-0 rounded px-2 py-0.5 text-xs font-bold ${on ? 'bg-white text-korpri-800' : 'bg-emas-100 text-emas-800'}">${nSoal} soal</span>`
                      : '';
                  const sub = on && judulBagian.length
                    ? `<ul role="list" class="mb-2 ml-3 mt-1 space-y-0.5 border-l-2 border-emas-300 pl-3">
                        ${judulBagian
                          .map((h) => `<li><button type="button" data-lompat="${esc(h.id)}" class="flex min-h-[44px] w-full items-center rounded px-2 py-2 text-left text-sm leading-snug text-slate-700 hover:bg-slate-100 hover:text-korpri-800">${esc(h.text)}</button></li>`)
                          .join('')}
                      </ul>`
                    : '';
                  return `
                    <li>
                      <a href="#${key}" class="flex min-h-[44px] items-center justify-between gap-2 rounded px-3 py-2 transition ${on ? 'bg-korpri-700 font-bold text-white' : isi ? 'text-slate-800 hover:bg-slate-100' : 'text-slate-600 hover:bg-slate-100'}" ${on ? 'aria-current="page"' : ''}>
                        <span class="min-w-0 truncate">${esc(s.judul)}</span>${badge}
                      </a>${sub}
                    </li>`;
                })
                .join('')}
            </ul>
          </div>`,
          )
          .join('')}
      </nav>`;
  }

  function renderToc(aktifKey, judulBagian) {
    if (!adaBab) return;
    const html = tocHTML(aktifKey, judulBagian);
    elSidebar.innerHTML = `<div class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6 pr-1">${html}</div>`;
    drawer.isi(html);
  }

  // Tombol "lompat ke bagian" di daftar isi (bukan hash, agar tidak bentrok dengan routing)
  document.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-lompat]');
    if (!btn) return;
    const target = document.getElementById(btn.dataset.lompat);
    if (!target) return;
    // Tunggu entri riwayat drawer dibuang dulu, supaya posisi gulir tidak dikembalikan browser
    await drawer?.tutup();
    target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    target.focus({ preventScroll: true });
  });

  // ---------- Tampilan: ringkasan ----------
  function renderRingkasan(fokusBab, { tidakDitemukan = false } = {}) {
    const st = statsMateri(materi);
    renderPita([]);
    renderToc('ringkasan');
    document.title = `${subtes.kode} | ${subtes.nama} · Materi SKD CPNS 2026`;

    const chip = (teks) => `<span class="inline-flex items-center rounded bg-white px-3 py-1 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">${teks}</span>`;

    const daftarBab = bab
      .map((b) => {
        const topik = subtes.topik.find((t) => t.id === b.topik);
        return `
          <section id="bab-${esc(b.id)}" class="overflow-hidden rounded border border-slate-200 bg-white shadow-sm transition" aria-labelledby="judul-bab-${esc(b.id)}">
            <div class="flex items-start gap-4 border-b border-slate-100 p-4 sm:p-5">
              <span class="grid h-10 w-10 shrink-0 place-items-center rounded bg-korpri-700 font-extrabold text-emas-300">${esc(b.kode || '•')}</span>
              <div class="min-w-0">
                <h2 id="judul-bab-${esc(b.id)}" class="text-lg font-bold text-slate-900">${esc(b.judul)}</h2>
                ${b.deskripsi ? `<p class="mt-0.5 text-[13.5px] text-slate-700">${fmt(b.deskripsi)}</p>` : ''}
                ${topik ? `<p class="mt-2 text-xs font-semibold text-slate-600">Kisi-kisi: <span class="rounded px-2 py-0.5 ring-1 ${a.soft}">${esc(topik.nama)} · ±${topik.jumlah} soal</span></p>` : ''}
              </div>
            </div>
            <ul role="list" class="divide-y divide-slate-100">
              ${(b.subbab || [])
                .map((s) => {
                  const isi = adaIsi(s);
                  const nSoal = s.soal?.length || 0;
                  return `
                  <li>
                    <a href="#${esc(b.id)}/${esc(s.id)}" class="flex min-h-[56px] items-center gap-3 px-4 py-2.5 transition hover:bg-slate-50 sm:px-5 ${isi ? '' : 'bg-slate-50/60'}">
                      <div class="min-w-0 flex-1">
                        <p class="font-semibold ${isi ? 'text-slate-900' : 'text-slate-600'}">${esc(s.judul)}</p>
                        ${s.subjudul ? `<p class="truncate text-sm text-slate-600">${esc(s.subjudul)}</p>` : ''}
                      </div>
                      ${isi
                        ? nSoal ? `<span class="shrink-0 rounded bg-emas-100 px-2.5 py-1 text-xs font-bold text-emas-800">${nSoal} soal</span>` : ''
                        : '<span class="shrink-0 rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Segera hadir</span>'}
                      ${isi ? ICON.chevron('h-4 w-4 shrink-0 text-slate-500') : ''}
                    </a>
                  </li>`;
                })
                .join('')}
            </ul>
          </section>`;
      })
      .join('');

    const kosong = `
      <section aria-labelledby="judul-kosong">
        <div class="rounded border border-slate-200 bg-white px-4 py-4 sm:px-5">
          <h2 id="judul-kosong" class="flex items-center gap-2 text-lg font-bold text-slate-900">${ICON.buku('h-5 w-5 shrink-0 text-emas-700')} Materi ${esc(subtes.kode)} sedang disiapkan</h2>
          <p class="mt-1 text-slate-700">Rangkuman dan latihan soal ditambahkan bertahap. Sementara itu, ini cakupan kisi-kisinya:</p>
        </div>
        <div class="mt-4">${renderKisiSubtes(subtes, { tautan })}</div>
      </section>`;

    elIsi.innerHTML = `
      ${tidakDitemukan ? `<p class="mb-5 flex items-center gap-2 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900" role="status">${ICON.info('h-5 w-5 shrink-0')} Subbab tidak ditemukan. Berikut ringkasan materi ${esc(subtes.kode)}.</p>` : ''}
      <header class="mb-8">
        <h1 class="text-2xl font-extrabold tracking-tight text-korpri-900 focus:outline-none sm:text-3xl" tabindex="-1">Materi ${esc(subtes.kode)}</h1>
        <p class="mt-2 max-w-baca leading-relaxed text-slate-700">${esc(subtes.deskripsi)}</p>
        <div class="mt-4 flex flex-wrap gap-2">
          ${adaBab ? chip(`${st.tersedia} dari ${st.subbab} materi tersedia`) : ''}
          ${st.soal ? chip(`${st.soal} latihan soal`) : ''}
          ${chip(`${totalSoal(subtes)} soal di ujian`)}
        </div>
        ${pertamaIsi ? `<a href="#${esc(pertamaIsi.bab.id)}/${esc(pertamaIsi.sub.id)}" class="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded bg-korpri-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300">Mulai: ${esc(pertamaIsi.sub.judul)} ${ICON.panahKanan('h-4 w-4')}</a>` : ''}
      </header>
      <div class="space-y-6">${adaBab ? daftarBab : kosong}</div>`;


    if (fokusBab) {
      const el = document.getElementById(`bab-${fokusBab}`);
      if (el) {
        el.scrollIntoView({ block: 'start' });
        el.classList.add('ring-4', 'ring-emas-300');
        setTimeout(() => el.classList.remove('ring-4', 'ring-emas-300'), 1600);
      }
    }
  }

  // ---------- Tampilan: subbab ----------
  function renderSubbab(b, s) {
    const idx = urutan.findIndex((u) => u.sub === s);
    const prev = urutan[idx - 1];
    const next = urutan[idx + 1];
    const nSoal = s.soal?.length || 0;
    const ctx = {};
    const kontenHTML = renderBlocks(s.konten, ctx);
    const judulBagian = [...ctx.headings];
    const referensi = (s.referensi || []).filter((r) => r?.url);
    if (referensi.length) judulBagian.push({ id: 'referensi', text: 'Referensi Materi' });
    if (nSoal) judulBagian.push({ id: 'latihan', text: `Latihan Soal (${nSoal})` });

    renderPita([{ label: b.judul, href: `#${b.id}` }, { label: s.judul }]);
    renderToc(`${b.id}/${s.id}`, judulBagian);
    document.title = `${s.judul}${s.subjudul ? ` | ${s.subjudul}` : ''} · ${subtes.kode} · Materi SKD CPNS 2026`;

    const chip = (teks, ikon = '') => `<span class="inline-flex items-center gap-1.5 rounded bg-white px-3 py-1 text-sm font-semibold text-slate-700 ring-1 ring-slate-200">${ikon}${teks}</span>`;

    const kosong = `
      <div class="rounded border border-slate-200 bg-white px-4 py-5 sm:px-5">
        <h2 class="flex items-center gap-2 text-lg font-bold text-slate-900">${ICON.buku('h-5 w-5 shrink-0 text-emas-700')} Materi ${esc(s.judul)} segera hadir</h2>
        <p class="mt-1 text-slate-700">Bagian ini belum memiliki rangkuman dan latihan soal.</p>
        ${pertamaIsi ? `<a href="#${esc(pertamaIsi.bab.id)}/${esc(pertamaIsi.sub.id)}" class="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded bg-korpri-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300">Buka materi yang tersedia: ${esc(pertamaIsi.sub.judul)} ${ICON.panahKanan('h-4 w-4')}</a>` : ''}
      </div>`;

    // Referensi: tampilan mengikuti sumbernya (YouTube merah + thumbnail, Google Drive putih + logo).
    const refs = referensi.map((r) => ({ ...r, info: infoTautan(r.url) }));
    const BARU = '<span class="sr-only"> (membuka tab baru)</span>';
    const fokusRing = 'focus:outline-none focus-visible:ring-4';

    const tombolSumber = (r) => {
      const { jenis, aksi } = r.info;
      const dasar = `inline-flex min-h-[44px] items-center gap-2 rounded px-3.5 py-1 text-sm font-bold transition ${fokusRing}`;
      if (jenis === 'youtube') {
        return `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="${dasar} bg-[#CC0000] text-white hover:bg-[#A80000] focus-visible:ring-red-200">${ikonYouTube('h-4 w-[1.4rem] shrink-0', { putih: true })}${aksi}${BARU}</a>`;
      }
      if (jenis === 'drive') {
        return `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="${dasar} border border-[#c4c7c5] bg-white text-[#1f1f1f] hover:bg-[#f1f4f9] focus-visible:ring-[#d3e3fd]">${ikonDrive('h-4 w-[1.1rem] shrink-0')}${aksi}${BARU}</a>`;
      }
      return `<a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="${dasar} bg-white text-korpri-800 ring-1 ring-korpri-200 hover:bg-korpri-50 focus-visible:ring-korpri-200">${ICON.luar('h-4 w-4 shrink-0')}${aksi}${BARU}</a>`;
    };

    const kartuRef = (r) => {
      const { jenis, ket, idVideo } = r.info;
      const judul = esc(r.judul || r.url);
      const kartu = `group flex rounded border border-slate-200 bg-white transition hover:border-slate-300 hover:bg-slate-50 ${fokusRing} focus-visible:ring-korpri-200`;
      if (jenis === 'youtube' && idVideo) {
        // Gaya daftar video YouTube: thumbnail 16:9 di kiri, judul + nama sumber di kanan
        return `
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="${kartu} items-start gap-3 p-2.5">
            <span class="relative aspect-video w-36 shrink-0 overflow-hidden rounded bg-[#0f0f0f] sm:w-44">
              <img data-thumb src="https://i.ytimg.com/vi_webp/${esc(idVideo)}/mqdefault.webp" alt="" width="320" height="180" loading="lazy" decoding="async" referrerpolicy="no-referrer" class="absolute inset-0 h-full w-full object-cover">
              <span class="absolute inset-0 grid place-items-center">${ikonYouTube('h-6 w-[2.1rem] opacity-90 transition group-hover:opacity-100')}</span>
            </span>
            <span class="min-w-0 flex-1 py-0.5">
              <span class="line-clamp-3 font-bold leading-snug text-slate-900">${judul}</span>
              <span class="mt-1.5 flex items-center gap-1.5 text-sm text-slate-600">${ikonYouTube('h-3 w-[1.05rem] shrink-0')} YouTube ${ICON.luar('h-3.5 w-3.5 shrink-0 text-slate-500')}${BARU}</span>
            </span>
          </a>`;
      }
      const ikon = jenis === 'youtube'
        ? `<span class="grid h-11 w-11 shrink-0 place-items-center rounded border border-slate-200 bg-white">${ikonYouTube('h-5 w-7')}</span>`
        : jenis === 'drive'
          ? `<span class="grid h-11 w-11 shrink-0 place-items-center rounded border border-slate-200 bg-white">${ikonDrive('h-6 w-6')}</span>`
          : `<span class="grid h-11 w-11 shrink-0 place-items-center rounded bg-korpri-50 text-korpri-700">${ICON.luar('h-5 w-5')}</span>`;
      return `
          <a href="${esc(r.url)}" target="_blank" rel="noopener noreferrer" class="${kartu} min-h-[64px] items-center gap-3 px-3 py-2.5">
            ${ikon}
            <span class="min-w-0 flex-1">
              <span class="block font-bold leading-snug text-slate-900">${judul}</span>
              <span class="mt-0.5 block text-sm text-slate-600">${esc(ket)}${BARU}</span>
            </span>
            ${ICON.luar('h-4 w-4 shrink-0 text-slate-500')}
          </a>`;
    };

    const bagianReferensi = refs.length
      ? `
      <section id="referensi" class="mt-12 focus:outline-none" tabindex="-1" aria-labelledby="judul-referensi">
        <h2 id="judul-referensi" class="mb-4 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 sm:text-2xl">
          <span class="h-6 w-1.5 shrink-0 rounded bg-emas-500" aria-hidden="true"></span>
          Referensi Materi
        </h2>
        <ul role="list" class="max-w-baca space-y-2">
          ${refs.map((r) => `<li>${kartuRef(r)}</li>`).join('')}
        </ul>
      </section>`
      : '';
    // Tombol cepat di bawah judul: satu per jenis sumber (YouTube, Google Drive)
    const tombolCepat = ['youtube', 'drive']
      .map((j) => refs.find((r) => r.info.jenis === j))
      .filter(Boolean)
      .map(tombolSumber)
      .join('');

    const latihan = nSoal
      ? `
      <section id="latihan" class="mt-14 focus:outline-none" tabindex="-1" aria-labelledby="judul-latihan">
        <h2 id="judul-latihan" class="mb-2 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 sm:text-2xl">
          <span class="h-6 w-1.5 shrink-0 rounded bg-emas-500" aria-hidden="true"></span>
          Latihan Soal
          <span class="rounded bg-korpri-100 px-2.5 py-0.5 text-sm font-bold text-korpri-800">${nSoal}</span>
        </h2>
        <p id="petunjuk-latihan" class="mb-4 text-slate-700">${PETUNJUK_TUTUP}</p>
        <div id="daftar-soal">${renderPaketSoal(s.soal)}</div>
        <div class="no-print mt-6 flex justify-center border-t border-slate-200 pt-5">
          <button type="button" data-aksi="semua" data-terbuka="0" class="inline-flex min-h-[44px] items-center gap-2 rounded border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-korpri-300 hover:text-korpri-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400">
            ${ICON.mata('h-4 w-4')} <span>Buka semua jawaban</span>
          </button>
        </div>
      </section>`
      : '';

    const navKartu = (u, arah) => {
      if (!u) return '<span class="hidden sm:block"></span>';
      const kanan = arah === 'next';
      return `
        <a href="#${esc(u.bab.id)}/${esc(u.sub.id)}" rel="${kanan ? 'next' : 'prev'}"
          class="group flex min-h-[72px] items-center gap-3 rounded border border-slate-200 bg-white p-4 shadow-sm transition hover:border-korpri-300 hover:shadow ${kanan ? 'flex-row-reverse text-right sm:col-start-2' : ''}">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded bg-korpri-50 text-korpri-700 transition group-hover:bg-korpri-700 group-hover:text-white">${kanan ? ICON.panahKanan('h-5 w-5') : ICON.panahKiri('h-5 w-5')}</span>
          <span class="min-w-0">
            <span class="block text-xs font-semibold uppercase tracking-wide text-slate-600">${kanan ? 'Berikutnya' : 'Sebelumnya'}</span>
            <span class="block truncate font-bold ${adaIsi(u.sub) ? 'text-slate-900' : 'text-slate-600'}">${esc(u.sub.judul)}${adaIsi(u.sub) ? '' : ' <span class="font-semibold text-slate-500">· Segera hadir</span>'}</span>
          </span>
        </a>`;
    };

    elIsi.innerHTML = `
      <article>
        <header class="mb-8 border-b border-slate-200 pb-6">
          <h1 class="text-[1.575rem] font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-none sm:text-4xl" tabindex="-1">${esc(s.judul)}</h1>
          ${s.subjudul ? `<p class="mt-2 text-lg leading-snug text-slate-700">${esc(s.subjudul)}</p>` : ''}
          <div class="mt-4 flex flex-wrap gap-2">
            ${s.lambang ? chip(`Lambang: ${esc(s.lambang)}`) : ''}
            ${tombolCepat}
            ${nSoal ? `<button type="button" data-lompat="latihan" class="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-emas-100 px-3 py-1 text-sm font-bold text-emas-800 ring-1 ring-emas-200 hover:bg-emas-200">${ICON.soal('h-4 w-4')} ${nSoal} latihan soal</button>` : ''}
          </div>
        </header>
        ${s.konten?.length ? `<div class="materi">${kontenHTML}</div>` : nSoal ? '' : kosong}
        ${bagianReferensi}
        ${latihan}
        <nav aria-label="Navigasi materi" class="mt-14 grid gap-3 sm:grid-cols-2">
          ${navKartu(prev, 'prev')}${navKartu(next, 'next')}
        </nav>
      </article>`;

    // Thumbnail YouTube gagal dimuat (offline/diblokir): sisakan kotak gelap + logo
    elIsi.querySelectorAll('img[data-thumb]').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));

    elIsi.querySelector('[data-aksi="semua"]')?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const buka = btn.dataset.terbuka !== '1';
      btn.dataset.terbuka = buka ? '1' : '0';
      btn.innerHTML = `${buka ? ICON.mataTutup('h-4 w-4') : ICON.mata('h-4 w-4')} <span>${buka ? 'Tutup semua jawaban' : 'Buka semua jawaban'}</span>`;
      setSemuaSoal($('daftar-soal'), buka);
      $('petunjuk-latihan').innerHTML = buka ? 'Semua kunci dan pembahasan sedang ditampilkan.' : PETUNJUK_TUTUP;
    });
  }

  // ---------- Router ----------
  let pertama = true;
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    const [babId, subId] = h.split('/');
    const b = bab.find((x) => x.id === babId);
    const s = b?.subbab?.find((x) => x.id === subId);

    drawer?.tutup();
    const salah = (babId && babId !== 'ringkasan' && !b) || (b && subId && !s);
    if (b && s) renderSubbab(b, s);
    else renderRingkasan(b && !subId ? b.id : null, { tidakDitemukan: salah });

    if (!pertama && !(b && !subId)) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    if (!pertama) elIsi.querySelector('h1')?.focus({ preventScroll: true });
    pertama = false;

    // Simpan kerangka muat dari tampilan ini, untuk dibuka lagi nanti (assets/js/kerangka.js)
    if (!salah) {
      simpanKerangka(
        `subtes:${subtes.id}#${b && s ? `${b.id}/${s.id}` : 'ringkasan'}`,
        [
          { id: 'site-header', abu: false },
          { id: 'pita', gelap: true },
          ...(adaBab ? [{ id: 'sidebar' }] : []),
          { id: 'isi' },
          { id: 'site-footer', abu: false },
        ],
        { tanpaSidebar: !adaBab },
      );
    }
  }

  window.addEventListener('hashchange', route);
  route();
}

// ---------- Drawer daftar materi (seluler) ----------
function buatDrawer() {
  const dlg = document.createElement('dialog');
  dlg.className = 'drawer m-0 h-[100dvh] max-h-[100dvh] w-[min(88vw,22rem)] max-w-none overflow-hidden bg-white p-0 text-slate-800 shadow-2xl';
  dlg.setAttribute('aria-labelledby', 'drawer-judul');
  dlg.innerHTML = `
    <div class="flex h-full flex-col">
      <div class="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <p id="drawer-judul" class="text-base font-extrabold text-korpri-900">Daftar Materi</p>
        <button type="button" data-tutup class="grid h-11 w-11 place-items-center rounded text-slate-600 hover:bg-slate-100 hover:text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup daftar materi">${ICON.tutup()}</button>
      </div>
      <div class="drawer-isi flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]"></div>
    </div>`;
  document.body.appendChild(dlg);
  dlg.querySelector('[data-tutup]').addEventListener('click', () => dlg.close());
  // Klik backdrop → tutup. Tautan materi & tombol Kembali ditangani dialogBerriwayat.
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
  // Tutup otomatis jika layar melebar ke mode desktop
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => e.matches && dlg.open && dlg.close());
  const riwayat = dialogBerriwayat(dlg);

  return {
    buka: riwayat.buka,
    tutup: riwayat.tutup,
    isi: (html) => (dlg.querySelector('.drawer-isi').innerHTML = html),
  };
}
