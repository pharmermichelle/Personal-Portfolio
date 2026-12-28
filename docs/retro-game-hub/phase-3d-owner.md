# Retro Game Hub v1.11.0 · Windows owner handoff

**Review only until local checks pass.** This replaces the earlier guest deployment and Free-plan planning steps for this rehearsal. PR #220 remains a draft. Game content and migrations are pinned to 668deafce67e48cb242250ad004d3ac8b2b067f4. This is a clean isolated install. It does not establish production schema parity or migration safety. No Cloudflare upload, hosted Supabase project, public tunnel, billing change or production credentials needed. After Hours stays exclusively on its own Free environment. Do not use its accounts, infrastructure, credentials or quotas here.

## 1. Get a separate working copy

In PowerShell 7.4+ at the root of the existing Personal-Portfolio checkout, run this first.

```powershell
git fetch origin audit/gh-189-xp
```

Check the fetched SHA against the final handoff. Stop if it differs. Use a fresh directory outside the current checkout. Do not switch or clean your working tree.

```powershell
git rev-parse FETCH_HEAD
git worktree add --detach ..\Retro111-Review FETCH_HEAD
Set-Location ..\Retro111-Review
```

## 2. Record the billing baseline without changing it

Choose **pharmermichelle** in Supabase Dashboard. The connected organization reported Pro. Spend Cap ON is owner-supplied. Live counters, compute tier and invoice were unavailable through the connector.

1. [Organization → Billing](https://supabase.com/dashboard/org/_/billing) → Cost Control. Confirm Spend Cap ON. Under Upcoming Invoice check compute by project, credits, add-ons and projected total. Do not change settings.
2. [Organization → Usage](https://supabase.com/dashboard/org/_/usage) → current billing cycle → all projects. Record Edge Function Invocations, Egress, Cached Egress, Storage Size, MAU, Realtime Messages, Peak Connections and Logs. Repeat for the previous full cycle. Select Retro Game Hub to separate its share. Never add the project subtotal to the organization total.
3. Retro Game Hub → Project Settings → Compute and Disk. Record instance size, provisioned disk, throughput and IOPS. Check Database → Reports or Reports → Database for disk utilization and connections. Under Edge Functions → retro-rewards → Metrics inspect invocation peaks, duration and errors. Use read-only views only. Record date and aggregates, never keys or player data.
4. If a dashboard differs, use the organization Usage breakdown and invoice as authoritative. Unconfirmed headroom blocks hosted release, not local rehearsal. For the existing guest Worker only, Cloudflare Dashboard → Workers & Pages → account usage and Worker → Metrics. Local Caddy uses zero Cloudflare requests.

### Pro capacity · 30 days

[Published pricing](https://supabase.com/pricing) includes $10 monthly compute credit per paid organization (about one Micro), 2 million Edge calls, 250 GB uncached and a separate 250 GB cached egress, 100 GB object storage, 100,000 MAU, 5 million Realtime messages and 500 peak Realtime connections. [Primary disk](https://supabase.com/docs/guides/platform/manage-your-usage/disk-size) includes 8 GB provisioned per project. Database growth does not draw from object storage. These are allowances before other workloads.

[Measured fixture](phase-3b-staging.md#capacity-model--incremental-traffic-no-paid-services) per player-day covers one five-wave Bugged Out! run, one 50-hazard Coastline Cruiser drive and one qualifying Whack-a-Bug round. Multiply DAU by 30 and by 17 requests, 20 row mutations, 2,793 retained bytes × 3 planning factor and 225,000 bytes of HQ reads (ten refreshes × 250 rows × 90 bytes). Decimal units. MAU upper bound assumes completely different signed-in players each day. A stable cohort has MAU equal to DAU.

| DAU | Edge calls (% included) | Mutations | DB growth MB | HQ GB | Maximum MAU |
|---:|---:|---:|---:|---:|---:|
| 25 | 12,750 (0.64%) | 15,000 | 6.28 | 0.169 | 750 |
| 100 | 51,000 (2.55%) | 60,000 | 25.14 | 0.675 | 3,000 |
| 500 | 255,000 (12.75%) | 300,000 | 125.69 | 3.375 | 15,000 |
| 1,000 | 510,000 (25.50%) | 600,000 | 251.37 | 6.750 | 30,000 |
| 2,500 | 1,275,000 (63.75%) | 1,500,000 | 628.42 | 16.875 | 75,000 |

At 2,500 DAU only 125,000 Edge calls remain before the 70% review point, or 725,000 before the full allowance. A 10% retry overhead alone pushes the model past 70%. Two sessions per day exceed 2 million. At 1,000 ledger rows HQ reads quadruple. Three months at the highest tier add about 1.89 GB. Protect existing ledger and receipts. Include previous saves, aborted runs, indexes, dead tuples, WAL, other games and services. Do not extrapolate a safe player count from one meter.

For each meter compare **current actual + remaining baseline + incremental new activity + retry allowance** with 70% of quota, excluding overlapping traffic. Use simultaneous peaks for connections. Example at 2,500 DAU with 10% concurrent and one socket each, 250 sockets consume half the peak allowance. Two tabs each could use all 500. At 60 messages per player-day, 4.5 million messages use 90%. These are sensitivity examples, not observed usage. Even 100 simultaneous starts can burst to 100 requests in one second. Stagger testers. Pause at sustained 429/5xx or CPU pressure. Follow the [isolated disable rehearsal](phase-3b-staging.md#capacity-safeguards) only in disposable local fixtures. Quota protection can restrict service.

**Charges outside the [Spend Cap](https://supabase.com/docs/guides/platform/spend-cap)** include compute (also branches and read replicas), custom domains, extra disk IOPS and throughput, IPv4, log drain hours and events, phone MFA and point-in-time recovery. The subscription itself continues. The cap covers ordinary disk size, egress, Edge invocations, log ingest/query, MAU including SSO and third-party users, Realtime messages and peaks, Storage size and image transformations. External services bill independently. Never create or resume a hosted project, enable add-ons or remove the cap for these tests.

## 3. Prepare the private network once

Use a dedicated Windows test account and clean Docker Desktop Linux containers context, Git, Windows tar, Node 22+, Supabase CLI v2, Caddy 2.11+ and mkcert. Use only existing no-cost eligible tools. Do not bypass PowerShell execution policy. Close unrelated stacks. Do not use a machine with shared Docker services, cloud credentials in the shell, or a synced profile. Check tools and identify the PC Wi-Fi IPv4.

```powershell
Get-Command git,tar,node,docker,supabase,caddy,mkcert
docker version
Get-NetIPConfiguration
```

Connect PC and Android to the same trusted, isolated Wi-Fi. Android Settings → Network & internet → Internet → connected Wi-Fi → IP address. Reserve both IPs. Use a dedicated network without other clients, VPN, public forwarding or tunnels. Allow dependency downloads only during setup and first cold start. Block production destinations throughout. Before login disconnect WAN while keeping local Wi-Fi. Turn off mobile fallback. Do not expose the local stack on a public network.

In Windows Defender Firewall with Advanced Security → Inbound Rules, keep default inbound block. Reject broad Docker/Caddy inbound prompts. On this isolated adapter allow TCP 8443 and 8444 only from the phone IP on the Private profile. Explicitly block all other inbound TCP ports on this adapter, including Docker-published Supabase ports. Example in **administrator** PowerShell on this dedicated machine only, replacing the two example values. Never run the game stack as administrator.

```powershell
$nic='Wi-Fi'
$phone='192.168.1.43'
New-NetFirewallRule -DisplayName Retro111-Phone -Direction Inbound -InterfaceAlias $nic -Profile Private -Action Allow -RemoteAddress $phone -Protocol TCP -LocalPort 8443,8444
New-NetFirewallRule -DisplayName Retro111-Private -Direction Inbound -InterfaceAlias $nic -Action Block -Protocol TCP -LocalPort '1-8442','8445-65535'
```

Disconnect other adapters. Verify the private profile and effective rules before starting. If Docker bypasses the firewall, stop. The temporary block affects other inbound services on this adapter.

## 4. Initialize once, then start each session

In the original **non-admin** PowerShell at the review root, replace both example IPs. Enter a unique 32-character random password from a password manager at the Caddy prompt. It protects the site separately from player login.

```powershell
.\tools\retro-local\Retro.ps1 Setup -Pc 192.168.1.42 -Phone 192.168.1.43
```

The private folder is %LOCALAPPDATA%\Retro111-Isolated. Keep it out of Git and cloud sync. Transfer **only** test-ca\rootCA.pem over USB, rename the copy Retro111.crt, and compare its SHA-256 fingerprint with the PC copy. On a dedicated Android test profile use Settings → Security & privacy → More security settings → Encryption & credentials → Install a certificate → CA certificate. Only trust this CA for the test. Never transfer rootCA-key.pem, site-key.pem or any credentials. Stop if unmanaged trust is prohibited. No browser warning bypass.

```powershell
.\tools\retro-local\Retro.ps1 Start
```

Leave the terminal open. The first run downloads local images. Caddy serves a private local equivalent of the Worker access gate with Basic authentication, no-store, no service workers, same-origin scripts and restricted API connections. It does not exercise the hosted Worker. Only the PC and phone IPs are allowed. Port 8444 forwards selected local Auth, REST, Realtime and reward paths with the exact site Origin. Browser auth uses the local public anon key and synthetic user JWT. The isolated runtime uses its own service credentials. Never paste a hosted key. A changed IP, hash mismatch, missing local key, migration failure or gateway error means stop and review.

## 5. Prove isolation before playing

1. On the PC open http://127.0.0.1:54323 (local Studio). In local SQL Editor run `select count(*) from supabase_migrations.schema_migrations` and expect 41. Verify no real users. Authentication → Users → Add user → Create new user. Create two auto-confirmed password accounts retro-a@example.invalid and retro-b@example.invalid with unique temporary passwords. Use no external email, OAuth or personal credentials. Repeat starts reuse the local data.
2. From Android check that http://PC-IP:54321 and http://PC-IP:54323 are unreachable. An HTTP error response still means the port is reachable. Stop on any response. Visit the printed HTTPS hub address in a clean Chrome profile. Cancel the Basic prompt first and require access denied. Retry with username **staging** and the site password. Require valid TLS and the LOCAL TEST banner. Direct browsing to https://PC-IP:8444/auth/v1/user must be denied.
3. Verify via USB Chrome inspection (desktop Chrome → chrome://inspect/#devices → Inspect → Network and Application). Expect only the two local HTTPS origins and local WSS, no active service worker, no remote SDK, ads or production calls. Keep WAN disconnected. In a second local PowerShell run `curl.exe -i -X POST http://127.0.0.1:54321/functions/v1/retro-rewards` with no credentials. Require 401, then verify the signed game request reaches the function in local logs. A missing function or invalid JWT must never be worked around by turning off validation.
4. Sign in as A. Finish Higher or Lower with ten guesses over at least ten seconds. Expect +2 once in Player HQ and local xp_ledger. Retry for zero. Sign out and sign in as B. Require no A rows. Use a fresh eligible account for daily checks. Verify an actual Edge-backed game in session 1 before progressing. Record only redacted outcomes. Do not share tokens, session exports or full logs.

## 6. Android priorities

Use the [22 numbered sessions with actions and evidence](phase-3b-android.md#phase-3c--1530-minute-owner-sessions) in 15–30 minute blocks. These are recommended priorities. Existing owner release gates stay in effect unless explicitly changed.

- **Release blockers first** — sessions 1–6 for guest access, daily limits, account switching, rollover, Whack-a-Bug latency and Ferret Life recovery. Local Wi-Fi cannot certify cellular handoff. Keep the carrier portion open until an independently approved private mobile route exists. Never open firewall ports to the internet.
- **Release blockers next** — sessions 7–11 for permanent milestones, duplicate cash, save resets, achievements and long Player HQ histories. Use the separate synthetic history fixture only when available. A fresh stack has no 260-row fixture. Keep that check pending until seeded.
- **Remaining required coverage** — sessions 12–22 provide each remaining game's first physical completion, reload and record check under the existing 38-game gate. Prioritize the original gaps in 12–15. Split long runs across contiguous blocks without killing the app. Any wrong award, lost progress, exposure or unusable control blocks release.
- **Additional confidence** — second handset, another browser or carrier, repeated full passes of already verified hardware cases and the hour-long memory soak. Do these after mandatory evidence.

## 7. Stop and verify every time

Press Ctrl+C in the foreground window. Wait for Supabase to stop. If interrupted, return to the review root and use the fallback below after Caddy exits. Do not stop unrelated Docker projects.

```powershell
.\tools\retro-local\Retro.ps1 Stop
Get-NetTCPConnection -State Listen -LocalPort 8443,8444,54321,54323 -ErrorAction SilentlyContinue
docker ps --filter name=retro111isolated
```

Require no listeners or running test containers. Normal stop preserves test data. Never use a destructive reset to fix a startup problem. On final teardown clear the two sites in Android, remove the test CA and USB debugging authorization, and remove the temporary firewall rules from administrator PowerShell with `Remove-NetFirewallRule -DisplayName Retro111-Phone,Retro111-Private`. Secure the remaining local volume and key material. Do not reconnect an exposed stack.

**Separate release gate.** Use the [DBA comparison procedure](phase-3b-staging.md#mandatory--schema-comparison-without-production-writes) on a separate secure workstation with an approved schema-only export. Never bring production credentials into this setup. Compare the 36-version baseline, then rehearse the five migrations and rollback in a separate synthetic fixture. No local Android result replaces that check.
