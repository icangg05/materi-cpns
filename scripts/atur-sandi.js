#!/usr/bin/env node
// Menambah pengguna atau mengganti kata sandinya di server/pengguna.json.
//
//   npm run sandi -- <nama>            → kata sandi acak dibuat dan ditampilkan sekali
//   npm run sandi -- <nama> --tanya    → ketik kata sandi sendiri (tidak tampil di layar)
//   npm run sandi -- <nama> --hapus    → hapus pengguna
//
// Setelah itu commit & push server/pengguna.json. Mengganti kata sandi mengeluarkan semua perangkat
// yang masih masuk dengan sandi lama. File ini hanya berisi salt + sidik (bukan kata sandi), tetapi
// pakai kata sandi yang panjang/acak karena repo bisa saja terbaca orang lain.
import crypto from 'node:crypto';
import fs from 'node:fs';
import readline from 'node:readline';
import { FILE_PENGGUNA, turunkan, sidik, normalNama } from '../server/auth.js';

const [namaArg, ...opsi] = process.argv.slice(2);
const id = normalNama(namaArg);
if (!/^[a-z0-9-]{2,32}$/.test(id)) {
  console.error('Pakai: npm run sandi -- <nama> [--tanya | --hapus]\nNama: 2–32 huruf kecil, angka, atau tanda hubung.');
  process.exit(1);
}

const pengguna = fs.existsSync(FILE_PENGGUNA) ? JSON.parse(fs.readFileSync(FILE_PENGGUNA, 'utf8')) : {};
const simpan = () => fs.writeFileSync(FILE_PENGGUNA, `${JSON.stringify(pengguna, null, 2)}\n`);

if (opsi.includes('--hapus')) {
  delete pengguna[id];
  simpan();
  console.log(`Pengguna "${id}" dihapus.`);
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
const token = await turunkan(sandi, salt);
const nama = pengguna[id]?.nama || id.charAt(0).toUpperCase() + id.slice(1);
pengguna[id] = { nama, salt, kunci: sidik(token) };
simpan();

console.log(`Kata sandi "${id}" disimpan di server/pengguna.json.`);
if (!opsi.includes('--tanya')) console.log(`Kata sandi: ${sandi}   (catat sekarang, tidak ditampilkan lagi)`);
