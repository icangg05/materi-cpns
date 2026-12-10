// Riwayat Mini Tryout per akun (tabel riwayat_latihan): paling banyak MAKS_RIWAYAT pengerjaan
// terakhir per latihan, terbaru dulu. Tiap entri menyimpan ringkasannya (waktu, skor) dan jawaban
// lengkapnya beserta sidik tiap soal (sidikSoal di shared/latihan.js), jadi hasil dan pembahasannya
// bisa dibuka lagi di perangkat mana pun selama soalnya masih sama (cocokkanJawaban di aplikasi).
//
// Aplikasi mengirim pengerjaan yang selesai lewat POST /data/riwayat, termasuk riwayat lama yang
// masih tersimpan di perangkat (dipindah otomatis sekali, lihat client/lib/penyimpanan.js). Entri
// yang sudah ada (id sama) diabaikan, jadi mengirim ulang aman.
//
// `urutan` = susunan opsi tiap soal saat dikerjakan (opsi diacak tiap pengerjaan), dipakai halaman
// pembahasan. Kolomnya ditambahkan sendiri di database lama (denganSkema di server/skema.js).
import { sql, transaksi, ms } from './db.js';
import { denganSkema } from './skema.js';
import * as data from './data.js';

export const MAKS_RIWAYAT = 5;
/** Batas satu kiriman: cukup untuk memindahkan seluruh riwayat lama satu perangkat. */
export const MAKS_KIRIM = 500;

const bulat = (n, min, maks) => Number.isInteger(n) && n >= min && n <= maks;

/**
 * Entri dari aplikasi yang sudah diperiksa dan dirapikan, atau null bila tidak sah. Subtes dan
 * latihannya harus ada (latihan yang sudah dihapus dilewati saja).
 */
export function rapikan(e) {
  if (!e || typeof e !== 'object') return null;
  const subtes = String(e.subtes || '').toLowerCase();
  const no = Number(e.no);
  if (!/^[a-z0-9-]{1,20}$/.test(subtes) || !bulat(no, 1, 999)) return null;
  if (!data.nomorLatihan(subtes).includes(no)) return null;
  if (typeof e.id !== 'string' || !/^[a-z0-9]{1,16}$/.test(e.id)) return null;
  const selesai = Number(e.selesai);
  // Waktu selesai masuk akal: setelah 2026 dan tidak di masa depan (toleransi jam HP 1 hari)
  if (!Number.isFinite(selesai) || selesai < Date.UTC(2026, 0, 1) || selesai > Date.now() + 86400000) return null;
  const n = (x) => Math.round(Number(x) || 0);
  const durasi = n(e.durasi);
  const pakai = n(e.pakai);
  const skor = n(e.skor);
  const maks = n(e.maks);
  if (!bulat(durasi, 1, 600) || !bulat(pakai, 0, 36000) || !bulat(maks, 0, 10000) || !bulat(skor, 0, maks)) return null;
  const daftar = (x, f) => (Array.isArray(x) ? x.slice(0, 300).map(f) : []);
  return {
    subtes,
    no,
    id: e.id,
    selesai,
    durasi,
    pakai,
    habis: Boolean(e.habis),
    skor,
    maks,
    sidik: daftar(e.sidik, (s) => String(s).slice(0, 64)),
    jawab: daftar(e.jawab, (j) => (typeof j === 'string' ? j.slice(0, 4) : '')),
    ragu: daftar(e.ragu, Boolean),
    urutan: daftar(e.urutan, (u) => (Array.isArray(u) ? u.slice(0, 10).map((k) => String(k).slice(0, 4)) : [])),
  };
}

/** Semua riwayat akun `id`: [{subtes, no, id, selesai, durasi, pakai, habis, skor, maks, sidik, jawab, ragu, urutan}], terbaru dulu. */
export async function bacaRiwayat(id) {
  const baris = await denganSkema(() => sql`select subtes, no, id, selesai, durasi, pakai, habis, skor, maks, sidik, jawab, ragu, urutan
                          from riwayat_latihan where pengguna_id = ${id} order by selesai desc`);
  return baris.map((b) => ({ ...b, selesai: ms(b.selesai) }));
}

/**
 * Simpan entri (sudah dirapikan) milik akun `id`, lalu buang yang melebihi MAKS_RIWAYAT per latihan.
 * Entri dengan id yang sudah ada diabaikan. Satu transaksi.
 */
export async function simpanRiwayat(id, entri) {
  if (!entri.length) return;
  await denganSkema(() => transaksi((tx) => [
    tx`insert into riwayat_latihan (pengguna_id, subtes, no, id, selesai, durasi, pakai, habis, skor, maks, sidik, jawab, ragu, urutan)
       select ${id}, e.subtes, e.no, e.id, to_timestamp(e.selesai / 1000.0), e.durasi, e.pakai, e.habis, e.skor, e.maks, e.sidik, e.jawab, e.ragu, e.urutan
       from jsonb_to_recordset(${JSON.stringify(entri)}::jsonb) as e(
         subtes text, no integer, id text, selesai double precision, durasi integer, pakai integer, habis boolean,
         skor integer, maks integer, sidik jsonb, jawab jsonb, ragu jsonb, urutan jsonb)
       on conflict (pengguna_id, subtes, no, id) do nothing`,
    tx`delete from riwayat_latihan r using (
         select subtes, no, id, row_number() over (partition by subtes, no order by selesai desc, id desc) as peringkat
         from riwayat_latihan where pengguna_id = ${id}) s
       where r.pengguna_id = ${id} and r.subtes = s.subtes and r.no = s.no and r.id = s.id and s.peringkat > ${MAKS_RIWAYAT}`,
  ]));
}
