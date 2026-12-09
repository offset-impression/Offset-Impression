#!/usr/bin/env bash
# Build one SQL script that sets up an EMPTY hosted Supabase project from the SQL Editor
# when the Supabase CLI cannot be used: all migrations, recorded in the CLI's migration
# history (so later `supabase db push` skips them), plus the development seed if
# --with-seed is given (staging only, never production).
#
#   scripts/build-bootstrap-sql.sh [--with-seed] > dist/bootstrap.sql
#
# To upgrade a project that was set up this way, include only migrations newer than the
# last one it has (see Database → Migrations, or supabase_migrations.schema_migrations):
#
#   scripts/build-bootstrap-sql.sh --since 20261208000500 > dist/upgrade.sql
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

SEED=0
SINCE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --with-seed) SEED=1 ;;
    --since) SINCE="$2"; shift ;;
    *) echo "unknown option: $1" >&2; exit 2 ;;
  esac
  shift
done
if [ -n "$SINCE" ] && [ "$SEED" = 1 ]; then
  echo "--with-seed is only for an empty project" >&2; exit 2
fi

echo "-- OFFSET IMPRESSION bootstrap — generated $(date -u +%Y-%m-%dT%H:%MZ) by scripts/build-bootstrap-sql.sh"
if [ -n "$SINCE" ]; then
  echo "-- UPGRADE: migrations after ${SINCE}. Run once in the Supabase SQL Editor. All-or-nothing."
else
  echo "-- Run once on an EMPTY project in the Supabase SQL Editor. All-or-nothing."
fi
echo "begin;"
echo "create schema if not exists supabase_migrations;"
echo "create table if not exists supabase_migrations.schema_migrations (version text primary key, statements text[], name text);"
for f in supabase/migrations/*.sql; do
  base="$(basename "$f" .sql)"; version="${base%%_*}"; name="${base#*_}"
  if [ -n "$SINCE" ] && [ "$version" -le "$SINCE" ]; then continue; fi
  echo
  echo "-- >>> migration ${base}"
  cat "$f"
  echo
  echo "insert into supabase_migrations.schema_migrations (version, name) values ('${version}', '${name}');"
done
if [ "$SEED" = 1 ]; then
  echo
  echo "-- >>> development seed (staging only)"
  cat supabase/seed.sql
fi
echo
echo "commit;"
