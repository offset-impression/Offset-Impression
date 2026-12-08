-- pgTAP wrapper for the shared lifecycle tests: `supabase test db`.
-- Everything runs in one transaction and is rolled back.
begin;
create extension if not exists pgtap with schema extensions;
set local client_min_messages = warning;
\ir ../shared/lifecycle.psql
reset role;
select plan((select count(*)::int from tests.results));
select ok(passed, name || coalesce(' — ' || detail, '')) from tests.results order by seq;
select * from finish();
rollback;
