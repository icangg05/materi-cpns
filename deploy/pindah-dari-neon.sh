#!/usr/bin/env bash
# Menyalin semua data dari database Neon (situs lama di Vercel) ke database server ini. Neon hanya dibaca.
# Dijalankan di server:  /var/www/ruangskd/deploy/pindah-dari-neon.sh
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
tabel=(pengguna sesi_masuk riwayat_latihan dibaca)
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

ada=$(tanya "select case when to_regclass('pengguna') is null then 0 else 1 end")
[[ $ada == 1 ]] && ada=$(tanya 'select count(*) from pengguna')
if [[ $ada != 0 ]]; then
  echo "Database server ini sudah berisi $ada akun. Semua isinya akan DIGANTI dengan isi Neon (yang lama dicadangkan dulu)."
  read -rp "Ketik 'timpa' untuk melanjutkan: " jawab
  [[ $jawab == timpa ]] || { echo 'Dibatalkan, tidak ada yang berubah.'; exit 1; }
  ./deploy/cadangkan-db.sh
fi

salinan=$(mktemp)
trap 'rm -f "$salinan"' EXIT
echo 'Mengambil data dari Neon...'
neon pg_dump --no-owner --no-privileges --clean --if-exists "${tabel[@]/#/--table=public.}" < /dev/null > "$salinan"
echo 'Memasukkan ke database server...'
sini -1 < "$salinan" > /dev/null
docker compose -f compose.prod.yml restart app 2> /dev/null

beda=0
for t in "${tabel[@]}"; do
  a=$(neon psql -qAt -c "select count(*) from public.$t" < /dev/null)
  b=$(tanya "select count(*) from public.$t")
  [[ $a == "$b" ]] || beda=1
  printf '%-16s Neon %5s baris   server %5s baris\n' "$t" "$a" "$b"
done
if [[ $beda == 1 ]]; then echo 'Jumlahnya BERBEDA: jangan matikan situs lama dulu.'; exit 1; fi
echo 'Selesai. Semua data sudah pindah.'
