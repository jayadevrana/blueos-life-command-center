#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Edit it to add your secrets."
fi

echo "Installing dependencies…"
npm install

echo "Pushing Prisma schema to SQLite…"
npx prisma db push --skip-generate

echo "Generating Prisma client…"
npx prisma generate

echo "Seeding database…"
npx tsx prisma/seed.ts

echo
echo "Done. Run: npm run dev"
echo "Then open http://localhost:3000"
