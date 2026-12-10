// Tanda "sudah dibaca" per subbab per akun (tabel dibaca). Dipindah dari localStorage perangkat ke
// database atas permintaan pengguna 2026-12-10, jadi tandanya ikut ke perangkat lain dan terlihat lewat
// mode pantau. Satu baris = satu subbab yang sudah dibaca; membatalkan tanda menghapus barisnya.
//
// Aplikasi mengirim perubahan lewat POST /data/dibaca dari antrean di perangkat (client/lib/dibaca.js),
// jadi tanda yang dibuat saat offline terkirim begitu online. Mengirim ulang aman.
//
// Tabelnya dibuat sendiri bila belum ada (deploy pertama sesudah fitur ini), jadi database produksi
// tidak perlu disiapkan dulu dengan npm run db:siapkan.
import { sql, transaksi, ms } from './db.js';
import { siapkanSkema } from './skema.js';
import * as data from './data.js';

/** Batas satu kiriman: cukup untuk semua subbab semua subtes. */
export const MAKS_KIRIM = 2000;

let siapkan = null;
/** Jalankan `f`; bila tabelnya belum ada (kode Postgres 42P01), siapkan skema sekali lalu coba lagi. */
async function denganTabel(f) {
  try {
    return await f();
  } catch (err) {
    if (err?.code !== '42P01') throw err;
    siapkan ??= siapkanSkema().catch((e) => {
      siapkan = null;
      throw e;
    });
    await siapkan;
    return f();
  }
}

/** "<bab>/<subbab>" semua subbab satu subtes, atau null bila subtesnya tidak ada atau materinya rusak. */
function subbabSubtes(subtes) {
  try {
    const m = data.materiSubtes(subtes);
    return m ? new Set(m.bab.flatMap((b) => (b.subbab || []).map((s) => `${b.id}/${s.id}`))) : null;
  } catch {
    return null;
  }
}

/**
 * Perubahan dari aplikasi yang sah: [{subtes, bab, sub, dibaca}], satu per subbab (yang terakhir
 * menang). Subbab yang tidak ada (mis. sudah dihapus dari materi) dilewati.
 */
export function rapikanUbah(masuk) {
  const ada = new Map();
  const hasil = new Map();
  for (const e of masuk) {
    if (!e || typeof e !== 'object' || typeof e.dibaca !== 'boolean' || typeof e.bab !== 'string' || typeof e.sub !== 'string') continue;
    const subtes = String(e.subtes || '').toLowerCase();
    if (!/^[a-z0-9-]{1,20}$/.test(subtes)) continue;
    if (!ada.has(subtes)) ada.set(subtes, subbabSubtes(subtes));
    if (!ada.get(subtes)?.has(`${e.bab}/${e.sub}`)) continue;
    hasil.set(`${subtes}/${e.bab}/${e.sub}`, { subtes, bab: e.bab, sub: e.sub, dibaca: e.dibaca });
  }
  return [...hasil.values()];
}

/** Tanda akun `id`: { [subtes]: { "<bab>/<subbab>": waktu ditandai (ms) } }. */
export async function bacaDibaca(id) {
  const baris = await denganTabel(() => sql`select subtes, bab, subbab, waktu from dibaca where pengguna_id = ${id}`);
  const hasil = {};
  for (const b of baris) (hasil[b.subtes] ??= {})[`${b.bab}/${b.subbab}`] = ms(b.waktu);
  return hasil;
}

/**
 * Terapkan perubahan (sudah dirapikan) milik akun `id`: subbab `dibaca: true` ditandai (yang sudah
 * bertanda dibiarkan, waktunya tetap), `false` dihapus tandanya. Satu transaksi.
 */
export async function simpanDibaca(id, ubah) {
  if (!ubah.length) return;
  const isi = JSON.stringify(ubah);
  await denganTabel(() =>
    transaksi((tx) => [
      tx`insert into dibaca (pengguna_id, subtes, bab, subbab)
         select ${id}, e.subtes, e.bab, e.sub
         from jsonb_to_recordset(${isi}::jsonb) as e(subtes text, bab text, sub text, dibaca boolean)
         where e.dibaca
         on conflict (pengguna_id, subtes, bab, subbab) do nothing`,
      tx`delete from dibaca d
         using jsonb_to_recordset(${isi}::jsonb) as e(subtes text, bab text, sub text, dibaca boolean)
         where d.pengguna_id = ${id} and not e.dibaca and d.subtes = e.subtes and d.bab = e.bab and d.subbab = e.sub`,
    ]),
  );
}
