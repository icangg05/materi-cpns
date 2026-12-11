#!/usr/bin/env bash
# Mencadangkan database ke /var/backups/ruangskd (14 hari terakhir disimpan).
set -euo pipefail
umask 077
cd "$(dirname "$0")/.."
tujuan=/var/backups/ruangskd
mkdir -p "$tujuan"
berkas="$tujuan/skd-$(date +%Y%m%d-%H%M%S).dump"
trap 'rm -f "$berkas.sementara"' EXIT
docker compose -f compose.prod.yml exec -T db pg_dump -U skd -d skd -Fc > "$berkas.sementara"
mv "$berkas.sementara" "$berkas"
find "$tujuan" -name 'skd-*.dump' -mtime +14 -delete
echo "Cadangan: $berkas"
