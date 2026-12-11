#!/usr/bin/env node
// Menambah pengguna atau mengganti kata sandinya di database (tabel pengguna, server/skema.sql).
//
//   npm run sandi -- <nama>               → kata sandi acak dibuat dan ditampilkan sekali
//   npm run sandi -- <nama> --tanya       → ketik kata sandi sendiri (tidak tampil di layar)
//   npm run sandi -- <nama> --pemantau    → sekaligus jadikan akun pemantau (bisa memakai mode pantau)
//   npm run sandi -- <nama> --bukan-pemantau
//   npm run sandi -- <nama> --hapus       → hapus pengguna beserta riwayatnya
//
// Butuh DATABASE_URL: di lokal dibaca dari .env (branch Neon `dev`). Untuk akun di situs live, jalankan
// dengan URL branch produksi yang ditempel sementara di terminal, mis.
//   DATABASE_URL='postgres://…' node scripts/atur-sandi.js <nama>
// Mengganti kata sandi mengosongkan sesi aktif akun itu, jadi perangkat yang masih masuk dengan sandi
// lama langsung keluar. Database hanya berisi salt + sidik (bukan kata sandi).
import crypto from 'node:crypto';
import readline from 'node:readline';
import { turunkan, sidik, normalNama } from '../server/auth.js';
import { sql } from '../server/db.js';
import { siapkanSkema } from '../server/skema.js';

const [namaArg, ...opsi] = process.argv.slice(2);
const id = normalNama(namaArg);
if (!/^[a-z0-9-]{2,32}$/.test(id)) {
  console.error('Pakai: npm run sandi -- <nama> [--tanya | --pemantau | --bukan-pemantau | --hapus]\nNama: 2–32 huruf kecil, angka, atau tanda hubung.');
  process.exit(1);
}

await siapkanSkema();

if (opsi.includes('--hapus')) {
  const hapus = await sql`delete from pengguna where id = ${id} returning id`;
  console.log(hapus.length ? `Pengguna "${id}" dihapus.` : `Pengguna "${id}" tidak ada.`);
  process.exit(0);
}

/** Kata sandi acak mudah diketik di HP: 3 kelompok × 4 karakter (tanpa huruf/angka yang mirip), ±59 bit. */
function sandiAcak() {
  const huruf = 'abcdefghjkmnpqrstuvwxyz23456789';
  const kelompok = () => Array.from({ length: 4 }, () => huruf[crypto.randomInt(huruf.length)]).join('');
  return `${kelompok()}-${kelompok()}-${kelompok()}`;
}

function tanyaTersembunyi(label) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.startsWith(label) ? s : '');
    rl.question(label, (jawab) => {
      rl.close();
      process.stdout.write('\n');
      resolve(jawab);
    });
  });
}

let sandi;
if (opsi.includes('--tanya')) {
  sandi = await tanyaTersembunyi('Kata sandi baru: ');
  const ulang = await tanyaTersembunyi('Ulangi kata sandi: ');
  if (sandi !== ulang) {
    console.error('Kata sandi tidak sama.');
    process.exit(1);
  }
  if (sandi.length < 10) {
    console.error('Kata sandi minimal 10 karakter.');
    process.exit(1);
  }
} else {
  sandi = sandiAcak();
}

const salt = crypto.randomBytes(16).toString('base64url');
const kunci = sidik(await turunkan(sandi, salt));
const nama = id.charAt(0).toUpperCase() + id.slice(1);
// Peran pemantau hanya berubah bila diminta; akun baru bukan pemantau
const pemantau = opsi.includes('--pemantau') ? true : opsi.includes('--bukan-pemantau') ? false : null;
await sql`insert into pengguna (id, nama, salt, kunci, pemantau)
          values (${id}, ${nama}, ${salt}, ${kunci}, ${pemantau ?? false})
          on conflict (id) do update set salt = excluded.salt, kunci = excluded.kunci,
            pemantau = coalesce(${pemantau}, pengguna.pemantau), sid_aktif = null, sid_sampai = null,
            sid_lain = null, sid_lain_sampai = null`;

console.log(`Kata sandi "${id}" disimpan di database.${pemantau === true ? ' Akun ini pemantau.' : pemantau === false ? ' Akun ini bukan pemantau.' : ''}`);
if (!opsi.includes('--tanya')) console.log(`Kata sandi: ${sandi}   (catat sekarang, tidak ditampilkan lagi)`);
