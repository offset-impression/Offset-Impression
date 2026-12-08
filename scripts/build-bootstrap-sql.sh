#!/usr/bin/env bash
# Build one SQL script that sets up an EMPTY hosted Supabase project from the SQL Editor
# when the Supabase CLI cannot be used: all migrations, recorded in the CLI's migration
# history (so later `supabase db push` skips them), plus the development seed if
# --with-seed is given (staging only, never production).
#
#   scripts/build-bootstrap-sql.sh [--with-seed] > dist/bootstrap.sql
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

echo "-- OFFSET IMPRESSION bootstrap — generated $(date -u +%Y-%m-%dT%H:%MZ) by scripts/build-bootstrap-sql.sh"
echo "-- Run once on an EMPTY project in the Supabase SQL Editor. All-or-nothing."
echo "begin;"
echo "create schema if not exists supabase_migrations;"
echo "create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);"
for f in supabase/migrations/*.sql; do
  base="$(basename "$f" .sql)"; version="${base%%_*}"; name="${base#*_}"
  echo
  echo "-- >>> migration ${base}"
  cat "$f"
  echo
  echo "insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${name}');"
done
if [ "${1:-}" = "--with-seed" ]; then
  echo
  echo "-- >>> development seed (staging only)"
  cat supabase/seed.sql
fi
echo
echo "commit;"
