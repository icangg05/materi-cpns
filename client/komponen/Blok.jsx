// Blok konten materi: heading, paragraph, rumus, langkah, quote, list, table, image, media, callout.
// Format blok: lihat README (bagian Menambah materi). Teks blok boleh memakai **tebal**, *miring*, dan
// rumus LaTeX $…$ (digambar KaTeX, lib/matematika.js).
import { Ikon } from './Ikon.jsx';
import { html, penandaRumus, srcGambar } from '../lib/teks.js';

function Gambar({ img, kecil = false }) {
  if (!img?.src) return null;
  // width/height (ukuran asli) menyisakan ruang sebelum gambar termuat, jadi teks di bawahnya tidak melompat
  const ukuran = img.width && img.height ? { width: Number(img.width), height: Number(img.height) } : {};
  return (
    <figure className={kecil ? 'mx-auto w-36 sm:w-full' : 'my-6'}>
      <div className={kecil ? 'rounded-xl border border-slate-200 bg-white p-3 shadow-xs' : ''}>
        <img src={srcGambar(img.src)} alt={img.alt || ''} {...ukuran} loading="lazy" decoding="async" className={`h-auto w-full ${kecil ? '' : 'rounded-lg border border-slate-200'}`} />
      </div>
      {img.caption && <figcaption className="mt-2 text-center text-xs font-medium text-slate-600" dangerouslySetInnerHTML={html(img.caption)} />}
    </figure>
  );
}

/** Isi butir daftar: teks, atau {label, text} → "**Label:** teks". */
function Butir({ x }) {
  if (typeof x === 'string') return <div className="min-w-0 flex-1 leading-relaxed" dangerouslySetInnerHTML={html(x)} />;
  return (
    <div className="min-w-0 flex-1 leading-relaxed">
      {x.label && (
        <>
          <strong className="font-semibold text-slate-900"><span dangerouslySetInnerHTML={html(x.label)} />:</strong>{' '}
        </>
      )}
      <span dangerouslySetInnerHTML={html(x.text)} />
    </div>
  );
}

/**
 * Tabel materi. Tenang dan mudah dipindai: kartu putih, kepala biru muda, garis antarbaris saja (tanpa
 * belang dan tanpa garis tegak), kolom pertama cukup ditebalkan. Layar lebar: tabel. HP: satu kartu,
 * tiap baris dipisah garis; judul baris tebal, lalu pasangan label kecil abu-abu bergaris bawah emas tua yang tipis + isi.
 */
function Tabel({ b }) {
  const cols = b.columns || [];
  const rows = b.rows || [];
  // Kolom pertama yang isinya pendek (mis. "No", "Alinea", "Tahap") ditampilkan sempit & rata tengah;
  // di HP menjadi ubin nomor (didahului nama kolomnya, kecuali "No")
  const sempit = rows.every((r) => String(r[0] ?? '').length <= 3);
  const kolomNo = /^no\.?$/i.test(String(cols[0] ?? '').trim());
  const ubin = 'grid h-7 min-w-7 place-items-center rounded-md bg-korpri-100 px-1.5 font-display text-sm font-bold tabular-nums text-korpri-800';
  return (
    <>
      <div className="my-6 hidden overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:block">
        <table className="w-full border-collapse text-left text-sm leading-relaxed">
          {b.caption && <caption className="sr-only">{b.caption}</caption>}
          <thead className="border-b border-korpri-100 bg-korpri-50">
            <tr>
              {cols.map((c, i) => (
                <th key={i} scope="col" className={`px-4 py-2.5 font-display text-sm font-bold text-korpri-900 ${i === 0 && sempit ? 'w-16 text-center' : ''} ${i === 0 && !sempit ? 'w-44' : ''}`} dangerouslySetInnerHTML={html(c)} />
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((r, ri) => (
              <tr key={ri} className="align-top transition-colors hover:bg-slate-50">
                {r.map((cell, i) => (i === 0
                  ? <th key={i} scope="row" className={`px-4 py-3 font-semibold text-slate-900 ${sempit ? 'text-center font-display tabular-nums text-korpri-800' : ''}`} dangerouslySetInnerHTML={html(cell)} />
                  : <td key={i} className="px-4 py-3 text-slate-700" dangerouslySetInnerHTML={html(cell)} />))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="my-6 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs md:hidden">
        {rows.map((r, ri) => (
          // Kolom "No": ubin nomor di kiri, isinya di sebelahnya (seperti daftar bernomor), supaya
          // nomornya tidak memakan satu baris sendiri
          <div key={ri} className={`px-4 py-3.5 ${sempit && kolomNo ? 'flex gap-3' : ''}`}>
            {sempit && kolomNo ? (
              <p className={`${ubin} shrink-0`}>
                <span className="sr-only">{cols[0]} </span>
                <span dangerouslySetInnerHTML={html(r[0] ?? '')} />
              </p>
            ) : sempit ? (
              <p className="flex items-center gap-2 font-display font-bold text-korpri-900">
                <span dangerouslySetInnerHTML={html(cols[0] || '')} />
                <span className={ubin} dangerouslySetInnerHTML={html(r[0] ?? '')} />
              </p>
            ) : (
              <p className="font-display font-bold leading-snug text-korpri-900" dangerouslySetInnerHTML={html(r[0])} />
            )}
            <dl className={sempit && kolomNo ? 'min-w-0 flex-1 space-y-2.5 pt-1' : 'mt-2 space-y-2.5'}>
              {r.slice(1).map((cell, i) => (
                <div key={i}>
                  <dt className="text-xs font-semibold text-slate-600 underline decoration-emas-600 decoration-1 underline-offset-4" dangerouslySetInnerHTML={html(cols[i + 1] || '')} />
                  <dd className="mt-1.5 leading-relaxed text-slate-800" dangerouslySetInnerHTML={html(cell)} />
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </>
  );
}

/** Satu blok. `judul` = Map blok heading → id (siapkanJudul di lib/teks.js). */
export function Blok({ b, judul }) {
  switch (b?.type) {
    case 'heading': {
      const id = judul?.get(b);
      if ((b.level || 2) <= 2) {
        return (
          <h2 id={id} className="mb-4 mt-12 flex items-center gap-3 text-xl font-extrabold tracking-tight text-korpri-900 first:mt-0 sm:text-2xl" tabIndex={-1}>
            <span className="h-6 w-1.5 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
            <span dangerouslySetInnerHTML={html(b.text)} />
          </h2>
        );
      }
      return <h3 id={id} className="mb-2 mt-7 text-lg font-bold text-korpri-800" dangerouslySetInnerHTML={html(b.text)} />;
    }
    case 'paragraph':
      return <p className="my-3 max-w-baca leading-relaxed text-slate-700" dangerouslySetInnerHTML={html(b.text)} />;
    case 'rumus':
      // Rumus utama (LaTeX tanpa $): sendiri di tengah, lebih besar; terlalu lebar → digulir di dalam kotaknya
      return <div className="rumus my-5 max-w-baca" dangerouslySetInnerHTML={{ __html: penandaRumus(b.text, true) }} />;
    case 'langkah':
      // Langkah hitung pembahasan: nomor bulat bersambung garis, label tahap, lalu hitungannya
      return (
        <ol role="list" className="langkah my-4 max-w-baca">
          {(b.items || []).map((x, i) => (
            <li key={i} className="langkah-butir">
              <span className="langkah-nomor" aria-hidden="true">{i + 1}</span>
              <div className="min-w-0 flex-1">
                {x.label && <p className="langkah-label" dangerouslySetInnerHTML={html(x.label)} />}
                <div className="langkah-isi" dangerouslySetInnerHTML={html(typeof x === 'string' ? x : x.text)} />
              </div>
            </li>
          ))}
        </ol>
      );
    case 'quote':
      return <blockquote className="my-5 rounded-xl border border-emas-300 bg-emas-100 px-5 py-3 text-lg font-semibold italic text-korpri-900" dangerouslySetInnerHTML={{ __html: `“${html(b.text).__html}”` }} />;
    case 'list':
      return b.ordered ? (
        <ol role="list" className="my-4 max-w-baca space-y-3">
          {(b.items || []).map((x, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-md bg-korpri-100 font-display text-sm font-bold text-korpri-800" aria-hidden="true">{i + 1}</span>
              <Butir x={x} />
            </li>
          ))}
        </ol>
      ) : (
        <ul role="list" className="my-4 max-w-baca space-y-2.5">
          {(b.items || []).map((x, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-[0.65em] h-2 w-2 shrink-0 rounded-full bg-emas-500" aria-hidden="true" />
              <Butir x={x} />
            </li>
          ))}
        </ul>
      );
    case 'table':
      return <Tabel b={b} />;
    case 'image':
      return <Gambar img={b} />;
    case 'media':
      return (
        <div className="my-6 grid gap-5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
          <Gambar img={b.image} kecil />
          <div className="min-w-0 [&>*:first-child]:mt-0"><Bloks blocks={b.content} judul={judul} /></div>
        </div>
      );
    case 'callout': {
      const penting = b.variant === 'penting';
      return (
        <aside role="note" className={`my-8 rounded-xl border p-5 sm:p-6 ${penting ? 'border-emas-400 bg-emas-100' : 'border-korpri-200 bg-korpri-50'}`}>
          <p className={`flex items-center gap-2 font-display text-base font-extrabold ${penting ? 'text-emas-800' : 'text-korpri-800'}`}>
            <Ikon n={penting ? 'penting' : 'info'} className="h-5 w-5" /> <span dangerouslySetInnerHTML={html(b.title || (penting ? 'Penting' : 'Info'))} />
          </p>
          <div className="[&>*:last-child]:mb-0"><Bloks blocks={b.content} judul={judul} /></div>
        </aside>
      );
    }
    default:
      console.warn('Tipe blok tidak dikenal:', b?.type);
      return null;
  }
}

export function Bloks({ blocks, judul }) {
  return (blocks || []).map((b, i) => <Blok key={i} b={b} judul={judul} />);
}
