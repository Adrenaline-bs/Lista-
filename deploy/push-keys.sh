#!/bin/sh
# Adds the push notification keys (VAPID) to .env once. Safe to run again: existing keys are kept.
set -e
cd "$(dirname "$0")/.."
[ -f .env ] || { echo ".env not found"; exit 1; }
if grep -q '^VAPID_PUBLIC_KEY=.' .env; then exit 0; fi
KEYS=$(docker run --rm node:22-alpine node -e '
const { generateKeyPairSync } = require("crypto")
const j = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ format: "jwk" })
const pub = Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]).toString("base64url")
console.log("VAPID_PUBLIC_KEY=" + pub + "\nVAPID_PRIVATE_KEY=" + j.d)')
sed -i '/^VAPID_PUBLIC_KEY=/d; /^VAPID_PRIVATE_KEY=/d' .env
printf '%s\n' "$KEYS" >> .env
echo ">> Push keys added to .env"
