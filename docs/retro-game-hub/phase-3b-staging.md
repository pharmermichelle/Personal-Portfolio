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

## Phase 3C · owner setup and stop conditions

**No deployment authorized.** The connected Supabase organization reported Pro with one active game project and three inactive projects. Inventory does not establish free entitlement or available quota. Never use, resume or clone these projects for this run. No spare hosted environment is assumed. Recommend the existing Worker in local mode and a disposable local Supabase stack. This costs zero hosted project slots. The original guest package stays unchanged. A separate authenticated staging overlay is a prerequisite, not an available deployment artifact.

### PC steps · production comparison

1. Prefer a DBA-supplied export. If preparing it yourself use Linux or WSL with Git and a compatible PostgreSQL client. Check out the reviewed PR head. Verify the intended production baseline against the release record and run `git ls-tree -r --name-only 8d67c5b supabase/migrations | wc -l` (36). Stop if the deployed baseline differs. Record server major versions and migrations. Use matching local PostgreSQL and Supabase extensions.
2. From the checkout run `private_dir=$(mktemp -d)` then `git archive 8d67c5b supabase/migrations | tar -x -C "$private_dir"` and `cd "$private_dir"`. In that directory initialize the local stack with `supabase init` and run `supabase start` using Docker with external access blocked after dependency downloads. Use a disposable host with no other stacks, no linked project, no production environment files and no exposed LAN ports. Check `supabase migration list --local`. Require the 36 expected versions. Never run a remote push or reset.
3. On the comparison workstation only, use an existing DBA-managed read-only connection. Set up ~/.pg_service.conf with sections [production_readonly] and [baseline_isolated]. Set host, port, dbname, user and connect_timeout=5 per service. For production require sslmode=verify-full and sslrootcert pointing to the trusted CA. Use the direct or session endpoint. Use the loopback database port from local status for the baseline. Use a private ~/.pgpass (mode 600) for credentials. No passwords in shell history. Never copy this configuration into staging.
4. Run the [comparison block](#mandatory--schema-comparison-without-production-writes) in a disposable Bash subshell. A nonzero diff stops the block. Inspect all three comparisons privately. Missing privileges, missing schemas, unsupported versions or unaccounted differences block release. Compare the application schema list against the DBA inventory and include any additional application schemas on both sides. Capture only version counts, reviewed differences and disposition. Remove private exports per owner policy. Close the comparison shell before isolated work.

### PC steps · authenticated rehearsal prerequisites

1. On a separate **local-only** workstation or VM with no production credentials, prepare another disposable checkout at the reviewed SHA. Use the same 36-version baseline above. Add synthetic data only. Copy the five candidate migrations into that stack's supabase/migrations, check filenames and run `supabase migration up --local`. Require 41 local versions. Use local Studio on loopback to create confirmed password users A and B with unique addresses under example.invalid. Turn off public signup, OAuth, external mail, analytics and external redirects. Use local mail capture only. Use separate test accounts for reset and long-history checks.
2. **Engineering gate before login.** Prepare a private throwaway copy of the four hosting files above. Retain Worker-first HTTPS Basic protection on every asset, 503 on missing secret, GET/HEAD only, no forwarded credentials, no-store, noindex and no public fallback. Serve locally with Wrangler local mode on loopback behind trusted HTTPS. Use separate test hostnames such as https://arcade.test and https://api.arcade.test on a private resolver. Require a trusted certificate on the test device. Keep ports, Studio and database inaccessible outside the test host. Restrict the two HTTPS listeners to a private device network. Never relax browser TLS checks.
3. The existing guest builder strips the SDK and all endpoints. In the **isolated copy only**, substitute the exact isolated API origin and local public key before stripping, bundle the pinned 2.57.4 browser SDK locally and preserve the external URL filter. Check retro-game-hub.html, retro-arcade-header.js, retro-player-profile.js, retro-rewards.js and all emitted assets including inline configuration. Reject unknown outbound URLs, production project references or keys, remote scripts, ads, manifests, worker files and registration calls. Keep worker-src, frame-src, form-action and manifest-src none. Limit connect-src to self, the isolated HTTPS API and its exact WSS origin if needed. Keep a fresh Android profile with no old workers or caches. Block external destinations at network level too.
4. Copy the candidate supabase/functions/retro-rewards directory into the local stack. In this private copy replace both the production configuredOrigins and fallback in index.ts with the exact isolated frontend origin. Reject other browser origins at the API ingress including preflight. Serve with `supabase functions serve retro-rewards` locally with token verification and only locally generated credentials. Forward only necessary Auth, REST, Functions and Realtime traffic to the loopback gateway. Keep admin paths private. Never pass the Worker Basic header to Supabase or the service key to clients. Require isolated JWT verification, RLS and service-only settlement even for direct API traffic. CORS alone cannot authenticate callers.
5. **Stop until the isolated overlay and network have been independently reviewed.** Run the access checks above, verify no registration in Chrome Application → Service Workers, inspect Network for approved hosts only, test missing/invalid JWT rejection and unauthorized cross-account reads. Do not use a real production token. Sign in as A with password, complete ten Higher or Lower guesses over at least ten seconds, confirm +2 once in local HQ and ledger, then verify B has no A rows. Reserve another account for the scheduled daily test. Confirm logout, offline reload and a new profile do not restore A's session. A local USB test cannot establish real carrier behavior. Require an approved private mobile route with the same restrictions for cellular testing. If unavailable mark that step blocked.
6. After testing export only redacted outcomes, stop local listeners and the disposable stack, remove test profiles, temporary credentials and private test DNS/certificate settings. No hosting, tunnel or additional project is approved.

### Capacity safeguards

The [Supabase price sheet](https://supabase.com/pricing) confirms Free includes two free projects subject to eligibility, 500 MB database per project, 1 GB file storage, 50,000 MAU, 500,000 function invocations, 5 GB egress and a separate 5 GB cached egress allowance, and 2 million Realtime messages. Treat monthly allowances as shared across the organization. [Function limits](https://supabase.com/docs/guides/functions/limits) include 256 MB memory, 2 seconds CPU and 150 seconds Free wall time. [Workers Free](https://developers.cloudflare.com/workers/platform/limits/) includes 100,000 requests/day, 10 ms CPU per invocation and 128 MB memory. Worker-first access checks count asset requests. These Free figures are comparison ceilings, not the connected Pro subscription's remaining balance.

- Owner check before any hosted work: Supabase Dashboard → organization → Usage, select the current billing cycle and all projects. Capture current totals, prior complete cycle and peak daily usage. Check each database size and growth independently. Cloudflare → Workers & Pages → account usage, record all Workers' daily requests and staging CPU. Exclude secrets and personal data. No usage meter was available through the inventory connector. Unknown headroom blocks hosted testing.
- For each meter subtract usage to date, projected remaining **other** traffic and retry allowance from 70% of its applicable limit. Avoid counting existing arcade calls twice. Example at 100 daily players, 350,000 minus 51,000 leaves at most 299,000 monthly function calls for everything else before retries. Ten HQ reads/day at 250 rows consume another estimated 0.675 GB/month. At 25.1 MB/month allow at least 75.3 MB for three months of incremental database growth plus existing growth. Include indexes, abandoned attempts, saves, auth, analytics, background tabs, other projects and preflight where billed. Stop if any margin is nonpositive.
- Existing per-user/game starts per minute include 6 objective, 12 progress, 6 Pong, 12 Snake, 15 Cheese and 20 Acorn. Gateway counts before insertion are not a global concurrency bound. Auth lookup precedes body validation. Capped, rejected and repeated requests can still cost invocations. Stagger testers, start with one, inspect 429/5xx, p95 duration and CPU before adding another. Stop on clustered errors or approaching ceilings. Do not run a synchronized hosted load test. Retain all reward keys, ledger, receipts, saves and achievements. No automatic reclamation assumed.
- **Isolated emergency rehearsal only.** Stop new starts at the private ingress, drain active transactions and snapshot affected game_xp_rules rows and account totals. For objective_v1 and progress_v1 verify the enabled check in the active function. In a local transaction set only enabled=false for the exact approved game IDs and matching tier. Inspect returned IDs and roll back on any mismatch. Commit only on the disposable instance. Test both a fresh start and a previously issued claim, confirm unchanged ledger and playable guest mode. Dedicated RPCs may bypass this table. Do not assume a universal switch. If rejection fails, close the isolated ingress and stop the test. Disabling settlement alone cannot stop billed traffic. Restore only the captured flags after capacity recovery, reconcile totals and retry an already paid receipt for zero. Production intervention requires separate authorization.
