// Bagian bersama Mini Tryout / latihan berwaktu (halaman/MiniTryout.jsx, DaftarLatihan.jsx,
// LatihanBerwaktu.jsx, dan PembahasanLatihan.jsx): daftar latihan satu subtes, isi soal, pilihan
// jawaban, peta nomor soal, panel sorotan manajemen waktu, bilah alokasi waktu SKD, rekap hasil, dan
// warna skor menurut ambang batas.
// Tampilan opsi dan tombol nomor memakai kelas yang sama dengan latihan soal subbab (Latihan.jsx):
// .opsi dan .nomor-soal di src/css/app.css.
import { Link } from 'react-router';
import { Ikon } from './Ikon.jsx';
import { Blok } from './Blok.jsx';
import { Rangkai } from './Label.jsx';
import { html } from '../lib/teks.js';
import { bacaRiwayatLatihan } from '../lib/penyimpanan.js';
import { url, namaPoin, totalSoal } from '../../shared/materi.js';
import { rentangDurasi, ambangLatihan, statusAmbang, sidikSoal, cocokkanJawaban, susunanOpsi } from '../../shared/latihan.js';

// Bentuk tombol pil tanpa ukuran. Padding mendatar, tinggi, dan ukuran teks sengaja tidak di sini:
// dua kelas Tailwind untuk properti yang sama (mis. px-4 dan px-3) tidak saling menimpa menurut urutan
// penulisan, jadi tiap tombol memakai tepat satu ukuran (`dasar`, `besar`, atau ukurannya sendiri).
const BENTUK = 'inline-flex items-center justify-center gap-2 rounded-full py-2 font-display font-bold transition focus:outline-hidden focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-40';

/** Tombol pil yang dipakai di halaman Mini Tryout: `bentuk`/`dasar`/`besar` + satu warna. */
export const TOMBOL = {
  bentuk: BENTUK,
  dasar: `${BENTUK} min-h-[44px] px-4 text-sm`,
  besar: `${BENTUK} min-h-[48px] px-5 text-sm`,
  utama: 'bg-korpri-700 text-white hover:bg-korpri-800 focus-visible:ring-korpri-300',
  emas: 'bg-emas-500 text-korpri-950 shadow-xs hover:bg-emas-400 focus-visible:ring-emas-200',
  garis: 'border border-slate-300 bg-white text-slate-700 hover:border-korpri-300 hover:text-korpri-800 focus-visible:ring-korpri-200',
  lembut: 'border border-korpri-300 bg-korpri-50 text-korpri-800 hover:bg-korpri-100 focus-visible:ring-korpri-200',
};

// Skor terhadap ambang batas (statusAmbang di shared/latihan.js): hijau bila mencapai ambang, merah bila
// di bawahnya, biru netral bila subtes tidak punya ambang. Warna selalu ditemani ikon (centang/silang)
// dan keterangan tertulis, jadi bukan satu-satunya penanda.
export const WARNA_AMBANG = {
  lulus: { teks: 'text-green-700', pil: 'bg-green-50 text-green-800 ring-green-300', ikon: 'cek' },
  kurang: { teks: 'text-red-700', pil: 'bg-red-50 text-red-800 ring-red-300', ikon: 'silang' },
  '': { teks: 'text-korpri-900', pil: 'bg-korpri-50 text-korpri-800 ring-korpri-200', ikon: 'cek' },
};

/** Keterangan skor terhadap ambang, mis. "mencapai ambang batas 65" ('' bila tanpa ambang). */
export function teksAmbang(status, ambang) {
  return status === 'lulus' ? `mencapai ambang batas ${ambang}` : status === 'kurang' ? `di bawah ambang batas ${ambang}` : '';
}

/** Pil "Skor terakhir 85 dari 150" di daftar latihan, berwarna menurut ambang batas subtesnya. */
function SkorTerakhir({ subtes, hasil }) {
  const ambang = ambangLatihan(subtes, hasil.maks);
  const status = statusAmbang(hasil.skor, ambang);
  const w = WARNA_AMBANG[status];
  return (
    <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-display text-xs font-bold tabular-nums ring-1 ring-inset ${w.pil}`}>
      <Ikon n={w.ikon} className="h-3.5 w-3.5 shrink-0" />
      <span>Skor terakhir {hasil.skor} dari {hasil.maks}{status && <span className="sr-only">, {teksAmbang(status, ambang)}</span>}</span>
    </span>
  );
}

/**
 * Daftar latihan satu subtes (Latihan 1, 2, ...): nomor, jumlah soal, pilihan durasi, dan skor terakhir
 * bila sudah dikerjakan (pengerjaan terbaru di riwayat akun ini). Dipakai halaman Mini Tryout
 * (/tryout) dan daftar per subtes.
 * @param {object} p
 * @param {Array<{no: number, judul: string, nSoal: number}>} p.daftar dari /data/awal (`latihan[idSubtes]`)
 */
export function DaftarLatihanSubtes({ subtes, daftar, label }) {
  const durasi = rentangDurasi(subtes.waktu);
  return (
    <ul role="list" aria-label={label} className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
      {daftar.map((l) => {
        const hasil = bacaRiwayatLatihan(subtes.id, l.no)[0];
        return (
          <li key={l.no}>
            <Link to={url.latihanNo(subtes.id, l.no)} className="group flex items-center gap-3.5 px-4 py-3.5 transition hover:bg-slate-50 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-korpri-400 sm:gap-4 sm:px-5 sm:py-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-korpri-700 font-display text-xl font-extrabold tabular-nums text-emas-300" aria-hidden="true">{l.no}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg font-bold leading-snug text-slate-900">{l.judul}</span>
                <span className="block text-sm text-slate-700"><Rangkai bagian={[`${l.nSoal} soal`, durasi].filter(Boolean)} /></span>
                {hasil && <SkorTerakhir subtes={subtes} hasil={hasil} />}
              </span>
              <Ikon n="panahKanan" className="h-5 w-5 shrink-0 text-korpri-700 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Riwayat pengerjaan satu latihan, sudah dicocokkan dengan soal sekarang. Entri `utuh` membawa `jawab`,
 * `ragu`, dan `urutan` (susunan opsi saat dikerjakan) menurut urutan soal sekarang, jadi hasil dan
 * pembahasannya bisa dibuka. Entri tidak utuh
 * (soalnya sudah diubah sejak dikerjakan) hanya berlaku ringkasannya: waktu, skor, lama pengerjaan.
 */
export function riwayatCocok(subtes, latihan) {
  const sidik = latihan.soal.map(sidikSoal);
  return bacaRiwayatLatihan(subtes.id, latihan.no).map((r) => {
    const cocok = cocokkanJawaban(r, sidik);
    return cocok ? { ...r, ...cocok, utuh: true } : { ...r, utuh: false };
  });
}

/** Sel yang isinya hanya angka (boleh bertitik, berkoma, persen, atau "Rp"): dirata-kanankan. */
const SEL_ANGKA = /^(?:Rp\s?)?[-+−]?\d[\d.,]*\s?%?$/;

/**
 * Tabel di dalam soal: selalu tabel utuh, juga di HP, supaya angka antarbaris bisa dibandingkan
 * sekilas. (Blok tabel materi berubah menjadi kartu per baris di HP; untuk soal itu terlalu panjang.)
 * Kolom angka rata kanan; tabel yang lebih lebar dari layar digulir mendatar di dalam bingkainya.
 * Gayanya sama dengan tabel materi (Blok.jsx): kepala biru muda, kolom pertama ditebalkan tanpa latar.
 */
function TabelSoal({ b }) {
  const cols = b.columns || [];
  const rows = b.rows || [];
  const angka = cols.map((_, i) => i > 0 && rows.length > 0 && rows.every((r) => SEL_ANGKA.test(String(r[i] ?? '').trim())));
  return (
    <div className="my-4 overflow-x-auto rounded-lg border border-slate-300">
      <table className="w-full border-collapse text-left leading-snug">
        {b.caption && <caption className="sr-only">{b.caption}</caption>}
        <thead className="border-b border-korpri-100 bg-korpri-50 text-korpri-900">
          <tr>
            {cols.map((c, i) => (
              <th key={i} scope="col" className={`px-3 py-2 font-display text-sm font-bold ${angka[i] ? 'text-right' : ''}`} dangerouslySetInnerHTML={html(c)} />
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 bg-white">
          {rows.map((r, ri) => (
            <tr key={ri} className="align-top">
              {r.map((sel, i) => (i === 0
                ? <th key={i} scope="row" className="px-3 py-2 font-semibold text-slate-900" dangerouslySetInnerHTML={html(sel)} />
                : <td key={i} className={`px-3 py-2 text-slate-800 ${angka[i] ? 'text-right tabular-nums' : ''}`} dangerouslySetInnerHTML={html(sel)} />))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Label di samping nomor soal: poin kisi-kisi soal itu, mis. aspek TKP "Jejaring Kerja" (aspekSoal). */
/** "3", "3 dan 7", "1, 3, dan 7". */
export const daftarNomor = (xs) => (xs.length < 3 ? xs.join(' dan ') : `${xs.slice(0, -1).join(', ')}, dan ${xs.at(-1)}`);

/**
 * Isi modal konfirmasi selesai, sama untuk Mini Tryout (LatihanBerwaktu.jsx) dan kuis subbab (Latihan.jsx):
 * tiga angka (dijawab, ditandai/ragu-ragu, belum dijawab) dan, bila ada soal kosong, nomornya (sampai 5
 * nomor, selebihnya jumlahnya saja) dengan keterangan nilainya 0.
 * @param {object} p
 * @param {number} p.dijawab
 * @param {[string, number]} p.ditandai label dan jumlahnya, mis. ['Ragu-ragu', 2]
 * @param {number[]} p.kosong nomor soal (mulai 1) yang belum dijawab
 */
export function RingkasanSelesai({ dijawab, ditandai, kosong }) {
  return (
    <>
      <dl className="mt-4 grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200 text-center">
        {[['Dijawab', dijawab], ditandai, ['Belum dijawab', kosong.length]].map(([label, nilai]) => (
          <div key={label} className="flex flex-col-reverse px-2 py-3">
            <dt className="mt-1 text-xs leading-tight text-slate-600">{label}</dt>
            <dd className="font-display text-2xl font-extrabold leading-none tabular-nums text-slate-900">{nilai}</dd>
          </div>
        ))}
      </dl>
      {kosong.length > 0 && (
        <p className="mt-3 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <Ikon n="info" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{kosong.length <= 5 ? `Soal ${daftarNomor(kosong)} belum dijawab` : `${kosong.length} soal belum dijawab`} dan akan bernilai 0.</span>
        </p>
      )}
    </>
  );
}

export function LabelPoin({ teks }) {
  if (!teks) return null;
  return <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 font-display text-xs font-bold text-slate-700 ring-1 ring-inset ring-slate-200">{teks}</span>;
}

/** Pertanyaan: teks biasa atau deretan blok (bacaan, daftar pernyataan, tabel). */
export function IsiSoal({ q, judul }) {
  return (
    <div className="text-slate-800 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      {Array.isArray(q.pertanyaan)
        ? q.pertanyaan.map((b, i) => (b?.type === 'table' ? <TabelSoal key={i} b={b} /> : <Blok key={i} b={b} judul={judul} />))
        : <p className="max-w-baca leading-relaxed" dangerouslySetInnerHTML={html(q.pertanyaan)} />}
    </div>
  );
}

/**
 * Pilihan jawaban satu soal.
 * - Saat ujian: `onPilih(k)` dipanggil ketika opsi diketuk (mengetuk pilihan yang sama membatalkannya).
 *   `urutan` (huruf asli dalam urutan acak, lihat acakOpsi di shared/latihan.js) mengatur susunan
 *   opsi. Huruf yang tampil mengikuti posisi (A, B, C dari atas), tetapi `k` dan `pilih` tetap huruf
 *   aslinya.
 * - Saat pembahasan (`tinjau`): opsi terkunci, dengan `urutan` yang sama seperti saat dikerjakan
 *   (tersimpan di riwayat); kunci ditandai benar dan pilihan yang keliru ditandai salah (soal TKP: skor
 *   tiap opsi ditampilkan, opsi berskor tertinggi ditandai).
 */
export function PilihanJawaban({ q, nomor, pilih, onPilih, tinjau = false, urutan = null }) {
  const skor = q.skor || null;
  const terbaik = skor ? Math.max(...Object.values(skor).map(Number)) : null;
  const asli = Object.keys(q.opsi || {});
  const susunan = susunanOpsi(q, urutan);
  return (
    <div className="space-y-2.5" role="radiogroup" aria-label={`Pilihan jawaban soal ${nomor}`}>
      {susunan.map((k, posisi) => {
        let tanda = '';
        if (tinjau) {
          if (skor) tanda = Number(skor[k]) === terbaik ? 'benar' : '';
          else if (k === q.jawaban) tanda = 'benar';
          else if (k === pilih) tanda = 'salah';
        }
        const isiTanda = tinjau && skor ? (
          <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold tabular-nums text-slate-700 ring-1 ring-slate-300">Skor {skor[k] ?? 0}</span>
        ) : tanda === 'benar' ? (
          <><span className="text-green-700"><Ikon n="cek" className="h-5 w-5" /></span><span className="sr-only">{k === pilih ? 'Pilihanmu, benar' : 'Kunci jawaban'}</span></>
        ) : tanda === 'salah' ? (
          <><span className="text-red-700"><Ikon n="silang" className="h-5 w-5" /></span><span className="sr-only">Pilihanmu, kurang tepat</span></>
        ) : null;
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={k === pilih}
            aria-disabled={tinjau || undefined}
            data-hasil={tanda || undefined}
            onClick={tinjau ? undefined : () => onPilih(k)}
            className="opsi flex min-h-[48px] w-full items-start gap-3 rounded-lg border border-slate-300 bg-white p-3 text-left hover:border-korpri-300 hover:bg-korpri-50/40 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-korpri-400 focus-visible:ring-offset-1"
          >
            <span className="opsi-key grid h-8 w-8 shrink-0 place-items-center rounded-md border border-slate-300 bg-white text-sm font-bold text-slate-700">{asli[posisi]}</span>
            <span className="min-w-0 flex-1 pt-1 font-sans leading-relaxed text-slate-800" dangerouslySetInnerHTML={html(q.opsi[k])} />
            {isiTanda && <span className="opsi-tanda shrink-0 pt-1">{isiTanda}</span>}
          </button>
        );
      })}
    </div>
  );
}

const KETERANGAN = {
  dijawab: 'Dijawab',
  ragu: 'Ragu-ragu',
  kosong: 'Belum dijawab',
  benar: 'Benar',
  salah: 'Salah',
  lewat: 'Tidak dijawab',
};
const LABEL = {
  dijawab: 'sudah dijawab',
  ragu: 'ditandai ragu-ragu',
  kosong: 'belum dijawab',
  benar: 'benar',
  salah: 'salah',
  lewat: 'tidak dijawab',
};

/**
 * Peta nomor soal (gaya CAT): satu tombol per soal, warnanya mengikuti keadaan soal.
 * @param {object} p
 * @param {Array<{i: number, status: string, dijawab?: boolean}>} p.butir nomor yang ditampilkan (i = indeks soal)
 * @param {number} p.aktif       indeks soal yang sedang tampil
 * @param {(i: number) => void} p.onPilih
 * @param {string[]} p.legenda   status yang dijelaskan di keterangan
 */
export function PetaSoal({ butir, aktif, onPilih, legenda, label = 'Nomor soal' }) {
  return (
    <nav aria-label={label}>
      <ol role="list" className="peta-nomor">
        {butir.map((b) => (
          <li key={b.i}>
            <button
              type="button"
              className="nomor-soal"
              data-status={b.status}
              aria-label={`Soal ${b.i + 1}, ${b.status === 'ragu' && b.dijawab ? 'sudah dijawab, ' : ''}${LABEL[b.status] || ''}`}
              aria-current={b.i === aktif ? 'step' : undefined}
              onClick={() => onPilih(b.i)}
            >
              {b.i + 1}
            </button>
          </li>
        ))}
      </ol>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600" aria-hidden="true">
        {legenda.map((st) => (
          <span key={st} className="inline-flex items-center gap-1.5"><span className="nomor-contoh" data-status={st} />{KETERANGAN[st]}</span>
        ))}
      </p>
    </nav>
  );
}

/**
 * Sorotan emas "manajemen waktu": panel yang menegaskan bahwa Mini Tryout melatih manajemen waktu.
 * Dipakai di /tryout dan daftar latihan per subtes (judul + satu kalimat), serta di halaman latihan
 * (dengan bilah alokasi waktu sebagai `children`). Ilustrasi stopwatch tampil saat panel cukup lebar
 * (ambang em, jadi ikut ukuran teks pengguna) dan tidak pernah menimpa teks.
 * @param {string} p.id                id judul (untuk aria-labelledby)
 * @param {import('react').ReactNode} p.judul  frasa kuncinya dibungkus <mark className="stabilo">
 * @param {import('react').ReactNode} p.teks
 */
export function SorotanWaktu({ id, judul, teks, children, kelas = '' }) {
  return (
    <section aria-labelledby={id} data-latar="tryout" className={`kartu-latar @container overflow-hidden rounded-2xl border border-emas-300 bg-emas-50 p-4 shadow-xs sm:p-5 ${kelas}`}>
      <div className="flex items-start gap-3 sm:gap-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emas-500 text-korpri-950" aria-hidden="true">
          <Ikon n="pewaktu" className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={id} className="text-lg font-extrabold leading-snug tracking-tight text-korpri-900">{judul}</h2>
          <p className="mt-1 max-w-baca leading-relaxed text-slate-700">{teks}</p>
        </div>
        <img src="/assets/img/latar-tryout.svg" alt="" width="100" height="120" className="-my-2 h-[5em] w-auto shrink-0 self-center @max-[30em]:hidden" />
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

// Warna segmen alokasi waktu: rona tiap subtes (biru TWK, emas TIU, khaki TKP) pada tingkat yang lolos
// uji keterbedaan antarsegmen bersebelahan (termasuk buta warna), abu-abu netral untuk cek ulang.
// Nama dan menitnya selalu tertulis di daftar di bawah bilah, jadi warna bukan satu-satunya penanda.
const WARNA_SEGMEN = { twk: 'bg-korpri-500', tiu: 'bg-emas-400', tkp: 'bg-khaki-700', cek: 'bg-slate-400' };

/** Bagian alokasi waktu SKD dari kisi-kisi.json: waktu ideal tiap subtes, lalu menit cek ulang. */
function bagianAlokasi(kisi) {
  return [
    ...kisi.subtes.filter((s) => s.waktu?.ideal).map((s) => ({ id: s.id, nama: s.kode, menit: s.waktu.ideal })),
    ...(kisi.waktu?.cek ? [{ id: 'cek', nama: 'Cek ulang', menit: kisi.waktu.cek }] : []),
  ];
}

/**
 * Alokasi waktu sebagai kalimat ("TWK 20 menit, TIU 45 menit, TKP 30 menit, dan sisa 5 menit untuk
 * mengecek soal."), total menitnya, dan jumlah soal SKD menurut kisi-kisi.
 */
export function ringkasAlokasi(kisi) {
  const bagian = bagianAlokasi(kisi);
  const teks = bagian.map((b) => (b.id === 'cek' ? `sisa ${b.menit} menit untuk mengecek soal` : `${b.nama} ${b.menit} menit`));
  return {
    kalimat: teks.length > 1 ? `${teks.slice(0, -1).join(', ')}, dan ${teks.at(-1)}.` : `${teks.join('')}.`,
    menit: bagian.reduce((n, b) => n + b.menit, 0),
    soal: kisi.subtes.reduce((n, s) => n + totalSoal(s), 0),
  };
}

/**
 * Alokasi waktu SKD yang disarankan: bilah tipis bersegmen (lebar sebanding menit) dan daftar
 * "subtes · menit" di bawahnya. `sorot` = id subtes yang sedang dilatih (barisnya ditebalkan).
 */
export function AlokasiWaktu({ kisi, sorot = '' }) {
  const bagian = bagianAlokasi(kisi);
  const total = bagian.reduce((n, b) => n + b.menit, 0);
  if (!total) return null;
  return (
    <figure className="m-0">
      <div
        className="flex h-2 gap-0.5"
        role="img"
        aria-label={`Alokasi waktu ${total} menit: ${bagian.map((b) => `${b.nama} ${b.menit} menit`).join(', ')}.`}
      >
        {bagian.map((b) => (
          <span key={b.id} className={`h-full rounded-full ${WARNA_SEGMEN[b.id] || 'bg-slate-400'}`} style={{ flexGrow: b.menit, flexBasis: 0 }} />
        ))}
      </div>
      <figcaption className="mt-3">
        <ul role="list" className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
          {bagian.map((b) => (
            <li key={b.id} className="flex min-w-0 items-start gap-2">
              <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-sm ${WARNA_SEGMEN[b.id] || 'bg-slate-400'}`} aria-hidden="true" />
              <span className="min-w-0">
                <span className={`block text-sm leading-tight ${b.id === sorot ? 'font-bold text-korpri-900' : 'font-semibold text-slate-800'}`}>{b.nama}</span>
                <span className="block text-sm tabular-nums leading-tight text-slate-600">{b.menit} menit</span>
              </span>
            </li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

// Benar/salah/kosong di bilah rekap: hijau & merah pada tingkat yang tetap terbedakan bagi buta warna
// merah-hijau (terang vs gelap), abu-abu netral untuk yang tidak dijawab; tiap angka punya ikon & label.
const WARNA_HASIL = { benar: 'bg-green-600', salah: 'bg-red-800', kosong: 'bg-slate-400' };

/**
 * Rekap jumlah soal benar, salah, dan tidak dijawab: bilah tipis bersegmen + tiga angka berlabel
 * (HP: satu baris per angka, label di kiri dan angka di kanan; sm ke atas: tiga kolom).
 * @param {{benar: number, salah: number, kosong: number}} p.rekap
 */
export function RekapJawaban({ rekap }) {
  const bagian = [
    { id: 'benar', label: 'Benar', n: rekap.benar, ikon: 'cek', warna: 'text-green-700' },
    { id: 'salah', label: 'Salah', n: rekap.salah, ikon: 'silang', warna: 'text-red-700' },
    { id: 'kosong', label: 'Tidak dijawab', n: rekap.kosong, ikon: null, warna: 'text-slate-500' },
  ];
  const total = rekap.benar + rekap.salah + rekap.kosong;
  return (
    <div>
      <div className="flex h-2 gap-0.5" role="img" aria-label={`Dari ${total} soal: ${bagian.map((b) => `${b.n} ${b.label.toLowerCase()}`).join(', ')}.`}>
        {bagian.filter((b) => b.n > 0).map((b) => (
          <span key={b.id} className={`h-full rounded-full ${WARNA_HASIL[b.id]}`} style={{ flexGrow: b.n, flexBasis: 0 }} />
        ))}
      </div>
      <dl className="mt-3 grid gap-y-2 sm:grid-cols-3 sm:gap-2">
        {bagian.map((b) => (
          <div key={b.id} className="flex min-w-0 items-center justify-between gap-3 sm:block">
            <dt className="flex items-center gap-1.5 text-sm text-slate-700">
              <span className={`grid h-4 w-4 shrink-0 place-items-center ${b.warna}`} aria-hidden="true">
                {b.ikon ? <Ikon n={b.ikon} className="h-4 w-4" /> : <span className="h-0.5 w-2.5 rounded-full bg-current" />}
              </span>
              <span className="min-w-0 leading-tight">{b.label}</span>
            </dt>
            <dd className="font-display text-xl font-extrabold leading-none tabular-nums text-slate-900 sm:mt-0.5 sm:text-2xl">{b.n}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/**
 * Rincian per poin kisi-kisi: nama poin, bilah (benar dari jumlah soal poin itu), dan angkanya.
 * Satu rona (biru) di atas lintasan biru muda, bilah sejajar antarbaris.
 */
export function RincianTopik({ subtes, perTopik }) {
  const nama = (id) => {
    const t = subtes.topik.find((x) => x.id === id);
    return t ? namaPoin(t) : 'Lainnya';
  };
  return (
    <ul role="list" className="space-y-3">
      {perTopik.map((t) => (
        <li key={t.id || 'lain'} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]">
          <span className="text-sm font-semibold leading-snug text-slate-800">{nama(t.id)}</span>
          <span className="text-sm tabular-nums text-slate-700 sm:order-3"><span className="font-bold text-slate-900">{t.benar}</span> dari {t.total} benar</span>
          <span className="col-span-2 h-2 overflow-hidden rounded-full bg-korpri-100 sm:order-2 sm:col-span-1" aria-hidden="true">
            <span className="block h-full rounded-full bg-korpri-600" style={{ width: `${t.total ? (t.benar / t.total) * 100 : 0}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}
