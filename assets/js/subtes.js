// Halaman subtes (subtes.html?id=twk). Routing via hash: #ringkasan | #poin-<topik> | #<bab> | #<bab>/<subbab>
// Materi disusun mengikuti kisi-kisi: bab dikelompokkan per poin dan bernomor <poin>.<urutan>.
import {
  fetchJSON, renderHeader, renderFooter, renderError, setupKisiModal, dialogBerriwayat, renderKisiSubtes,
  totalSoal, statsMateri, strukturKisi, adaIsi, aksen, esc, fmt, ICON, infoTautan, ikonYouTube, ikonDrive,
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
const PETUNJUK_BUKA = 'Semua kunci dan pembahasan sedang ditampilkan. Jawaban yang sudah kamu pilih ikut dicek.';
const LABEL_SEMUA = {
  buka: `${ICON.mata('h-4 w-4 shrink-0')}<span>Buka semua kunci</span>`,
  tutup: `${ICON.mataTutup('h-4 w-4 shrink-0')}<span>Sembunyikan semua pembahasan</span>`,
};

// ---------- Posisi gulir daftar materi ----------
// Daftar materi digambar ulang tiap pindah bagian. Supaya tidak melompat ke atas, menu yang
// diklik dijaga di posisi layar yang sama seperti saat diklik. Bila menu aktif tidak terlihat
// (baru membuka halaman, atau pindah lewat tombol Berikutnya), daftar digulir sampai menu itu
// berada di sepertiga atas wadahnya. Drawer yang tertutup diatur saat dibuka.
const gulirToc = new WeakMap(); // wadah → { atas, jangkar: { href, t } | null }
const keadaanToc = (w) => {
  if (!gulirToc.has(w)) gulirToc.set(w, { atas: 0, jangkar: null });
  return gulirToc.get(w);
};
const tampil = (el) => el.getClientRects().length > 0;

function pantauGulirToc(w) {
  w.addEventListener('scroll', () => tampil(w) && (keadaanToc(w).atas = w.scrollTop), { passive: true });
}

// Catat posisi menu yang diklik (fase capture: sebelum dialog/routing bereaksi)
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  const w = a?.closest('[data-toc-gulir]');
  if (w) keadaanToc(w).jangkar = { href: a.getAttribute('href'), t: a.getBoundingClientRect().top - w.getBoundingClientRect().top };
}, true);

function posisikanToc(w) {
  if (!tampil(w)) return;
  const k = keadaanToc(w);
  w.scrollTop = k.atas;
  const aktif = w.querySelector('a[aria-current="page"]');
  if (aktif) {
    const t = aktif.getBoundingClientRect().top - w.getBoundingClientRect().top;
    if (k.jangkar?.href === aktif.getAttribute('href')) w.scrollTop += t - k.jangkar.t;
    else if (t < 0 || t + aktif.offsetHeight > w.clientHeight) w.scrollTop += t - w.clientHeight / 3;
  }
  k.jangkar = null;
  k.atas = w.scrollTop;
}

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

/**
 * Halaman subtes yang materinya belum ada: tawarkan subtes lain yang sudah berisi, supaya tidak
 * buntu. Dimuat belakangan; bila gagal atau tidak ada yang berisi, wadahnya tetap tersembunyi.
 */
async function isiSubtesLain(wadah, subtes) {
  const lain = await Promise.all(
    kisi.subtes
      .filter((s) => s.id !== subtes.id && s.materi)
      .map((s) => fetchJSON(s.materi).then((m) => ((m.bab || []).length ? s : null), () => null)),
  );
  const ada = lain.filter(Boolean);
  if (!ada.length || !wadah.isConnected) return;
  wadah.innerHTML = `
    <p class="mt-4 text-sm font-semibold text-slate-800">Materi yang sudah bisa dipelajari:</p>
    <div class="mt-2 flex flex-wrap gap-2">
      ${ada.map((s) => `<a href="subtes.html?id=${esc(s.id)}" class="inline-flex min-h-[44px] items-center gap-2 rounded bg-korpri-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300">${esc(s.kode)}: ${esc(s.nama)} ${ICON.panahKanan('h-4 w-4 shrink-0')}</a>`).join('')}
    </div>`;
  wadah.hidden = false;
}

function mulai(subtes, materi) {
  const a = aksen(subtes.id);
  const bab = materi.bab || [];
  const adaBab = bab.length > 0;
  // Bab per poin kisi-kisi, bernomor <poin>.<urutan> (lihat strukturKisi di core.js)
  const struktur = strukturKisi(subtes, materi);

  // Urutan datar semua subbab mengikuti kisi-kisi (untuk navigasi Sebelumnya/Berikutnya)
  const urutan = struktur.urutan.flatMap((e) => (e.bab.subbab || []).map((s) => ({ bab: e.bab, sub: s })));

  // Subbab pertama yang sudah berisi (tujuan tombol "Materi pertama")
  const pertamaIsi = urutan.find((u) => adaIsi(u.sub));

  const modalKisi = setupKisiModal(kisi, { [subtes.id]: materi });
  // Saat membaca subbab, kisi-kisi dibuka langsung pada poinnya dengan subbab itu ditandai
  let kisiAktif = {};
  const bukaKisi = () => modalKisi(subtes.id, kisiAktif);
  const drawer = adaBab ? buatDrawer() : null;
  // Di HP, "Daftar Materi" ada di header yang menempel, jadi selalu terjangkau saat membaca
  renderHeader({ aktif: subtes.id, onKisi: bukaKisi, onDaftar: drawer ? () => drawer.buka() : null });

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
                  ? `<a href="${c.href}" class="-my-1.5 inline-flex min-h-[44px] items-center rounded underline-offset-4 hover:text-white hover:underline">${esc(c.label)}</a>`
                  : `<span class="font-semibold text-white" ${last ? 'aria-current="page"' : ''}>${esc(c.label)}</span>`;
                // Di pita ringkas (HP), "Beranda" disembunyikan agar jejak muat satu baris (logo tetap ke
                // beranda), dan judul subbab hanya untuk pembaca layar karena sudah menjadi h1 tepat di bawahnya
                const sembunyi = ringkas && i === 0 ? ' hidden sm:flex' : ringkas && last ? ' sr-only sm:not-sr-only sm:flex' : ' flex';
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
              <p class="text-sm text-korpri-100">${totalSoal(subtes)} soal di ujian · ${subtes.topik.length} poin kisi-kisi</p>
            </div>
          </div>
          ${tombolKisi('hidden sm:inline-flex')}
        </div>
        ${tombolKisi('mt-4 w-full sm:hidden')}
      </div>`;
    elPita.querySelectorAll('[data-aksi="kisi"]').forEach((b) => b.addEventListener('click', bukaKisi));
  }

  // ---------- Daftar materi (sidebar & drawer) ----------
  // Dikelompokkan per poin kisi-kisi, dipisah garis tipis horizontal; poin yang belum punya materi
  // tetap tampil (Segera hadir) agar urutannya sama dengan kisi-kisi. Hierarki ditunjukkan lewat
  // jorokan saja: subbab sejajar dengan nama poin/bab di atasnya. Tiap bab bisa dibuka-tutup:
  // awalnya tertutup, kecuali bab yang sedang dibaca. Hanya subbab yang sedang dibaca yang disorot
  // (blok biru), dengan daftar bagian halamannya menempel di bawahnya.
  // Bab yang dibuka/ditutup sendiri oleh pengguna diingat selama halaman terbuka.
  const tocBuka = new Map(); // id bab → terbuka?
  document.addEventListener('click', (e) => {
    const ringkasanBab = e.target.closest('details.toc-bab > summary');
    // Saat event click, <details> belum berganti keadaan: keadaan barunya kebalikan dari sekarang
    if (ringkasanBab) tocBuka.set(ringkasanBab.parentElement.dataset.bab, !ringkasanBab.parentElement.open);
  });

  function tocHTML(aktifKey, judulBagian = []) {
    const ringkasanOn = aktifKey === 'ringkasan';
    const babAktif = aktifKey.includes('/') ? aktifKey.split('/')[0] : '';

    const itemSub = (b, s) => {
      const key = `${b.id}/${s.id}`;
      const on = key === aktifKey;
      const isi = adaIsi(s);
      const nSoal = s.soal?.length || 0;
      // Jumlah soal cukup teks biasa: emas disimpan untuk tombol Kisi-Kisi dan penanda bagian aktif
      const badge = !isi
        ? '<span class="shrink-0 text-xs text-slate-600">Segera hadir</span>'
        : nSoal
          ? `<span class="shrink-0 text-xs tabular-nums ${on ? 'text-korpri-100' : 'text-slate-600'}">${nSoal} soal</span>`
          : '';
      const bagian = on && judulBagian.length > 0;
      const sub = bagian
        ? `<ul role="list" class="rounded-b bg-korpri-50 p-1">
            ${judulBagian
              .map((h) => `<li><button type="button" data-lompat="${esc(h.id)}" class="flex min-h-[44px] w-full items-start gap-2.5 rounded px-2.5 py-2.5 text-left text-[13px] leading-snug text-slate-700 transition hover:bg-white hover:text-korpri-900"><span class="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true"></span><span class="min-w-0">${esc(h.text)}</span></button></li>`)
              .join('')}
          </ul>`
        : '';
      return `
        <li>
          <a href="#${key}" class="flex min-h-[44px] items-center justify-between gap-3 px-3 py-2 leading-snug transition ${bagian ? 'rounded-t' : 'rounded'} ${on ? 'bg-korpri-700 font-semibold text-white' : isi ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-600 hover:bg-slate-100'}" ${on ? 'aria-current="page"' : ''}>
            <span class="min-w-0">${esc(s.judul)}</span>${badge}
          </a>${sub}
        </li>`;
    };

    // Ubin nomor poin kisi-kisi; abu-abu bila poinnya belum punya materi
    const ubinPoin = (no, ada) => `<span class="grid h-6 w-6 shrink-0 place-items-center rounded text-xs font-bold tabular-nums ${ada ? 'bg-korpri-700 text-emas-300' : 'bg-slate-200 text-slate-700'}" aria-hidden="true">${no}</span>`;

    // Poin tunggal (lihat strukturKisi): baris bab memakai ubin nomor poin, bukan kode "1.1".
    // Daftar subbab menjorok pl-8 sehingga teksnya sejajar dengan nama bab (setelah ubin/kode).
    const grupBab = ({ bab: b, kode, poin }) => {
      const tunggal = poin?.tunggal;
      const aktif = b.id === babAktif;
      const buka = aktif || tocBuka.get(b.id) === true;
      const n = (b.subbab || []).length;
      return `
      <details class="toc-bab group" data-bab="${esc(b.id)}" ${buka ? 'open' : ''}>
        <summary class="flex min-h-[44px] cursor-pointer items-center gap-2 rounded px-3 py-2 font-bold leading-snug transition hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400 ${aktif ? 'text-korpri-900' : 'text-slate-900'}">
          ${tunggal
            ? ubinPoin(poin.no, true)
            : kode ? `<span class="min-w-6 shrink-0 text-xs font-bold tabular-nums text-slate-500">${kode}</span>` : ''}
          <span class="min-w-0 flex-1">${tunggal ? `<span class="sr-only">Poin ${poin.no} kisi-kisi: </span>` : kode ? `<span class="sr-only">Materi ${esc(kode)}: </span>` : ''}${esc(b.judul)}${aktif ? '<span class="sr-only"> (sedang dibaca)</span>' : ''}</span>
          <span class="shrink-0 text-xs font-normal text-slate-600">${n} subbab</span>
          ${ICON.chevronBawah('h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180')}
        </summary>
        <ul role="list" class="mt-0.5 space-y-0.5 pb-1 pl-8">
          ${(b.subbab || []).map((s) => itemSub(b, s)).join('')}
        </ul>
      </details>`;
    };

    // Semua poin memakai baris yang sama (ubin nomor + nama tebal), apa pun jumlah babnya. Poin
    // dengan beberapa bab (mis. 4 konsensus) menaruh baris babnya di bawah, menjorok sejajar nama poin.
    const labelPoin = (no, nama, ada) => `
      <p class="flex min-h-[44px] items-center gap-2 px-3 py-2 font-bold leading-snug ${ada ? 'text-slate-900' : 'text-slate-600'}">
        ${no ? ubinPoin(no, ada) : ''}
        <span class="min-w-0 flex-1">${no ? `<span class="sr-only">Poin ${no} kisi-kisi: </span>` : ''}${esc(nama)}</span>
        ${ada ? '' : '<span class="shrink-0 text-xs font-normal text-slate-600">Segera hadir</span>'}
      </p>`;
    const anakPoin = (daftar) => `<div class="space-y-0.5 pl-8">${daftar.map(grupBab).join('')}</div>`;

    const grupPoin = (p) => p.tunggal
      ? `<div class="py-1.5">${grupBab(p.bab[0])}</div>`
      : p.bab.length
      ? `<div class="py-1.5">${labelPoin(p.no, p.topik.nama, true)}${anakPoin(p.bab)}</div>`
      : `<div class="py-1.5">${labelPoin(p.no, p.topik.nama, false)}</div>`;

    return `
      <nav aria-label="Daftar materi ${esc(subtes.kode)}" class="divide-y divide-slate-200 text-[13.5px]">
        <div class="pb-1.5">
          <a href="#ringkasan" class="flex min-h-[44px] items-center gap-2 rounded px-3 py-2 font-semibold transition ${ringkasanOn ? 'bg-korpri-700 text-white' : 'text-slate-700 hover:bg-slate-100'}" ${ringkasanOn ? 'aria-current="page"' : ''}>
            <span class="grid w-6 shrink-0 place-items-center">${ICON.rumah('h-4 w-4')}</span>Ringkasan ${esc(subtes.kode)}
          </a>
        </div>
        ${struktur.poin.map(grupPoin).join('')}
        ${struktur.lain.length ? `<div class="py-1.5">${labelPoin(0, 'Materi lainnya', true)}${anakPoin(struktur.lain)}</div>` : ''}
      </nav>`;
  }

  // Wadah gulir sidebar dibuat sekali (bukan tiap render) supaya posisi gulirnya tidak hilang
  let tocWadah = null;
  function renderToc(aktifKey, judulBagian) {
    if (!adaBab) return;
    const html = tocHTML(aktifKey, judulBagian);
    if (!tocWadah) {
      elSidebar.innerHTML = '<div data-toc-gulir class="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto overscroll-contain pb-6 pr-1"></div>';
      tocWadah = elSidebar.firstElementChild;
      pantauGulirToc(tocWadah);
    }
    tocWadah.innerHTML = html;
    posisikanToc(tocWadah);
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
  // Bagian per poin kisi-kisi (nomor, nama, perkiraan soal, bentuk soal), lalu kartu bab bernomor
  // di bawahnya. Poin yang belum punya materi tampil ringkas dengan label "Segera hadir".
  function renderRingkasan(fokus, { tidakDitemukan = false } = {}) {
    const st = statsMateri(materi);
    // Dihitung per poin kisi-kisi, bukan per subbab: "22 dari 22 materi" terbaca lengkap padahal
    // ada poin yang belum punya materi sama sekali
    const poinTerisi = struktur.poin.filter((p) => p.bab.length).length;
    const statistik = [
      `${poinTerisi} dari ${struktur.poin.length} poin kisi-kisi terisi`,
      st.tersedia < st.subbab ? `${st.tersedia} dari ${st.subbab} subbab tersedia` : `${st.subbab} subbab`,
      st.soal ? `${st.soal} latihan soal` : '',
    ].filter(Boolean).join(' · ');
    kisiAktif = {};
    renderPita([]);
    renderToc('ringkasan');
    document.title = `${subtes.kode} | ${subtes.nama} · Materi SKD CPNS 2026`;

    // Poin tunggal: judul poin sudah menjadi judul materinya, jadi kartu langsung dibuka deskripsi
    const kartuBab = ({ bab: b, kode, poin }) => `
      <section id="bab-${esc(b.id)}" class="scroll-mt-24 overflow-hidden rounded border border-slate-200 bg-white shadow-sm transition" aria-labelledby="${poin?.tunggal ? `judul-poin-${esc(poin.topik.id)}` : `judul-bab-${esc(b.id)}`}">
        ${poin?.tunggal
          ? b.deskripsi ? `<p class="border-b border-slate-100 px-4 py-3.5 text-[13.5px] text-slate-700 sm:px-5">${fmt(b.deskripsi)}</p>` : ''
          : `<div class="flex items-start gap-4 border-b border-slate-100 p-4 sm:p-5">
          <span class="grid h-10 min-w-10 shrink-0 place-items-center rounded bg-korpri-700 px-1.5 font-extrabold tabular-nums text-emas-300" aria-hidden="true">${esc(kode || '•')}</span>
          <div class="min-w-0">
            <h3 id="judul-bab-${esc(b.id)}" class="text-lg font-bold leading-snug text-slate-900">${kode ? `<span class="sr-only">Materi ${esc(kode)}: </span>` : ''}${esc(b.judul)}</h3>
            ${b.deskripsi ? `<p class="mt-0.5 text-[13.5px] text-slate-700">${fmt(b.deskripsi)}</p>` : ''}
          </div>
        </div>`}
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
                    ${s.subjudul ? `<p class="line-clamp-2 text-sm leading-snug text-slate-600">${esc(s.subjudul)}</p>` : ''}
                  </div>
                  ${isi
                    ? nSoal ? `<span class="shrink-0 text-xs tabular-nums text-slate-600">${nSoal} soal</span>` : ''
                    : '<span class="shrink-0 text-xs text-slate-600">Segera hadir</span>'}
                  ${isi ? ICON.chevron('h-4 w-4 shrink-0 text-slate-500') : ''}
                </a>
              </li>`;
            })
            .join('')}
        </ul>
      </section>`;

    const bagianPoin = (p) => {
      const t = p.topik;
      const ada = p.bab.length > 0;
      // Poin tunggal memakai ejaan judul babnya ("Bela Negara"), sama dengan daftar materi
      const nama = p.tunggal ? p.bab[0].bab.judul : t.nama;
      return `
        <section id="poin-${esc(t.id)}" class="scroll-mt-24" aria-labelledby="judul-poin-${esc(t.id)}">
          <div class="flex items-start gap-3">
            <span class="grid h-8 w-8 shrink-0 place-items-center rounded font-extrabold tabular-nums ${ada ? 'bg-korpri-700 text-emas-300' : 'bg-slate-200 text-slate-600'}" aria-hidden="true">${p.no}</span>
            <div class="min-w-0 flex-1">
              <h2 id="judul-poin-${esc(t.id)}" class="text-xl font-extrabold leading-8 tracking-tight ${ada ? 'text-korpri-900' : 'text-slate-700'}"><span class="sr-only">Poin ${p.no} kisi-kisi: </span>${esc(nama)}</h2>
              <p class="text-sm leading-snug text-slate-600"><span class="font-semibold ${a.teks}">±${t.jumlah} soal di ujian</span> · Bentuk soal: ${t.bentuk.map(esc).join('; ')}</p>
            </div>
            ${ada ? '' : '<span class="mt-1 shrink-0 rounded bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">Segera hadir</span>'}
          </div>
          ${ada ? `<div class="mt-4 space-y-4 sm:ml-11">${p.bab.map(kartuBab).join('')}</div>` : ''}
        </section>`;
    };

    // Contoh penomoran dari data: bab bernomor pertama (poin tunggal tidak bernomor)
    const contoh = struktur.poin.flatMap((p) => p.bab).find((e) => e.kode);
    const catatanNomor = contoh
      ? `<p class="mb-8 max-w-baca text-sm leading-relaxed text-slate-600">Materi disusun mengikuti ${struktur.poin.length} poin kisi-kisi ${esc(subtes.kode)}. Nomor materi menunjukkan poinnya: <strong class="whitespace-nowrap font-semibold text-slate-800">${esc(contoh.kode)} ${esc(contoh.bab.judul)}</strong> adalah materi ${contoh.kode.endsWith('.1') ? 'pertama' : `ke-${contoh.kode.split('.')[1]}`} poin ${contoh.poin.no} (${esc(contoh.poin.topik.nama)}).${struktur.poin.some((p) => p.tunggal) ? ' Poin yang materinya hanya satu bab langsung berisi subbab, tanpa nomor tambahan.' : ''}</p>`
      : '';

    const daftarPoin = `
      ${catatanNomor}
      <div class="space-y-10">
        ${struktur.poin.map(bagianPoin).join('')}
        ${struktur.lain.length ? `
        <section aria-labelledby="judul-poin-lain">
          <h2 id="judul-poin-lain" class="text-xl font-extrabold leading-8 tracking-tight text-korpri-900">Materi lainnya</h2>
          <div class="mt-4 space-y-4">${struktur.lain.map(kartuBab).join('')}</div>
        </section>` : ''}
      </div>`;

    const kosong = `
      <section aria-labelledby="judul-kosong">
        <div class="rounded border border-slate-200 bg-white px-4 py-4 sm:px-5">
          <h2 id="judul-kosong" class="flex items-center gap-2 text-lg font-bold text-slate-900">${ICON.buku('h-5 w-5 shrink-0 text-emas-700')} Materi ${esc(subtes.kode)} sedang disiapkan</h2>
          <p class="mt-1 text-slate-700">Rangkuman dan latihan soal ditambahkan bertahap. Sementara itu, ini cakupan kisi-kisinya:</p>
          <div data-subtes-lain hidden></div>
        </div>
        <div class="mt-4">${renderKisiSubtes(subtes, { materi })}</div>
      </section>`;

    elIsi.innerHTML = `
      ${tidakDitemukan ? `<p class="mb-5 flex items-center gap-2 rounded border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900" role="status">${ICON.info('h-5 w-5 shrink-0')} Bagian yang dicari tidak ditemukan. Berikut ringkasan materi ${esc(subtes.kode)}.</p>` : ''}
      <header class="mb-8">
        <h1 class="text-[1.575rem] font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-none sm:text-4xl" tabindex="-1">Materi ${esc(subtes.kode)}</h1>
        <p class="mt-2 max-w-baca leading-relaxed text-slate-700">${esc(subtes.deskripsi)}</p>
        ${adaBab ? `<p class="mt-3 text-sm leading-relaxed text-slate-600">${statistik}</p>` : ''}
        ${pertamaIsi ? `<a href="#${esc(pertamaIsi.bab.id)}/${esc(pertamaIsi.sub.id)}" class="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded bg-korpri-700 px-4 py-2 text-sm font-bold text-white transition hover:bg-korpri-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300">Materi pertama ${ICON.panahKanan('h-4 w-4')}</a>` : ''}
      </header>
      ${adaBab ? daftarPoin : `<div class="space-y-6">${kosong}</div>`}`;

    const wadahLain = elIsi.querySelector('[data-subtes-lain]');
    if (wadahLain) isiSubtesLain(wadahLain, subtes);

    // #<bab> menyorot kartu babnya; #poin-<topik> cukup menggulir ke bagian poin itu
    const el = fokus && document.getElementById(fokus);
    if (el) {
      el.scrollIntoView({ block: 'start' });
      if (fokus.startsWith('bab-')) {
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
    // Latihan berikutnya (untuk tombol di rekap latihan): subbab sesudahnya yang punya soal
    const lanjutSoal = urutan.slice(idx + 1).find((u) => u.sub.soal?.length);
    const nSoal = s.soal?.length || 0;
    const ctx = {};
    const kontenHTML = renderBlocks(s.konten, ctx);
    const judulBagian = [...ctx.headings];
    const referensi = (s.referensi || []).filter((r) => r?.url);
    if (referensi.length) judulBagian.push({ id: 'referensi', text: 'Referensi Materi' });
    if (nSoal) judulBagian.push({ id: 'latihan', text: `Latihan Soal (${nSoal})` });

    const info = struktur.info(b);
    const poin = info?.poin;
    kisiAktif = { topik: poin?.topik.id, aktif: `${b.id}/${s.id}` };

    renderPita([{ label: b.judul, href: `#${b.id}` }, { label: s.judul }]);
    renderToc(`${b.id}/${s.id}`, judulBagian);
    document.title = `${s.judul}${s.subjudul ? ` | ${s.subjudul}` : ''} · ${subtes.kode} · Materi SKD CPNS 2026`;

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
        <div class="mb-4 flex flex-wrap items-end justify-between gap-x-6">
          <p id="petunjuk-latihan" class="max-w-baca py-2.5 text-slate-700">${PETUNJUK_TUTUP}</p>
          <button type="button" data-aksi="semua" data-terbuka="0" class="no-print -ml-1 inline-flex min-h-[44px] items-center gap-1.5 rounded px-1 text-sm font-semibold text-slate-600 underline decoration-slate-300 underline-offset-4 transition hover:text-korpri-800 hover:decoration-korpri-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400">
            ${LABEL_SEMUA.buka}
          </button>
        </div>
        <div id="daftar-soal">${renderPaketSoal(s.soal, { lanjut: lanjutSoal && { href: `#${lanjutSoal.bab.id}/${lanjutSoal.sub.id}`, label: lanjutSoal.sub.judul } })}</div>
      </section>`
      : '';

    // Pindah bab disebutkan, supaya tidak diam-diam menyeberang ke materi lain
    const navKartu = (u, arah) => {
      if (!u) return '<span class="hidden sm:block"></span>';
      const kanan = arah === 'next';
      const label = u.bab === b
        ? `Subbab ${kanan ? 'berikutnya' : 'sebelumnya'}`
        : `Bab ${kanan ? 'berikutnya' : 'sebelumnya'}: ${esc(u.bab.judul)}`;
      return `
        <a href="#${esc(u.bab.id)}/${esc(u.sub.id)}" rel="${kanan ? 'next' : 'prev'}"
          class="group flex min-h-[72px] min-w-0 items-center gap-3 rounded border border-slate-200 bg-white p-4 shadow-sm transition hover:border-korpri-300 hover:shadow ${kanan ? 'flex-row-reverse text-right sm:col-start-2' : ''}">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded bg-korpri-50 text-korpri-700 transition group-hover:bg-korpri-700 group-hover:text-white">${kanan ? ICON.panahKanan('h-5 w-5') : ICON.panahKiri('h-5 w-5')}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-sm text-slate-600">${label}</span>
            <span class="mt-0.5 line-clamp-2 font-bold leading-snug ${adaIsi(u.sub) ? 'text-slate-900' : 'text-slate-600'}">${esc(u.sub.judul)}${adaIsi(u.sub) ? '' : ' <span class="font-semibold text-slate-600">· Segera hadir</span>'}</span>
          </span>
        </a>`;
    };

    elIsi.innerHTML = `
      <article>
        <header class="mb-8 border-b border-slate-200 pb-6">
          <h1 class="text-[1.575rem] font-extrabold leading-tight tracking-tight text-korpri-900 focus:outline-none sm:text-4xl" tabindex="-1">${esc(s.judul)}</h1>
          ${s.subjudul ? `<p class="mt-2 text-lg leading-snug text-slate-700">${esc(s.subjudul)}</p>` : ''}
          ${s.lambang ? `<p class="mt-2 text-sm text-slate-600">Lambang: <span class="font-semibold text-slate-800">${esc(s.lambang)}</span></p>` : ''}
          <div class="mt-4 flex flex-wrap gap-2">
            ${poin ? `<button type="button" data-aksi="kisi-poin" aria-haspopup="dialog" class="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-white px-3 py-1 text-left text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50 hover:ring-slate-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400">${ICON.tabel('h-4 w-4 shrink-0 text-korpri-700')}<span>Kisi-kisi poin ${poin.no} · ${esc(poin.tunggal ? b.judul : poin.topik.nama)}</span></button>` : ''}
            ${tombolCepat}
            ${nSoal ? `<button type="button" data-lompat="latihan" class="inline-flex min-h-[44px] items-center gap-1.5 rounded bg-emas-100 px-3 py-1 text-sm font-bold text-emas-800 ring-1 ring-emas-200 hover:bg-emas-200">${ICON.soal('h-4 w-4')} ${nSoal} latihan soal</button>` : ''}
          </div>
        </header>
        ${s.konten?.length ? `<div class="materi">${kontenHTML}</div>` : nSoal ? '' : kosong}
        ${bagianReferensi}
        ${latihan}
        <nav aria-label="Navigasi materi" class="mt-14 grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
          ${navKartu(prev, 'prev')}${navKartu(next, 'next')}
        </nav>
      </article>`;

    elIsi.querySelector('[data-aksi="kisi-poin"]')?.addEventListener('click', bukaKisi);

    // Thumbnail YouTube gagal dimuat (offline/diblokir): sisakan kotak gelap + logo
    elIsi.querySelectorAll('img[data-thumb]').forEach((img) => img.addEventListener('error', () => img.remove(), { once: true }));

    const tombolSemua = elIsi.querySelector('[data-aksi="semua"]');
    const aturSemua = (buka) => {
      tombolSemua.dataset.terbuka = buka ? '1' : '0';
      tombolSemua.innerHTML = buka ? LABEL_SEMUA.tutup : LABEL_SEMUA.buka;
      $('petunjuk-latihan').innerHTML = buka ? PETUNJUK_BUKA : PETUNJUK_TUTUP;
    };
    tombolSemua?.addEventListener('click', () => {
      const buka = tombolSemua.dataset.terbuka !== '1';
      setSemuaSoal($('daftar-soal'), buka);
      aturSemua(buka);
    });
    // "Ulangi yang belum benar" di rekap menutup lagi sebagian soal: kembalikan tombolnya
    $('daftar-soal')?.addEventListener('soal:ulang', () => aturSemua(false));
  }

  // ---------- Router ----------
  let pertama = true;
  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    const [babId, subId] = h.split('/');
    const b = bab.find((x) => x.id === babId);
    const s = b?.subbab?.find((x) => x.id === subId);
    const p = !b && struktur.poin.find((x) => `poin-${x.topik.id}` === babId);

    drawer?.tutup();
    const salah = (babId && babId !== 'ringkasan' && !b && !p) || (b && subId && !s);
    // Lompat ke bagian di ringkasan (#<bab> atau #poin-<topik>): halaman tidak digulir ke atas
    const fokus = b && !subId ? `bab-${b.id}` : p ? babId : null;
    if (b && s) renderSubbab(b, s);
    else renderRingkasan(fokus, { tidakDitemukan: salah });

    if (!pertama && !fokus) {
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
      <div class="drawer-isi flex-1 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))]" data-toc-gulir></div>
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
  const isiEl = dlg.querySelector('.drawer-isi');
  pantauGulirToc(isiEl);
  // Tiap kali drawer terbuka (termasuk yang tertunda menunggu animasi tutup), arahkan ke menu aktif
  new MutationObserver(() => dlg.open && posisikanToc(isiEl)).observe(dlg, { attributes: true, attributeFilter: ['open'] });

  return {
    buka: riwayat.buka,
    tutup: riwayat.tutup,
    isi: (html) => {
      isiEl.innerHTML = html;
      posisikanToc(isiEl);
    },
  };
}
