# v1.11.0 · isolated staging and capacity

**Preparation only.** No deployment, DNS change, production database access or billing change. Use the [Android checklist](phase-3b-android.md) to record results. The guest Worker and signed-in backend checks require different environments.

## Mandatory · guest packaging and access control

[GH-180/182 runbook](https://github.com/pharmermichelle/Personal-Portfolio/blob/068a4ddf0f9562d48ba2f00b047d41d711240ba8/docs/cloudflare-migration/executive-handoff.md) uses Workers Static Assets Free, manual builds, Worker-first authorization and no automatic previews. Use the game candidate for content and only the four named files from the separate hosting branch. Deploying that branch alone could test stale games. From a local Git checkout containing both commits, on Linux with Node 22+ and Python 3, use a clean disposable directory.

```bash
set -euo pipefail
candidate=3912cb1757d92c7255adfeafdd9652a481070dad
hosting=068a4ddf0f9562d48ba2f00b047d41d711240ba8
git fetch origin audit/cloudflare-prep audit/gh-189-xp
git cat-file -e "$hosting^{commit}"
stage=$(mktemp -d)
git clone --local --no-checkout . "$stage"
git -C "$stage" checkout --detach "$candidate"
git archive "$hosting" tools/cloudflare-build.mjs tools/cloudflare-staging.mjs wrangler.jsonc tests/cloudflare-staging.py | tar -x -C "$stage"
cd "$stage"
node tools/cloudflare-build.mjs
find cloudflare-guest -type f | wc -l
du -sh cloudflare-guest
```

The local packaging rehearsal produced 571 files including controls, 147 MiB on disk and all 38 HQ route targets. It did not test hosted behavior. Review the output and exclusions. The build deliberately refuses stale output. Confirm no production endpoints, keys, remote SDK, analytics traffic, service workers, auth forms or private data. Run the following locally before requesting staging approval.

```bash
export WRANGLER_SEND_METRICS=false
python3 tests/cloudflare-staging.py
npx wrangler@4.176.0 deploy --dry-run
```

Require 401 before authentication, 503 without a valid secret, 405 for authenticated POST, 404 for missing assets and 200 for allowed authenticated GET. Check no-store, noindex, self-only connections, no form submission, worker-src none, and no off-site requests in the browser network log. Verify every page in the Android checklist loads. Stop on any mismatch.

**Only after separate staging authorization.** Verify the Free account, no existing production bindings, no routes/custom domains, Workers Builds disconnected, preview URLs off, and the unique staging-only Worker name `michellew-portfolio-staging`. Require `ASSETS` pointing to `./cloudflare-guest`, `run_worker_first: true` and HTML/404 handling set to none. Generate a unique 64-character lowercase hexadecimal password with a password manager. Store a JSON object with only STAGING_PASSWORD in a temporary mode-600 file outside the repository. Never put its value in commands or logs.

```bash
read -r -p 'Private JSON path ' secret_file
npx wrangler@4.176.0 deploy --secrets-file "$secret_file"
```

Use only the returned workers.dev URL. Repeat the access checks before sharing. Authenticate as `staging` in a fresh browser profile. This password grants guest site access only. If protection fails, disable the staging endpoint immediately. After testing, take down the temporary endpoint, revoke the secret, securely remove the temporary file and close the profile. Never promote this artifact.

## Mandatory · schema comparison without production writes

1. Prefer an existing, privately supplied schema-only export and migration-version list. If absent, a DBA with existing read-only rights may use the following from a secure workstation. No new role, grant, extension, migration, linked CLI project or schema change. Use a verified TLS libpq service with credentials outside Git. Avoid busy periods because catalog reads can take short access-share locks. Stop on permission errors.
2. Use the same compatible PostgreSQL client for both snapshots. Include application schemas, grants, owners, RLS, policies, triggers and functions. Keep all output private because function bodies may contain sensitive values. Skip player rows, role passwords, tokens and user metadata.

```bash
set -euo pipefail
umask 077
cd "$(mktemp -d)"
export PGOPTIONS='-c default_transaction_read_only=on -c lock_timeout=2s -c statement_timeout=60s'
for svc in production_readonly baseline_isolated; do
  test "$(psql -XAt "service=$svc" -c 'show transaction_read_only')" = on
  pg_dump --dbname="service=$svc" --schema-only --no-password --lock-wait-timeout=2s \
    --schema=public --schema=private --schema=arcade_record_private --schema=simon_private --schema=retro_classics_private --schema=floor_private > "$svc.sql"
  psql -XAt "service=$svc" -v ON_ERROR_STOP=1 -c "select extname,extversion from pg_extension order by 1" > "$svc.extensions"
  psql -XAt "service=$svc" -v ON_ERROR_STOP=1 -c "select version from supabase_migrations.schema_migrations order by version" > "$svc.versions"
  sed -E '/^\\(un)?restrict /d' "$svc.sql" > "$svc.compare"
done
diff -u baseline_isolated.versions production_readonly.versions
diff -u baseline_isolated.extensions production_readonly.extensions
diff -u baseline_isolated.compare production_readonly.compare
```

3. Baseline means a separate disposable Supabase-compatible instance at the 36 migrations of main `8d67c5b`. If migration tracking is absent, use the DBA's manifest. Review extra application schemas, auth triggers, Realtime message policies, cron and service grants separately. Compare non-player game rule settings via an approved configuration export since schema-only dumps exclude settings. Investigate each difference privately. Never apply a generated diff to production.
4. In a separate isolated session, use synthetic accounts A/B, snapshot baseline saves, badges, inventory, XP and scores, then rehearse 20261224 through 20261228 in order and the [rollback checks](xp-final-acceptance.md#migration-and-rollback-rehearsal). Require unchanged legacy data, enabled routes, owner-only reads, blocked direct settlement and matching ledger/HQ totals. Stop if no isolated free capacity is available.

## Mandatory · signed-in tests

The guest build strips Supabase and blocks remote connections. **Signed-in Android acceptance remains blocked until a separate isolated authenticated origin is approved and verified.** Use a disposable isolated Supabase project or local stack with real Auth, RLS and the candidate Edge functions. Use a separate private HTTPS test origin on a trusted network. Review all client endpoints, embedded keys, auth redirects, Edge environment and CORS allowlists for that origin. Allow only isolated services, block production destinations and external analytics at egress, disable email to real users and never expose service keys to clients. Confirm a synthetic login and ledger write appear only in the isolated project before proceeding. No guest Worker bypass. If this environment is unavailable, retain the blocker and use local Playwright for fixture evidence only.

## Capacity model · incremental traffic, no paid services

A busy signed-in session completes Bugged Out waves 1–5, Coastline 50 hazards and one qualifying Whack round. Seeded play totals about 193 seconds before menus. One start per game, no retries or prior open attempts. Measured with local PGlite using seed fixtures from the audit. Byte counts use pg_column_size of retained rows after settlement. They exclude indexes, WAL, dead tuples and account metadata.

| Game | Reward requests | Row mutations | Retained attempt + XP bytes |
|---|---:|---:|---:|
| Bugged Out! | 6 | 7 | 137 + 960 |
| Coastline Cruiser | 4 | 5 | 145 + 600 |
| Whack-a-Bug | 7 | 8 | 791 + 160 |
| Total | 17 | 20 | 2,793 |

The model counts three starts, five accepted hit updates, three closes and nine awards. Eight objective completions also read an attempt before settlement. The three lifetime games each need one start and up to three claims on a first successful run. Ferret, Garden and Forge use one start and up to two claims each. Plinko uses extra requests for locked drops. Dropped rounds, retries, preflight, auth, header, HQ, presence and save traffic add load. No frame-by-frame database writes. The daily fixture submitted about 8.6 KB of cumulative completion JSON for waves and driving. Real frame variation can approach the 160,000-character gateway bound per claim.

| One such session per daily player, 30 days | Reward calls/month | Row mutations/month | Retained tuples/month | Planning allowance at 3× |
|---|---:|---:|---:|---:|
| 25 | 12,750 | 15,000 | 2.1 MB | 6.3 MB |
| 100 | 51,000 | 60,000 | 8.4 MB | 25.1 MB |
| 500 | 255,000 | 300,000 | 41.9 MB | 125.7 MB |
| 1,000 | 510,000 | 600,000 | 83.8 MB | 251.4 MB |

At 25/100 concurrent players continuously running this mix, average reward rate is 2.2/8.8 requests per second. Simultaneous starts can burst to 25/100 in one second. A synchronized Whack round alone averages 8.75/35 per second. These are estimates, not load-test results. Repeated games after caps may still cost authentication and reads. At 250 ledger records and 90 bytes per record, ten refreshes per session add about 225 KB per player-day, 0.675 GB/month for 100 players. At 1,000 rows that becomes 2.7 GB/month before other traffic. The 250-row cursor reader also requests a final empty page.

Check [Supabase plan and usage](https://supabase.com/pricing) and [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) before testing. Use planning ceilings of 500,000 Edge invocations/month, 500 MB database and 5 GB uncached egress, subject to the actual shared plan and remaining capacity. Even 500 daily players can exhaust storage over multiple months. The protected guest Worker counts every asset and rejected request toward 100,000 requests/day. Budget 400 requests per tester-day for a short pass, 10,000 for 25 testers. Measure actual cold loads first. No signed-in XP traffic goes through this guest Worker. Stop before exceeding remaining free budgets, on sustained errors, or on CPU/latency limits. Use a 70% projected utilization review point, including existing workloads. Never auto-upgrade, purge receipts or weaken checks.
