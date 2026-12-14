# Isolated verifier activation and recovery

Only after the owner designates an empty, unrelated-to-production Supabase test
project, approves this migration and function, and authorizes disposable Auth
users. Never link production. No production activation is supported by this build.

## Provision

Use Bash from the reviewed checkout with psql, Supabase CLI, a protected admin
password file (0600), and the dashboard's **session** pool hostname. Check the
project reference and billing tier in the dashboard. Require TLS verification
using the provider CA. Do not use a shared terminal, query recorder or shell tracing.
Use a fresh test project and separate operator credentials, never restored player data.

```bash
set -euo pipefail
set +x
umask 077
: "${REF:?approved test project}" "${PGHOST:?session pool host}" "${PGSSLROOTCERT:?CA file}"
[[ "$REF" =~ ^[a-z0-9]{20}$ && "$REF" != dxemotgroklcjsbunspg ]]
[[ "$PGHOST" =~ ^[a-z0-9-]+\.pooler\.supabase\.com$ ]]
export PGDATABASE=postgres PGPORT=5432 PGUSER="postgres.$REF" PGSSLMODE=verify-full
unset PGSERVICE PGPASSWORD
db() { psql -X -v ON_ERROR_STOP=1 "$@"; }
[[ "$(db -Atc 'select count(*) from auth.users')" == 0 ]]
db -1 -f supabase/migrations/20261214170000_private_arcade_challenges.sql
db -c 'create role arcade_verify_login login noinherit nosuperuser nocreatedb nocreaterole noreplication nobypassrls connection limit 2 in role arcade_verify_worker'
db -c '\password arcade_verify_login'
db -c "insert into arcade_verify.binding(secret) values(encode(extensions.gen_random_bytes(32),'hex'))"
```

Use a new 48+ character alphanumeric password from the secret manager. The test
project must support role creation, SET ROLE, pgcrypto in extensions and a TLS
transaction pool. Stop on any privilege failure. Do not grant admin access to
the login. Keep arcade_verify out of exposed API schemas. Do not run db push.
The only application prerequisite is auth.users. Confirm all four tables have
both RLS flags and both worker and login lack BYPASSRLS. Ensure no membership
beyond the worker and no direct application grants or access to unrelated RPCs.

## Function

Keep the gateway JWT check on (CLI default). Require real user access tokens
from this project. The handler calls Auth getUser independently. If the gateway
rejects the configured signing algorithm, stop for review. No service key is needed.
Confirm the **transaction** pool address matches PGHOST and uses port 6543.
Keep at most two database connections for the role and one per Edge isolate.
Provider pooling across isolates must also be measured.

```bash
stage_secrets() (
  file=$(mktemp)
  trap 'rm -f "$file"' EXIT
  read -rsp 'Worker password: ' password; echo
  [[ "$password" =~ ^[a-zA-Z0-9]{48,}$ ]]
  key=$(db -Atc 'select secret from arcade_verify.binding')
  [[ "$key" =~ ^[0-9a-f]{64}$ ]]
  printf '%s\n' "VERIFY_PROJECT_REF=$REF" "VERIFY_BINDING_KEY=$key" \
    "VERIFY_POOL_URL=postgresql://arcade_verify_login.$REF:$password@$PGHOST:6543/postgres" \
    'VERIFY_REVIEW_ORIGIN=http://localhost:8181' 'VERIFY_ENABLED=false' >"$file"
  supabase secrets set --project-ref "$REF" --env-file "$file"
)
stage_secrets
supabase functions deploy arcade-verify --project-ref "$REF"
db -c 'update arcade_verify.binding set enabled=true'
supabase secrets set --project-ref "$REF" VERIFY_ENABLED=true
```

Use localhost:8181 in a clean browser with a test-only Auth client and synthetic
sessions. The default site header targets production. Never use it for this test.
The repository browser fixture intercepts traffic and cannot prove hosted acceptance.
Before any broader rollout test two distinct users, invalid/expired JWTs, competing
requests, lost replies and account changes. Verify one result per challenge and
no private rows through the public API. Record p50/p95, pool waits, invocation counts
and storage. Capture no tokens, account identifiers, card decks or raw request bodies.

## Disable, rotate, recover

Run the first command even if the function control plane is unavailable.
Disabling the binding prevents new authorized reads and writes. Allow in-flight
transactions to drain. Keep ordinary game URLs free of the local review flag.

```bash
db -c 'update arcade_verify.binding set enabled=false'
supabase secrets set --project-ref "$REF" VERIFY_ENABLED=false
db -c 'alter role arcade_verify_login nologin'
```

For rotation, while disabled run `db -c '\password arcade_verify_login'` and
`db -c "update arcade_verify.binding set secret=encode(extensions.gen_random_bytes(32),'hex')"`.
Run stage_secrets again. Restore LOGIN only after confirming role membership and
pool configuration. Redeploy the reviewed version with the gate off, then repeat
the two enable commands and acceptance. Never roll back to an unsigned verifier.
If recovery fails, leave disabled. Schema reversal is a separate reviewed operation.
Retain receipts and all existing player records. No XP, save or leaderboard rollback.

Challenges expire after one hour. Active rows are replaced per account/game.
Daily, as the authorized maintenance operator, remove only expired temporary rows
in bounded batches. Do not purge receipts. Review receipt growth weekly.

```sql
delete from arcade_verify.active where challenge in
 (select challenge from arcade_verify.active where started < now()-interval '2 hours' limit 500)
 and started < now()-interval '2 hours';
delete from arcade_verify.budget where owner in
 (select owner from arcade_verify.budget where since < now()-interval '1 day' limit 500)
 and since < now()-interval '1 day';
```

## Isolated acceptance command

After explicit authorization use two fresh confirmed synthetic accounts and
a known expired token from this test project. Use the local Playwright installation
and installed Chromium. Never use production tokens. Run in a new private shell
without tracing. Supply REF as above and confirm the approved reference independently.

```bash
(
 set +x
 read -rp 'Approved test reference: ' VERIFY_APPROVED_REF
 for field in PUBLISHABLE_KEY TEST_TOKEN_A TEST_TOKEN_B EXPIRED_TOKEN; do
   read -rsp "$field: " "$field"; echo
 done
 export REF VERIFY_APPROVED_REF PUBLISHABLE_KEY TEST_TOKEN_A TEST_TOKEN_B EXPIRED_TOKEN
 node tests/verification/isolated.cjs
)
```

This test-only proxy sends real Auth and function requests from Node, intercepts
all browser routes, and substitutes opaque browser aliases. It never loads the
live header. Use fresh accounts with no active rounds. The timings include proxy
overhead and extra checks. Independently confirm two results with the test DB
operator and test real device login and browser CORS before activation.
