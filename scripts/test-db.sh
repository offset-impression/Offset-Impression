#!/usr/bin/env bash
# Applies all migrations to a throwaway local PostgreSQL database and runs the
# security tests. Needs a local PostgreSQL server (see docs/DEVELOPMENT.md).
set -euo pipefail
cd "$(dirname "$0")/.."
PGHOST="${PGHOST:-/var/tmp/oi-pg}" PGPORT="${PGPORT:-54329}" PGUSER="${PGUSER:-postgres}"
export PGHOST PGPORT PGUSER
DB=oi_security_test
psql -q -v ON_ERROR_STOP=1 -c "drop database if exists $DB" -c "create database $DB" >/dev/null
psql -q -v ON_ERROR_STOP=1 -d $DB -f supabase/tests/local-shim.sql
for f in supabase/migrations/*.sql; do
  psql -q -v ON_ERROR_STOP=1 -d $DB -f "$f"
done
psql -q -v ON_ERROR_STOP=1 -d $DB -f supabase/tests/security.test.sql 2>&1 | sed 's/^psql:[^ ]* NOTICE:  //'
