#!/usr/bin/env bash
# Menggabungkan semua data dari database Neon (situs lama di Vercel) ke database server ini. Neon hanya dibaca, dan
# data yang sudah ada di server tetap ada. Kata sandi akun mengikuti Neon. Aman dijalankan berulang.
# Dijalankan di server:  /var/www/ruangskd/deploy/pindah-dari-neon.sh
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
db=$(docker compose -f compose.prod.yml ps -q db)
sini() { docker exec -i "$db" psql -U skd -d skd -qAt -v ON_ERROR_STOP=1 "$@"; }
# Satu query; tanpa /dev/null, docker exec -i ikut menelan ketikan berikutnya
tanya() { sini -c "$1" < /dev/null; }

read -rsp 'Tempel DATABASE_URL dari Neon/Vercel lalu tekan Enter (tidak tampil di layar): ' alamat
echo
pola='postgres(ql)?://([^:@/]+):([^@/]+)@([^:/?]+)(:([0-9]+))?/([^?"'"'"'[:space:]]+)'
[[ $alamat =~ $pola ]] || { echo 'Alamatnya tidak dikenali. Contoh: postgresql://nama:sandi@ep-xxx.neon.tech/neondb?sslmode=require'; exit 1; }
# Lewat environment, supaya kata sandinya tidak terlihat di daftar proses. Alamat "-pooler" tidak cocok untuk pg_dump
export PGUSER=${BASH_REMATCH[2]} PGPASSWORD=${BASH_REMATCH[3]} PGHOST=${BASH_REMATCH[4]/-pooler./.} PGPORT=${BASH_REMATCH[6]:-5432} PGDATABASE=${BASH_REMATCH[7]} PGSSLMODE=require
neon() { docker exec -i -e PGUSER -e PGPASSWORD -e PGHOST -e PGPORT -e PGDATABASE -e PGSSLMODE "$db" "$@"; }

docker compose -f compose.prod.yml exec -T app node scripts/siapkan-db.js < /dev/null > /dev/null
./deploy/cadangkan-db.sh

akun=$(mktemp) isi=$(mktemp)
trap 'rm -f "$akun" "$isi"' EXIT
kolom='id, nama, salt, kunci, pemantau, dibuat'
echo 'Mengambil data dari Neon...'
neon psql -qAt -v ON_ERROR_STOP=1 -c "copy (select $kolom from public.pengguna) to stdout" < /dev/null > "$akun"
neon pg_dump --data-only --column-inserts --on-conflict-do-nothing --table=public.{sesi_masuk,riwayat_latihan,dibaca} < /dev/null > "$isi"
echo 'Memasukkan ke database server...'
{
  echo "create temp table akun_neon as select $kolom from pengguna with no data;"
  echo "copy akun_neon ($kolom) from stdin;"
  cat "$akun"
  echo '\.'
  echo "insert into pengguna ($kolom) select $kolom from akun_neon on conflict (id) do update
    set nama = excluded.nama, salt = excluded.salt, kunci = excluded.kunci, pemantau = excluded.pemantau, dibuat = excluded.dibuat;"
  cat "$isi" # terakhir: pg_dump mengosongkan search_path
} | sini -1 > /dev/null
docker compose -f compose.prod.yml restart app 2> /dev/null

kurang=0
for t in pengguna sesi_masuk riwayat_latihan dibaca; do
  a=$(neon psql -qAt -c "select count(*) from public.$t" < /dev/null)
  b=$(tanya "select count(*) from public.$t")
  (( b >= a )) || kurang=1
  printf '%-16s Neon %5s baris   server %5s baris\n' "$t" "$a" "$b"
done
if [[ $kurang == 1 ]]; then echo 'Ada yang BELUM pindah: jangan matikan situs lama dulu.'; exit 1; fi
echo 'Selesai. Semua data sudah pindah.'
