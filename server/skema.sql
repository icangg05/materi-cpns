-- Skema database (Neon / Postgres). Idempoten: aman dijalankan berulang (npm run db:siapkan).
-- Tiap perintah diakhiri titik koma di akhir baris (dipisah oleh server/skema.js).

-- Akun. Kata sandi tidak disimpan: hanya salt dan kunci = sha256(scrypt(sandi, salt)), lihat server/auth.js.
-- sid_aktif/sid_sampai = satu-satunya sesi yang berlaku (1 akun 1 perangkat).
-- dipantau_* = terakhir kali akun ini dilihat lewat mode pantau (siapa, kapan, halaman apa).
create table if not exists pengguna (
  id text primary key,
  nama text not null,
  salt text not null,
  kunci text not null,
  pemantau boolean not null default false,
  sid_aktif text,
  sid_sampai timestamptz,
  dipantau_t timestamptz,
  dipantau_oleh text,
  dipantau_hal text,
  dibuat timestamptz not null default now()
);

-- Riwayat masuk: satu baris per login, beserta halaman terakhir yang dibuka sesi itu (akses_*).
-- Status (aktif/keluar/digantikan/berakhir) dihitung saat dibaca, lihat server/sesi.js.
create table if not exists sesi_masuk (
  sid text primary key,
  pengguna_id text not null references pengguna (id) on delete cascade,
  masuk timestamptz not null,
  sampai timestamptz not null,
  ingat boolean not null default false,
  perangkat text not null default '',
  seluler boolean not null default false,
  lokasi text not null default '',
  keluar timestamptz,
  akses_t timestamptz,
  akses_hal text,
  akses_sebagai text
);
create index if not exists sesi_masuk_pengguna on sesi_masuk (pengguna_id, masuk desc);

-- Riwayat Mini Tryout: paling banyak 5 pengerjaan terakhir per latihan per akun.
-- id = waktu selesai dalam basis 36 (dipakai di alamat ?hasil=<id>). sidik/jawab/ragu = array JSON.
create table if not exists riwayat_latihan (
  pengguna_id text not null references pengguna (id) on delete cascade,
  subtes text not null,
  no integer not null,
  id text not null,
  selesai timestamptz not null,
  durasi integer not null,
  pakai integer not null,
  habis boolean not null default false,
  skor integer not null,
  maks integer not null,
  sidik jsonb not null default '[]',
  jawab jsonb not null default '[]',
  ragu jsonb not null default '[]',
  primary key (pengguna_id, subtes, no, id)
);
-- urutan = susunan opsi tiap soal saat dikerjakan (huruf asli dalam urutan tampil; opsi diacak tiap
-- pengerjaan sejak 2026-12-10), supaya pembahasan tampil dengan urutan yang sama. '[]' = tidak diacak.
alter table riwayat_latihan add column if not exists urutan jsonb not null default '[]';

-- Tanda "sudah dibaca" per subbab per akun (server/dibaca.js): satu baris = satu subbab yang sudah
-- dibaca; membatalkan tanda menghapus barisnya.
create table if not exists dibaca (
  pengguna_id text not null references pengguna (id) on delete cascade,
  subtes text not null,
  bab text not null,
  subbab text not null,
  waktu timestamptz not null default now(),
  primary key (pengguna_id, subtes, bab, subbab)
);
