#!/usr/bin/env bash
# Fail if src/types/database.ts is out of date with the local database schema.
# Run after migrations are applied (npm run db:start / db:reset). Fix with: npm run db:types
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

tmp="$(mktemp --suffix=.ts)"
trap 'rm -f "$tmp"' EXIT
npx supabase gen types typescript --local > "$tmp" 2>/dev/null
npx prettier --config .prettierrc.json --write "$tmp" >/dev/null

if ! diff -q "$tmp" src/types/database.ts >/dev/null; then
  echo "src/types/database.ts is stale. Run: npm run db:types" >&2
  diff -u src/types/database.ts "$tmp" | head -40 >&2 || true
  exit 1
fi
echo "Database types are up to date."
