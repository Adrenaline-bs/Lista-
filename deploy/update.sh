#!/bin/sh
# Update to the latest code. Data (database, images, backups) is not touched.
set -e
cd "$(dirname "$0")/.."
git pull
docker compose up -d --build
docker image prune -f >/dev/null
echo ">> Updated."
