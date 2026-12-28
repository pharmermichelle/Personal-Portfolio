# Read-only parity gate for #220

Use a separate authorized DBA workstation. Never put database credentials or snapshots on the test PC, in Git or in chat. Prefer existing schema-only snapshots. Compare production to an independently prepared baseline of main d9917244, not the 43-version candidate. Both exports must use the same pg_dump release, schemas and flags. Use existing restricted read-only libpq services production_readonly and baseline_isolated. Do not grant privileges or link a project. Bash commands for a private working directory follow.

~~~bash
set -euo pipefail
umask 077
export PGOPTIONS='-c default_transaction_read_only=on -c lock_timeout=2s -c statement_timeout=60s'
for svc in production_readonly baseline_isolated; do
  mkdir "$svc"
  db="service=$svc"
  test "$(psql -XwAt "$db" -v ON_ERROR_STOP=1 -c 'show transaction_read_only')" = on
  pg_dump -w --dbname="$db" --schema-only --lock-wait-timeout=2s --schema=public --schema=private --schema=arcade_record_private --schema=simon_private --schema=retro_classics_private --schema=floor_private > "$svc/schema.sql"
  psql -XwAt "$db" -v ON_ERROR_STOP=1 -c 'select extname,extversion from pg_extension order by 1' > "$svc/extensions.txt"
  psql -XwAt "$db" -v ON_ERROR_STOP=1 -c 'select version from supabase_migrations.schema_migrations order by version' > "$svc/versions.txt"
done
node parity.mjs production_readonly baseline_isolated
~~~

Require three MATCH lines and exit code zero. The comparator ignores CRLF and dump restriction tokens. Review every difference privately including policies, grants, owners, triggers, functions and versions. A match covers only the exported scope. Compare platform roles, API exposure, JWT settings and Realtime authorization separately. Do not resolve differences by applying migrations. Rehearse the seven additions from 20261224 through 20261230 on a disposable populated baseline only, preserving the original baseline for rollback. Never run the rehearsal on production.
