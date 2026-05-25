#!/bin/sh
set -e
cd /app

# Migrations need write access to Prisma engine cache; run as root, then drop privileges.
npx prisma migrate deploy
node dist/prisma/seed.js

exec su-exec app node dist/src/index.js
