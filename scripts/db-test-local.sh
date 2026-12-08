#!/usr/bin/env bash
# Run the database migrations + lifecycle/security tests on a throwaway local
# PostgreSQL (no Docker or Supabase CLI needed). The same tests run on the real
# local Supabase stack with `npm run db:test`.
#
#   scripts/db-test-local.sh
#
# Requires PostgreSQL 15+ server binaries (initdb, pg_ctl, psql). Set PG_BIN to
# their directory if they are not on PATH. When run as root, the server runs
# as the "postgres" OS user.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PG_BIN="${PG_BIN:-$(dirname "$(command -v initdb 2>/dev/null || ls -d /usr/lib/postgresql/*/bin/initdb 2>/dev/null | sort -V | tail -1)")}"
PORT="${PGTEST_PORT:-55432}"
WORK="$(mktemp -d)"
DATA="$WORK/data"

as_pg() {
  if [ "$(id -u)" = "0" ]; then runuser -u postgres -- "$@"; else "$@"; fi
}

cleanup() {
  as_pg "$PG_BIN/pg_ctl" -D "$DATA" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$WORK"
}
trap cleanup EXIT

[ "$(id -u)" = "0" ] && chown postgres "$WORK"
as_pg "$PG_BIN/initdb" -D "$DATA" -U postgres --auth=trust >/dev/null
as_pg "$PG_BIN/pg_ctl" -D "$DATA" -o "-p $PORT -k $WORK -c listen_addresses=''" -l "$WORK/pg.log" -w start >/dev/null

PSQL=(as_pg "$PG_BIN/psql" -h "$WORK" -p "$PORT" -U postgres -X -q -v ON_ERROR_STOP=1)
"${PSQL[@]}" -d postgres -c "create database offset_test" >/dev/null

run() { echo "→ $1"; "${PSQL[@]}" -d offset_test -f "$1"; }

cd "$ROOT"
run supabase/tests/local-pg/00_supabase_stub.psql
for f in supabase/migrations/*.sql; do run "$f"; done
run supabase/seed.sql
run supabase/tests/local-pg/10_lifecycle.psql 2>&1 | sed -E 's/^psql:[^ ]* (NOTICE|WARNING):  /  /'
