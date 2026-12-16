#!/bin/sh
# First run on the server:  sh deploy/server-setup.sh <domain>
set -e
DOMAIN="$1"
if [ -z "$DOMAIN" ]; then echo "Usage: sh deploy/server-setup.sh <domain>"; exit 1; fi
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cat > .env <<ENV
DB_PASSWORD=$(openssl rand -hex 24)
PAYLOAD_SECRET=$(openssl rand -hex 32)
SITE_URL=https://$DOMAIN
SMTP_USER=
SMTP_PASS=
ENV
  chmod 600 .env
  echo ">> .env created with random secrets"
else
  echo ">> .env already exists, kept as is"
fi

sh deploy/push-keys.sh

mkdir -p backups/db backups/media
chown -R 999:999 backups/db   # backup container writes as uid 999

docker network inspect web >/dev/null 2>&1 || { echo "Network 'web' not found (is the proxy running?)"; exit 1; }

docker compose up -d --build
sh /root/proxy/add-site.sh "$DOMAIN" lista-app:3000

echo ""
echo ">> Done. Open https://$DOMAIN/admin and create the first account (it becomes the manager)."
