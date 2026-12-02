// Jadwal seleksi CPNS (materi/jadwal.json): hitung mundur menuju SKD + modal jadwal lengkap.
import { esc, ICON, dialogBerriwayat } from './core.js';

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_MS = 86400000;

/** "2027-02-02" → Date tengah malam waktu lokal (bukan UTC, agar tidak bergeser sehari). */
const tanggal = (iso) => {
  const [y, m, d] = String(iso).split('-').map(Number);
  return new Date(y, m - 1, d);
};
const hariIni = () => {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
};
const dd = (d) => String(d.getDate()).padStart(2, '0');
const tgl = (d, tahun = true) => `${dd(d)} ${BULAN[d.getMonth()]}${tahun ? ` ${d.getFullYear()}` : ''}`;

/** Rentang tanggal gaya pengumuman: "05 s.d. 08 Januari 2027", "27 November 2026 s.d. 04 Januari 2027". */
export function rentang(a, b) {
  if (+a === +b) return tgl(a);
  if (a.getFullYear() !== b.getFullYear()) return `${tgl(a)} s.d. ${tgl(b)}`;
  if (a.getMonth() !== b.getMonth()) return `${tgl(a, false)} s.d. ${tgl(b)}`;
  return `${dd(a)} s.d. ${tgl(b)}`;
}

function siapkan(data) {
  const kini = hariIni();
  const kegiatan = (data.kegiatan || []).map((k) => {
    const awal = tanggal(k.mulai);
    const akhir = tanggal(k.selesai);
    const status = kini > akhir ? 'selesai' : kini >= awal ? 'berlangsung' : 'nanti';
    return { ...k, awal, akhir, status };
  });
  const skd = kegiatan.find((k) => k.no === data.skd) || null;
  return { kini, kegiatan, skd };
}

/** Ringkasan hitung mundur SKD, atau null bila data SKD tidak ada. */
export function infoSKD(data) {
  const { kini, skd } = siapkan(data);
  if (!skd) return null;
  return { ...skd, hari: Math.round((skd.awal - kini) / HARI_MS) };
}

/** Isi kartu hitung mundur (dipakai di hero beranda). */
export function teksHitungMundur(info) {
  if (info.status === 'nanti' && info.hari > 0) {
    return { angka: String(info.hari), judul: 'hari menuju SKD', ket: `Pelaksanaan SKD mulai ${tgl(info.awal)}` };
  }
  if (info.status !== 'selesai') {
    return { angka: null, judul: 'SKD sedang berlangsung', ket: `Pelaksanaan SKD s.d. ${tgl(info.akhir)}` };
  }
  return { angka: null, judul: 'SKD sudah selesai', ket: 'Lihat tahap seleksi berikutnya' };
}

const BADGE = {
  berlangsung: '<span class="ml-1.5 inline-block whitespace-nowrap rounded bg-green-50 px-1.5 py-0.5 align-[1px] text-xs font-bold text-green-800 ring-1 ring-green-200">Berlangsung</span>',
  skd: '<span class="ml-1.5 inline-block whitespace-nowrap rounded bg-emas-500 px-1.5 py-0.5 align-[1px] text-xs font-bold text-korpri-950">SKD</span>',
};

/**
 * Buat modal jadwal layar penuh.
 * @returns {() => void} fungsi pembuka modal
 */
export function setupJadwalModal(data) {
  const { kegiatan, skd } = siapkan(data);
  const info = infoSKD(data);
  const berjalan = kegiatan.filter((k) => k.status === 'berlangsung');

  const baris = kegiatan
    .map((k) => {
      const isSkd = skd && k.no === skd.no;
      const selesai = k.status === 'selesai';
      const warnaNama = selesai ? 'text-slate-500' : 'text-slate-900';
      const waktu = rentang(k.awal, k.akhir);
      const badge = (isSkd ? BADGE.skd : '') + (k.status === 'berlangsung' ? BADGE.berlangsung : '');
      return `
      <tr class="align-baseline ${isSkd ? 'bg-emas-50' : k.status === 'berlangsung' ? 'bg-green-50/40' : ''}" data-status="${k.status}">
        <td class="py-2.5 pl-3 pr-1 text-right text-sm tabular-nums text-slate-500 sm:pl-4">${k.no}</td>
        <td class="py-2.5 pl-2 pr-2">
          <span class="font-semibold ${warnaNama} ${isSkd ? 'text-korpri-900' : ''}">${esc(k.nama)}</span>${badge}
          <span class="mt-0.5 block text-sm tabular-nums leading-snug ${selesai ? 'text-slate-500' : 'text-slate-700'} md:hidden">${waktu}</span>
        </td>
        <td class="hidden whitespace-nowrap py-2.5 pr-4 text-sm tabular-nums ${selesai ? 'text-slate-500' : 'text-slate-700'} md:table-cell">${waktu}</td>
      </tr>`;
    })
    .join('');

  const ringkas = info ? teksHitungMundur(info) : null;
  const dlg = document.createElement('dialog');
  dlg.id = 'jadwal-dialog';
  dlg.setAttribute('aria-labelledby', 'jadwal-dialog-judul');
  dlg.className = 'm-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-slate-50 p-0 text-slate-800';
  dlg.innerHTML = `
    <div class="flex h-full flex-col">
      <header class="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div class="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <div class="min-w-0 flex-1">
            <h2 id="jadwal-dialog-judul" class="text-lg font-extrabold leading-tight text-korpri-900 sm:text-xl">${esc(data.judul || 'Jadwal Seleksi CPNS')}</h2>
            ${data.catatan ? `<p class="mt-0.5 text-sm text-slate-600">${esc(data.catatan)}</p>` : ''}
          </div>
          <button type="button" data-tutup class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup jadwal">
            ${ICON.tutup('h-5 w-5')}<span class="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>
      <div class="jadwal-isi min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div class="mx-auto max-w-3xl px-4 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-6">
          ${ringkas ? `
          <div class="flex items-center gap-4 rounded border border-emas-300 bg-emas-50 px-4 py-3">
            ${ringkas.angka ? `<span class="text-3xl font-extrabold tabular-nums leading-none text-korpri-900">${ringkas.angka}</span>` : ICON.kalender('h-7 w-7 shrink-0 text-emas-800')}
            <div class="min-w-0">
              <p class="font-bold text-korpri-900">${esc(ringkas.judul)}</p>
              <p class="text-sm text-slate-700">${esc(ringkas.ket)}</p>
            </div>
          </div>` : ''}
          ${berjalan.length ? `<p class="mt-3 text-sm text-slate-700"><span class="font-semibold text-slate-900">Sedang berlangsung:</span> ${berjalan.map((k) => `${esc(k.nama)} (s.d. ${tgl(k.akhir)})`).join('; ')}.</p>` : ''}
          <div class="mt-4 overflow-hidden rounded border border-slate-200 bg-white">
            <table class="w-full text-left">
              <caption class="sr-only">${esc(data.judul || 'Jadwal Seleksi CPNS')}</caption>
              <thead class="border-b border-slate-200 bg-slate-50 text-sm text-slate-600">
                <tr>
                  <th scope="col" class="w-10 py-2 pl-3 pr-1 text-right font-semibold sm:pl-4">No</th>
                  <th scope="col" class="py-2 pl-2 pr-2 font-semibold">Kegiatan</th>
                  <th scope="col" class="hidden py-2 pr-4 font-semibold md:table-cell">Jadwal</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">${baris}</tbody>
            </table>
          </div>
        </div>
      </div>
    </div>`;
  document.body.appendChild(dlg);

  dlg.querySelector('[data-tutup]').addEventListener('click', () => dlg.close());
  const riwayat = dialogBerriwayat(dlg);

  return () => {
    riwayat.buka();
    // Gulir ke tahap yang sedang/akan berjalan bila sudah jauh dari atas
    const isi = dlg.querySelector('.jadwal-isi');
    const rows = [...dlg.querySelectorAll('tbody tr')];
    const idx = rows.findIndex((r) => r.dataset.status !== 'selesai');
    isi.scrollTop = 0;
    if (idx > 3) isi.scrollTop = rows[idx].getBoundingClientRect().top - isi.getBoundingClientRect().top - 24;
  };
}
