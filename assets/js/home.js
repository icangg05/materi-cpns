// Beranda (minimal): pilihan subtes TWK/TIU/TKP + tombol kisi-kisi (modal layar penuh).
import {
  fetchJSON, renderHeader, renderFooter, renderError, setupKisiModal,
  totalSoal, statsMateri, aksen, esc, ICON, simpanKerangka,
} from './core.js';
import { setupJadwalModal, infoSKD, teksHitungMundur } from './jadwal.js';

await window.cpnsAuth.ready;

renderFooter();
// Tanpa tombol Kisi-Kisi di header: beranda sudah punya kartu Kisi-Kisi sendiri
renderHeader({ aktif: 'beranda', kisi: false });

const $ = (id) => document.getElementById(id);

// Jadwal dimuat paralel; bila gagal, hitung mundur cukup tidak ditampilkan
const jadwalP = fetchJSON('materi/jadwal.json').catch((err) => {
  console.warn(err);
  return null;
});

try {
  const kisi = await fetchJSON('materi/kisi-kisi.json');
  const materi = await Promise.all(
    kisi.subtes.map((s) =>
      fetchJSON(s.materi).catch((err) => {
        console.warn(err);
        return { bab: [], gagal: err };
      }),
    ),
  );
  const materiOf = Object.fromEntries(kisi.subtes.map((s, i) => [s.id, materi[i]]));
  const total = kisi.subtes.reduce((n, s) => n + totalSoal(s), 0);

  // Materi yang gagal dimuat tidak diteruskan: modal mencoba memuatnya lagi saat tabnya dibuka
  const bukaKisi = setupKisiModal(kisi, Object.fromEntries(Object.entries(materiOf).filter(([, m]) => !m.gagal)));

  // Materi yang gagal dimuat dibedakan dari materi yang memang belum ada
  const adaGagal = kisi.subtes.some((s) => materiOf[s.id].gagal);
  const peringatan = adaGagal
    ? `<div class="flex flex-wrap items-center justify-between gap-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-red-900 md:col-span-3" role="alert">
        <p class="flex items-center gap-2 font-semibold">${ICON.penting('h-5 w-5 shrink-0')} Sebagian materi gagal dimuat. Periksa koneksi internet.</p>
        <button type="button" data-aksi="coba-lagi" class="inline-flex min-h-[44px] items-center rounded bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300">Coba lagi</button>
      </div>`
    : '';

  // Kartu pilih subtes
  $('kartu-subtes').innerHTML = peringatan + kisi.subtes
    .map((s) => {
      const a = aksen(s.id);
      const m = materiOf[s.id];
      const st = statsMateri(m);
      const siap = st.tersedia > 0;
      const info = [`${totalSoal(s)} soal di ujian`];
      if (siap) info.push(`${st.tersedia} materi`, ...(st.soal ? [`${st.soal} latihan`] : []));
      const status = m.gagal
        ? '<span class="mt-1.5 inline-block rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-800 ring-1 ring-red-200">Gagal dimuat</span>'
        : siap
          ? ''
          : '<span class="mt-1.5 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Segera hadir</span>';
      return `
        <a href="subtes.html?id=${s.id}"
          class="group flex items-center gap-4 rounded border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-korpri-300 hover:shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-korpri-300 sm:p-5 md:flex-col md:items-start">
          <span class="grid h-12 w-12 shrink-0 place-items-center rounded text-base font-extrabold ${a.badge} ${siap ? '' : 'opacity-70'}">${esc(s.kode)}</span>
          <span class="min-w-0 flex-1">
            <span class="block text-lg font-bold leading-snug ${siap ? 'text-slate-900' : 'text-slate-700'}">${esc(s.nama)}</span>
            <span class="mt-0.5 block text-sm text-slate-700">${esc(info.join(' · '))}</span>
            ${status}
          </span>
          <span class="inline-flex shrink-0 items-center gap-1 text-sm font-bold ${siap ? 'text-korpri-700' : 'text-slate-500'} transition-all group-hover:gap-2 md:mt-1">
            <span class="hidden md:inline">${siap ? 'Pelajari' : 'Lihat'}</span>${ICON.panahKanan('h-5 w-5 md:h-4 md:w-4')}
          </span>
        </a>`;
    })
    .join('');
  $('kartu-subtes').querySelector('[data-aksi="coba-lagi"]')?.addEventListener('click', () => location.reload());

  // Tombol kisi-kisi
  $('kisi-cta').innerHTML = `
    <button type="button" data-aksi="kisi-cta" aria-haspopup="dialog"
      class="group flex w-full items-center gap-4 rounded border border-emas-300 bg-emas-50 p-4 text-left shadow-sm transition hover:bg-emas-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-emas-200 sm:p-5">
      <span class="grid h-12 w-12 shrink-0 place-items-center rounded bg-emas-500 text-korpri-950">${ICON.tabel('h-6 w-6')}</span>
      <span class="min-w-0 flex-1">
        <span class="block text-lg font-bold leading-snug text-slate-900">${esc(kisi.judul)}</span>
        <span class="mt-0.5 block text-sm text-slate-700">${total} soal · poin, bentuk soal, dan daftar materinya</span>
      </span>
      <span class="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-emas-800 transition-all group-hover:gap-2">
        <span class="hidden sm:inline">Lihat</span>${ICON.panahKanan('h-5 w-5 sm:h-4 sm:w-4')}
      </span>
    </button>`;
  $('kisi-cta').querySelector('[data-aksi="kisi-cta"]').addEventListener('click', () => bukaKisi(kisi.subtes[0].id));

  // Hitung mundur SKD di hero → membuka modal jadwal CPNS
  const jadwal = await jadwalP;
  const info = jadwal && infoSKD(jadwal);
  if (info) {
    const bukaJadwal = setupJadwalModal(jadwal);
    const t = teksHitungMundur(info);
    $('hitung-mundur').innerHTML = `
      <button type="button" data-aksi="jadwal" aria-haspopup="dialog"
        class="mx-auto flex w-full max-w-sm items-center gap-4 rounded border border-white/25 bg-white/10 px-4 py-3 text-left transition hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-emas-300">
        ${t.angka ? `<span class="text-4xl font-extrabold tabular-nums leading-none text-emas-300">${t.angka}</span>` : ICON.kalender('h-8 w-8 shrink-0 text-emas-300')}
        <span class="min-w-0 flex-1">
          <span class="block font-bold text-white">${esc(t.judul)}</span>
          <span class="block text-sm text-korpri-100">${esc(t.ket)}</span>
        </span>
        <span class="inline-flex shrink-0 items-center gap-1 text-sm font-bold text-emas-300">Jadwal ${ICON.panahKanan('h-4 w-4')}</span>
      </button>`;
    $('hitung-mundur').querySelector('[data-aksi="jadwal"]').addEventListener('click', bukaJadwal);
  } else {
    $('hitung-mundur').innerHTML = '';
  }

  // Simpan kerangka muat dari tampilan ini (bukan keadaan gagal)
  if (!adaGagal) {
    simpanKerangka('beranda', [
      { id: 'site-header', abu: false },
      { id: 'hitung-mundur', gelap: true },
      { id: 'kartu-subtes' },
      { id: 'kisi-cta' },
      { id: 'site-footer', abu: false },
    ], {
      // Ringkasan data per subtes untuk kerangka halaman subtes yang belum pernah dibuka
      subtes: Object.fromEntries(kisi.subtes.map((s) => [s.id, {
        bab: (materiOf[s.id].bab || []).length > 0,
        nama: s.nama,
        desk: s.deskripsi || '',
        total: totalSoal(s),
        topik: s.topik.length,
      }])),
    });
  }

  // Tautan lama ke index.html#kisi-kisi → buang hash-nya, lalu buka modal
  // (Kembali menutup modal dan tetap di beranda; muat ulang tidak membuka modal lagi)
  if (location.hash === '#kisi-kisi') {
    history.replaceState(history.state, '', location.pathname + location.search);
    bukaKisi(kisi.subtes[0].id);
  }
} catch (err) {
  console.error(err);
  $('hitung-mundur').innerHTML = '';
  $('kartu-subtes').innerHTML = '';
  $('kisi-cta').innerHTML = '';
  renderError($('kartu-subtes'), err);
}
