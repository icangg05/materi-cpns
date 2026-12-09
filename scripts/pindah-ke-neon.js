#!/usr/bin/env node
// Sekali jalan (sudah dijalankan ke produksi 2026-12-09): memindahkan data lama ke database Neon.
//   1. Akun dari server/pengguna.json → tabel pengguna (icang jadi pemantau). File itu sudah dihapus
//      dari repo setelah pindah; tanpa file itu bagian ini dilewati.
//   2. Dari Upstash Redis (bila KV_REST_API_URL & KV_REST_API_TOKEN ada): sesi aktif (supaya cookie
//      yang ada tetap sah dan tidak ada yang ter-logout), riwayat masuk, halaman terakhir tiap sesi,
//      dan catatan "terakhir dipantau".
//
// Aman dijalankan berulang: akun yang sudah ada tidak ditimpa (sandi yang diganti lewat
// `npm run sandi` setelah pindah tetap berlaku), login yang sudah tercatat tidak digandakan, dan sesi
// aktif dari Redis tidak menimpa login atau Keluar yang sudah tercatat di database. Jadi skrip ini
// boleh dijalankan lagi tepat setelah deploy, untuk menangkap login yang terjadi selama deploy.
//
// Butuh DATABASE_URL (database tujuan) dan, untuk bagian Redis, kredensial Upstash produksi. Contoh:
//   vercel env pull .env.produksi --environment=production
//   node --env-file=.env.produksi scripts/pindah-ke-neon.js
//   rm .env.produksi
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../server/config.js';
import { sql, waktu } from '../server/db.js';
import { siapkanSkema } from '../server/skema.js';

const PEMANTAU = new Set(['icang']);
const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const TOKEN_REDIS = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';

async function redis(...perintah) {
  const res = await fetch(URL_REDIS, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN_REDIS}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(perintah),
    signal: AbortSignal.timeout(10000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Redis ${perintah[0]}: ${data.error || `HTTP ${res.status}`}`);
  return data.result;
}

const json = (teks) => {
  try {
    return JSON.parse(teks);
  } catch {
    return null;
  }
};

// ---------- 1. Skema & akun ----------
await siapkanSkema();
console.log('Skema siap.');

const FILE_PENGGUNA = path.join(ROOT, 'server', 'pengguna.json');
const akunJson = fs.existsSync(FILE_PENGGUNA) ? JSON.parse(fs.readFileSync(FILE_PENGGUNA, 'utf8')) : {};
for (const [id, u] of Object.entries(akunJson)) {
  const [baru] = await sql`insert into pengguna (id, nama, salt, kunci, pemantau)
                           values (${id}, ${u.nama || id}, ${u.salt}, ${u.kunci}, ${PEMANTAU.has(id)})
                           on conflict (id) do nothing returning id`;
  console.log(`Akun ${id}: ${baru ? 'ditambahkan' : 'sudah ada, dibiarkan'}.`);
}

// ---------- 2. Redis ----------
if (!URL_REDIS || !TOKEN_REDIS) {
  console.log('\nKV_REST_API_URL / KV_REST_API_TOKEN tidak ada: sesi & riwayat masuk dari Redis dilewati.');
} else {
  const ids = (await sql`select id from pengguna order by id`).map((u) => u.id);
  for (const id of ids) {
    const [sidAktif, sisaMs, daftarRiwayat, datarAkses, teksDipantau] = await Promise.all([
      redis('GET', `cpns:sesi:${id}`),
      redis('PTTL', `cpns:sesi:${id}`),
      redis('LRANGE', `cpns:riwayat:${id}`, 0, -1),
      redis('HGETALL', `cpns:akses:${id}`),
      redis('GET', `cpns:dipantau:${id}`),
    ]);
    const peristiwa = (daftarRiwayat || []).map(json).filter((p) => p && typeof p.sid === 'string' && Number.isFinite(p.t));
    const keluar = new Map(peristiwa.filter((p) => p.jenis === 'keluar').map((p) => [p.sid, p.t]));
    const akses = new Map();
    for (let i = 0; i + 1 < (datarAkses || []).length; i += 2) {
      const a = json(datarAkses[i + 1]);
      if (a && Number.isFinite(a.t)) akses.set(datarAkses[i], a);
    }
    const masuk = peristiwa
      .filter((p) => p.jenis === 'masuk' && Number.isFinite(p.sampai))
      .map((p) => {
        const a = akses.get(p.sid);
        return {
          sid: p.sid,
          masuk: p.t,
          sampai: p.sampai,
          ingat: Boolean(p.ingat),
          perangkat: String(p.perangkat || ''),
          seluler: Boolean(p.seluler),
          lokasi: String(p.lokasi || ''),
          keluar: keluar.get(p.sid) ?? null,
          akses_t: a ? a.t : null,
          akses_hal: a ? String(a.hal || '') : null,
          akses_sebagai: a?.sebagai ? String(a.sebagai) : null,
        };
      });

    // Login dari Redis: yang sudah ada hanya dilengkapi (keluar, akses yang lebih baru)
    if (masuk.length)
      await sql`insert into sesi_masuk (sid, pengguna_id, masuk, sampai, ingat, perangkat, seluler, lokasi, keluar, akses_t, akses_hal, akses_sebagai)
                select e.sid, ${id}, to_timestamp(e.masuk / 1000.0), to_timestamp(e.sampai / 1000.0), e.ingat, e.perangkat, e.seluler, e.lokasi,
                       to_timestamp(e.keluar / 1000.0), to_timestamp(e.akses_t / 1000.0), e.akses_hal, e.akses_sebagai
                from jsonb_to_recordset(${JSON.stringify(masuk)}::jsonb) as e(
                  sid text, masuk double precision, sampai double precision, ingat boolean, perangkat text, seluler boolean,
                  lokasi text, keluar double precision, akses_t double precision, akses_hal text, akses_sebagai text)
                on conflict (sid) do update set
                  keluar = coalesce(sesi_masuk.keluar, excluded.keluar),
                  akses_hal = case when excluded.akses_t > coalesce(sesi_masuk.akses_t, '-infinity') then excluded.akses_hal else sesi_masuk.akses_hal end,
                  akses_sebagai = case when excluded.akses_t > coalesce(sesi_masuk.akses_t, '-infinity') then excluded.akses_sebagai else sesi_masuk.akses_sebagai end,
                  akses_t = greatest(sesi_masuk.akses_t, excluded.akses_t)
                where sesi_masuk.pengguna_id = ${id}`;

    // Sesi aktif dari Redis (selalu login terbaru akun itu di Redis) hanya dipakai bila database belum
    // mencatat login yang lebih baru dan sesi itu belum ditutup lewat Keluar. Jadi menjalankan ulang
    // setelah deploy tidak menimpa login baru dan tidak menghidupkan lagi sesi yang sudah keluar.
    let aktif = 'tidak ada';
    if (sidAktif && sisaMs > 0) {
      const masukAktif = masuk.find((m) => m.sid === sidAktif)?.masuk ?? 0;
      const sampai = waktu(Date.now() + sisaMs);
      const [ok] = await sql`update pengguna set sid_aktif = ${sidAktif}, sid_sampai = ${sampai}
                             where id = ${id} and not exists (
                               select 1 from sesi_masuk where pengguna_id = ${id}
                               and (masuk > ${waktu(masukAktif)} or (sid = ${sidAktif} and keluar is not null)))
                             returning id`;
      aktif = ok ? `dipindah (berlaku ${Math.round(sisaMs / 3600000)} jam lagi)` : 'dilewati: di database sudah ada login yang lebih baru atau sesi itu sudah keluar';
    }

    const dipantau = json(teksDipantau);
    if (dipantau && Number.isFinite(dipantau.t))
      await sql`update pengguna set dipantau_t = ${waktu(dipantau.t)}, dipantau_oleh = ${String(dipantau.oleh || '')}, dipantau_hal = ${String(dipantau.hal || '')}
                where id = ${id} and (dipantau_t is null or dipantau_t < ${waktu(dipantau.t)})`;

    // Batas 50 login per akun, seperti server/sesi.js
    await sql`delete from sesi_masuk where pengguna_id = ${id} and sid not in (
                select sid from sesi_masuk where pengguna_id = ${id} order by masuk desc limit 50)`;

    console.log(`\n${id}: ${masuk.length} login, ${[...akses.keys()].filter((s) => masuk.some((m) => m.sid === s)).length} catatan halaman, sesi aktif ${aktif}${dipantau ? ', catatan dipantau ikut' : ''}.`);
  }
}

// ---------- 3. Ringkasan ----------
const ringkas = await sql`select p.id, p.pemantau, p.sid_aktif is not null and p.sid_sampai > now() as aktif,
                                 (select count(*)::int from sesi_masuk s where s.pengguna_id = p.id) as login,
                                 (select count(*)::int from riwayat_latihan r where r.pengguna_id = p.id) as tryout
                          from pengguna p order by p.dibuat, p.id`;
console.log('\nIsi database sekarang:');
console.table(ringkas);
