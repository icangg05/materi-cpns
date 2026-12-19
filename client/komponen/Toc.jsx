// Daftar materi (sidebar & drawer). Dikelompokkan per poin kisi-kisi, dipisah garis tipis horizontal;
// poin yang belum punya materi tetap tampil (Segera hadir) agar urutannya sama dengan kisi-kisi.
// Hierarki ditunjukkan lewat jorokan: subbab sejajar dengan nama poin/bab di atasnya. Bab di dalam poin
// yang berisi beberapa bab (mis. 4 konsensus → Pancasila) tidak bernomor; garis tipis turun dari ubin
// nomor poin menandai bab mana yang termasuk poin itu. Tiap bab dan poin semacam itu bisa dibuka-tutup
// (keadaannya diatur halaman/Subtes.jsx: akordeon, satu menu terbuka per tingkat; menu yang diklik baru
// membuka setelah menu yang terbuka sebelumnya selesai menutup). Hanya subbab yang
// sedang dibaca yang disorot (blok biru). Subbab yang sudah dibaca (lib/dibaca.js) diberi centang
// hijau, dan baris bab menyebut berapa subbabnya yang sudah dibaca. Bab materi khusus (di luar
// kisi-kisi) dikumpulkan paling bawah dengan ubin bintang. Baris dibuat rapat: 32–36px di sidebar desktop (mouse), 40px di drawer
// seluler supaya tetap mudah diketuk.
import { Link } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { siapkanSubbab } from '../data.js';
import { SegeraHadir, CentangDibaca } from './Label.jsx';
import { useDibaca } from '../lib/dibaca.js';
import { url, adaIsi, jumlahSoal, namaPoin } from '../../shared/materi.js';

/** Ubin nomor poin kisi-kisi; abu-abu bila poinnya belum punya materi. */
const ubinPoin = (no, ada) => (
  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-sm font-display text-xs font-bold tabular-nums ${ada ? 'bg-korpri-700 text-emas-300' : 'bg-slate-200 text-slate-700'}`} aria-hidden="true">{no}</span>
);

/** Ubin bintang emas: bab materi khusus (di luar poin kisi-kisi). */
const ubinKhusus = (
  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-sm bg-emas-500 text-korpri-950" aria-hidden="true"><Ikon n="bintang" className="h-3.5 w-3.5" /></span>
);

/** Jumlah subbab di baris bab; bila sebagian sudah dibaca: "2/6 dibaca" (hijau bila semuanya). */
function JumlahBab({ bab, dibaca }) {
  const n = (bab.subbab || []).length;
  if (!dibaca) return <span className="shrink-0 text-xs font-normal text-slate-600">{n} subbab</span>;
  return (
    <span className={`shrink-0 text-xs tabular-nums ${dibaca === n ? 'font-semibold text-green-700' : 'font-normal text-slate-600'}`}>
      {dibaca}/{n}<span className="sr-only"> subbab</span> dibaca
    </span>
  );
}

/**
 * @param {object} p
 * @param {string} p.aktifKey   'ringkasan' | 'referensi' | 'latihan' | "<bab>/<subbab>"
 * @param {{video: number, teks: number}} [p.referensi] jumlah referensi (menu Referensi tampil bila ada)
 * @param {number} [p.nLatihan] jumlah latihan Mini Tryout subtes ini (menunya selalu tampil)
 * @param {Record<string, boolean>} p.buka  kunci bab (id) / poin ("poin:<id>") → terbuka
 * @param {(kunci: string, summary: HTMLElement) => void} p.onUbah
 * @param {boolean} p.langsung  buka-tutup tanpa animasi (perubahan otomatis saat pindah subbab)
 */
export function Toc({ subtes, struktur, aktifKey, buka, onUbah, langsung, referensi, nLatihan = 0 }) {
  const dibaca = useDibaca(subtes.id);
  const ringkasanOn = aktifKey === 'ringkasan';
  const babAktif = aktifKey.includes('/') ? aktifKey.split('/')[0] : '';
  const ringkasan = (k) => (e) => {
    // Keadaan buka-tutup sepenuhnya diatur state (akordeon), bukan perilaku bawaan <details>
    e.preventDefault();
    onUbah(k, e.currentTarget);
  };

  const itemSub = (b, s) => {
    const on = `${b.id}/${s.id}` === aktifKey;
    const isi = adaIsi(s);
    const nSoal = jumlahSoal(s);
    const siapkan = isi ? () => siapkanSubbab(subtes.id, b.id, s.id) : undefined;
    return (
      <li key={s.id}>
        <Link
          to={url.subbab(subtes.id, b.id, s.id)}
          aria-current={on ? 'page' : undefined}
          onPointerEnter={siapkan}
          onFocus={siapkan}
          className={`flex min-h-10 items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[length:calc(0.8125rem*var(--skala-teks))] leading-snug transition lg:min-h-8 lg:text-xs ${on ? 'bg-korpri-700 font-semibold text-white' : isi ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900' : 'text-slate-600 hover:bg-slate-100'}`}
        >
          <span className="min-w-0">{s.judul}</span>
          {!isi ? (
            <SegeraHadir />
          ) : (
            <span className="flex shrink-0 items-center gap-1.5">
              {nSoal > 0 && <span className={`text-xs tabular-nums ${on ? 'text-korpri-100' : 'text-slate-600'}`}>{nSoal} soal</span>}
              {dibaca.ada(b.id, s.id) && <CentangDibaca />}
            </span>
          )}
        </Link>
      </li>
    );
  };

  // Poin tunggal (lihat strukturKisi): baris bab memakai ubin nomor poin dan daftar subbab bergaris
  // cabang dari tengah ubin (ml-6), teksnya kira-kira sejajar nama bab. Bab materi khusus sama, dengan
  // ubin bintang. Bab di dalam poin tanpa ubin: garis cabang mulai ml-3, hemat lebar sidebar.
  // Subbab berhuruf lebih kecil (13px; sidebar desktop 12px) dari judul bab supaya judul panjang
  // tetap muat dan jelas mana judul bab, mana isinya.
  const grupBab = ({ bab: b, poin, khusus }) => {
    const tunggal = poin?.tunggal;
    const berubin = tunggal || khusus;
    const aktif = b.id === babAktif;
    return (
      <details key={b.id} className="toc-bab group" data-toc={b.id} open={Boolean(buka[b.id])}>
        <summary onClick={ringkasan(b.id)} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 font-display font-bold leading-snug transition hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 lg:min-h-9 ${aktif ? 'text-korpri-900' : 'text-slate-900'}`}>
          {tunggal ? ubinPoin(poin.no, true) : khusus ? ubinKhusus : null}
          <span className="min-w-0 flex-1">
            {tunggal && <span className="sr-only">Poin {poin.no} kisi-kisi: </span>}
            {b.judul}
            {aktif && <span className="sr-only"> (sedang dibaca)</span>}
          </span>
          <JumlahBab bab={b} dibaca={dibaca.jumlah(b)} />
          <Ikon n="chevronBawah" className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <ul role="list" className={`mb-1 mt-px space-y-px border-l border-slate-200 ${berubin ? 'ml-6 pl-2' : 'ml-3 pl-1'}`}>{(b.subbab || []).map((s) => itemSub(b, s))}</ul>
      </details>
    );
  };

  // Poin berisi beberapa bab: baris poin bisa dibuka-tutup seperti bab (grup bernama group/poin,
  // supaya chevron bab di dalamnya tidak ikut berputar saat poin dibuka).
  const grupPoin = (kunci, no, nama, daftarBab) => {
    const aktif = daftarBab.some((e) => e.bab.id === babAktif);
    const k = `poin:${kunci}`;
    return (
      <details className="toc-poin group/poin" data-toc={k} open={Boolean(buka[k])}>
        <summary onClick={ringkasan(k)} className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg px-3 py-1.5 font-display font-bold leading-snug transition hover:bg-slate-100 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 lg:min-h-9 ${aktif ? 'text-korpri-900' : 'text-slate-900'}`}>
          {no ? ubinPoin(no, true) : null}
          <span className="min-w-0 flex-1">
            {no ? <span className="sr-only">Poin {no} kisi-kisi: </span> : null}
            {nama}
          </span>
          <span className="shrink-0 text-xs font-normal text-slate-600">{daftarBab.length} bab</span>
          <Ikon n="chevronBawah" className="h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 group-open/poin:rotate-180" />
        </summary>
        {/* Garis tipis dari bawah ubin nomor (tengahnya 24px dari kiri) menandai bab milik poin ini;
            baris bab tetap sejajar nama poin: 24 + 1 (garis) + 7 + 12 (px-3) = 44px */}
        <div className="ml-6 mt-px space-y-px border-l border-slate-200 pb-1 pl-[7px]">{daftarBab.map(grupBab)}</div>
      </details>
    );
  };

  return (
    <nav aria-label={`Daftar materi ${subtes.kode}`} className={`divide-y divide-slate-200 text-sm ${langsung ? 'toc-langsung' : ''}`}>
      <div className="pb-1">
        <Link to={url.subtes(subtes.id)} aria-current={ringkasanOn ? 'page' : undefined} className={`flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 font-semibold transition lg:min-h-9 ${ringkasanOn ? 'bg-korpri-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
          <span className="grid w-6 shrink-0 place-items-center"><Ikon n="rumah" className="h-4 w-4" /></span>
          Ringkasan {subtes.kode}
        </Link>
        {(referensi?.video || referensi?.teks) > 0 && (
          <Link to={url.referensi(subtes.id)} aria-current={aktifKey === 'referensi' ? 'page' : undefined} className={`mt-px flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 font-semibold transition lg:min-h-9 ${aktifKey === 'referensi' ? 'bg-korpri-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
            <span className="grid w-6 shrink-0 place-items-center"><Ikon n="pustaka" className="h-4 w-4" /></span>
            <span className="min-w-0 flex-1">Referensi {subtes.kode}</span>
            <span className={`shrink-0 text-xs font-normal ${aktifKey === 'referensi' ? 'text-korpri-100' : 'text-slate-600'}`}>{referensi.video + referensi.teks}</span>
          </Link>
        )}
        <Link to={url.latihan(subtes.id)} aria-current={aktifKey === 'latihan' ? 'page' : undefined} className={`mt-px flex min-h-10 items-center gap-2 rounded-lg px-3 py-1.5 font-semibold transition lg:min-h-9 ${aktifKey === 'latihan' ? 'bg-korpri-700 text-white' : 'text-slate-700 hover:bg-slate-100'}`}>
          <span className="grid w-6 shrink-0 place-items-center"><Ikon n="pewaktu" className="h-4 w-4" /></span>
          <span className="min-w-0 flex-1">Mini Tryout</span>
          {nLatihan > 0 && <span className={`shrink-0 text-xs font-normal ${aktifKey === 'latihan' ? 'text-korpri-100' : 'text-slate-600'}`}>{nLatihan}</span>}
        </Link>
      </div>
      {struktur.poin.map((p) => (
        <div key={p.topik.id} className="py-1">
          {p.tunggal ? (
            grupBab(p.bab[0])
          ) : p.bab.length ? (
            grupPoin(p.topik.id, p.no, namaPoin(p.topik), p.bab)
          ) : (
            // Poin tanpa materi: baris biasa (ubin nomor abu-abu + nama + Segera hadir)
            <p className="flex min-h-10 items-center gap-2 px-3 py-1.5 font-display font-bold leading-snug text-slate-600 lg:min-h-9">
              {ubinPoin(p.no, false)}
              <span className="min-w-0 flex-1"><span className="sr-only">Poin {p.no} kisi-kisi: </span>{namaPoin(p.topik)}</span>
              <SegeraHadir />
            </p>
          )}
        </div>
      ))}
      {struktur.lain.length > 0 && <div className="py-1">{grupPoin('lain', 0, 'Materi lainnya', struktur.lain)}</div>}
      {struktur.khusus.length > 0 && (
        // Toc tampil dua kali (sidebar & drawer), jadi label grup lewat aria-label, bukan id
        <div className="py-1" role="group" aria-label="Materi khusus">
          <p aria-hidden="true" className="px-3 pb-0.5 pt-2 font-display text-xs font-bold uppercase tracking-wide text-emas-800">Materi khusus</p>
          {struktur.khusus.map(grupBab)}
        </div>
      )}
    </nav>
  );
}
