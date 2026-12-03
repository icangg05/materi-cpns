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

/**
 * Rentang tanggal gaya pengumuman: "05 s.d. 08 Januari 2027", "27 November 2026 s.d. 04 Januari 2027".
 * `utuh` membungkus tiap potongan yang tidak boleh terpotong baris (dipakai sel tabel yang sempit).
 */
export function rentang(a, b, utuh = (t) => t) {
  if (+a === +b) return utuh(tgl(a));
  if (a.getFullYear() !== b.getFullYear()) return `${utuh(tgl(a))} s.d. ${utuh(tgl(b))}`;
  if (a.getMonth() !== b.getMonth()) return `${utuh(tgl(a, false))} s.d. ${utuh(tgl(b))}`;
  return `${utuh(`${dd(a)} s.d.`)} ${utuh(tgl(b))}`;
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
  berlangsung: '<span class="ml-1 inline-block whitespace-nowrap rounded-sm bg-green-700 px-1.5 py-px align-[1px] text-[11px] font-bold uppercase tracking-wide text-white">Berlangsung</span>',
  skd: '<span class="ml-1 inline-block whitespace-nowrap rounded-sm bg-emas-500 px-1.5 py-px align-[1px] text-[11px] font-bold uppercase tracking-wide text-korpri-950">SKD</span>',
};

const tanpaPotong = (t) => `<span class="whitespace-nowrap">${t}</span>`;

/**
 * Buat modal jadwal layar penuh. Isinya meniru lampiran pengumuman seleksi: judul kapital di
 * tengah, tabel bergaris penuh (No, Kegiatan, Tanggal), lalu keterangan. Tanpa kop atau nomor
 * surat, karena ini bukan dokumen resmi.
 * @returns {() => void} fungsi pembuka modal
 */
export function setupJadwalModal(data) {
  const { kegiatan, skd } = siapkan(data);
  const info = infoSKD(data);
  const berjalan = kegiatan.filter((k) => k.status === 'berlangsung');
  const judul = data.judul || 'Jadwal Seleksi CPNS';
  const sel = 'border border-slate-600 px-1.5 py-2 sm:px-3';

  const baris = kegiatan
    .map((k) => {
      const isSkd = skd && k.no === skd.no;
      const selesai = k.status === 'selesai';
      const badge = (isSkd ? BADGE.skd : '') + (k.status === 'berlangsung' ? BADGE.berlangsung : '');
      return `
      <tr class="align-top ${isSkd ? 'bg-emas-100' : ''} ${selesai ? 'text-slate-500' : 'text-slate-900'}" data-status="${k.status}">
        <td class="${sel} text-center tabular-nums">${k.no}</td>
        <td class="${sel} ${isSkd ? 'font-bold' : ''}">${esc(k.nama)}${selesai ? '<span class="sr-only"> (sudah lewat)</span>' : ''}${badge}</td>
        <td class="${sel} tabular-nums ${isSkd ? 'font-bold' : ''}">${rentang(k.awal, k.akhir, tanpaPotong)}</td>
      </tr>`;
    })
    .join('');

  const ringkas = info ? teksHitungMundur(info) : null;
  const keterangan = [
    data.catatan ? esc(data.catatan) : '',
    skd ? 'Baris berwarna emas adalah pelaksanaan SKD; label <strong class="font-bold text-green-800">Berlangsung</strong> menandai tahap yang berjalan hari ini.' : '',
  ].filter(Boolean);

  const dlg = document.createElement('dialog');
  dlg.id = 'jadwal-dialog';
  dlg.setAttribute('aria-labelledby', 'jadwal-dialog-judul');
  dlg.className = 'm-0 h-[100dvh] max-h-none w-screen max-w-none overflow-hidden bg-slate-100 p-0 text-slate-800';
  dlg.innerHTML = `
    <div class="flex h-full flex-col">
      <header class="shrink-0 border-b border-slate-200 bg-white pt-[env(safe-area-inset-top)]">
        <div class="mx-auto flex max-w-3xl items-center gap-3 px-3 py-2.5 sm:px-6">
          ${ringkas ? `
          <span class="grid h-11 min-w-11 shrink-0 place-items-center rounded bg-korpri-700 px-2 text-emas-300 ${ringkas.angka ? 'text-xl font-extrabold tabular-nums' : ''}" aria-hidden="true">${ringkas.angka || ICON.kalender('h-6 w-6')}</span>
          <div class="min-w-0 flex-1">
            <p class="font-bold leading-tight text-korpri-900">${ringkas.angka ? `<span class="sr-only">${ringkas.angka} </span>` : ''}${esc(ringkas.judul)}</p>
            <p class="text-sm leading-snug text-slate-600">${esc(ringkas.ket)}</p>
          </div>` : `<p class="min-w-0 flex-1 font-bold text-korpri-900">${esc(judul)}</p>`}
          <button type="button" data-tutup class="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center gap-2 rounded border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-korpri-400" aria-label="Tutup jadwal">
            ${ICON.tutup('h-5 w-5')}<span class="hidden sm:inline">Tutup</span>
          </button>
        </div>
      </header>
      <div class="jadwal-isi min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div class="mx-auto max-w-3xl px-3 py-4 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-8">
          ${berjalan.length ? `<p class="mb-3 px-1 text-sm leading-relaxed text-slate-700"><span class="font-semibold text-slate-900">Sedang berlangsung:</span> ${berjalan.map((k) => `${esc(k.nama)} (s.d. ${tgl(k.akhir)})`).join('; ')}.</p>` : ''}
          <article class="border border-slate-300 bg-white px-3 py-6 shadow-[0_1px_3px_rgba(15,23,42,0.08),0_6px_16px_-8px_rgba(15,23,42,0.12)] sm:px-10 sm:py-10">
            <h2 id="jadwal-dialog-judul" class="text-center text-[15px] font-extrabold uppercase leading-snug tracking-[0.06em] text-slate-900 [text-wrap:balance] sm:text-lg">${esc(judul)}</h2>
            <table class="mt-5 w-full border-collapse border border-slate-600 text-left text-[13.5px] leading-snug sm:mt-7 sm:text-[15px]">
              <caption class="sr-only">${esc(judul)}</caption>
              <thead class="bg-slate-100 text-xs uppercase tracking-wide text-slate-900 sm:text-[13px]">
                <tr>
                  <th scope="col" class="${sel} w-9 text-center font-bold sm:w-12">No</th>
                  <th scope="col" class="${sel} text-center font-bold">Kegiatan</th>
                  <th scope="col" class="${sel} text-center font-bold md:w-[19rem]">Tanggal</th>
                </tr>
              </thead>
              <tbody>${baris}</tbody>
            </table>
            ${keterangan.length ? `
            <div class="mt-4 text-[13px] leading-relaxed text-slate-700 sm:mt-5 sm:text-sm">
              <p class="font-bold text-slate-900">Keterangan:</p>
              <ol class="mt-0.5 list-decimal space-y-0.5 pl-5">${keterangan.map((t) => `<li>${t}</li>`).join('')}</ol>
            </div>` : ''}
          </article>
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
