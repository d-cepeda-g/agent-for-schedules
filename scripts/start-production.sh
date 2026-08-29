#!/usr/bin/env bash
set -euo pipefail

APP_PORT="${PORT:-5000}"

echo "Applying Prisma migrations..."
npx prisma migrate deploy

echo "Starting Next.js on port $APP_PORT..."
exec npx next start -H 0.0.0.0 -p "$APP_PORT"
