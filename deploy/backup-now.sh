#!/bin/sh
# Manual backup now: database + uploaded images, into ./backups/manual
set -e
cd "$(dirname "$0")/.."
STAMP=$(date +%Y%m%d-%H%M)
mkdir -p backups/manual
docker compose exec -T db pg_dump -U lista -d lista | gzip > "backups/manual/db-$STAMP.sql.gz"
docker run --rm --volumes-from lista-app -v "$(pwd)/backups/manual:/out" alpine \
  tar czf "/out/media-$STAMP.tar.gz" -C /app media
ls -lh backups/manual | tail -3
echo ">> Backup saved in backups/manual"
