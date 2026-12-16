#!/bin/sh
set -e
mkdir -p /app/data /app/public/uploads
npx prisma db push --skip-generate
set +e
node docker/ensure-seed.cjs
status=$?
set -e
if [ "$status" -eq 10 ]; then
  npx tsx prisma/seed.ts
elif [ "$status" -ne 0 ]; then
  exit "$status"
fi
exec npx next start -H 0.0.0.0 -p 3000
