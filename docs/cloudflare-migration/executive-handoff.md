# michellew.io hosting decision | GH-180 · GH-181 · GH-182

**Review only. GitHub Pages remains production.** Base ffc9dad12c108baddb38b0a1f9b6928e1898b84d. No release, migration of data, change of visibility or domain action. Obtain separate owner approvals for staging, merge, DNS delegation and production cutover. Keep multiplayer disabled throughout.

## Decision and owner actions

Choose **Workers Static Assets on Free**. Both products offer free static hosting and Git integration. Pages has convenient branch previews but redirects HTML paths to clean URLs and can fall back to the root SPA without a 404 file. That risks exact pathname checks, scoped workers and callbacks here. Workers supports explicit HTML handling, static rewrites and real misses without application server code. The extra packaging step also keeps tracked tooling out of hosting. Only temporary staging needs Worker compute for authentication. Use Free with no add-ons or database. Recheck [Free limits](https://developers.cloudflare.com/workers/platform/limits/) and remaining build minutes before use. Stop at quota, use local builds if needed.

1. Review [the route register](routes.md), exclusions, download permissions and private project map. Confirm actual Supabase settings and current DNS export privately. The Cloudflare project and account settings have not been verified.
2. Approve an isolated test plan first. The original PR build at 2d6d987 still points at production APIs. Use only the reviewed guest build below. **Do not click Deploy on the connection screen.** Authenticating to GitHub alone does not require a release.
3. Require the evidence below and a tested fallback before authorizing any production change. Freeze concurrent releases through the rollback window.

## Manual staging only

| Setting | Value |
|---|---|
| GitHub app | Keep GitHub as source. Leave Workers Builds disconnected |
| Worker name | michellew-portfolio-staging, matching wrangler.jsonc |
| Root | Repository root (/) |
| Branch | audit/cloudflare-prep for a separately approved staging build. Production source later is main |
| Build command | `node tools/cloudflare-build.mjs` in a fresh Linux checkout with Git and Node 22+ |
| Deploy command | See the one-step code and secret upload below, only after deployment approval |
| Local preview | Run `python3 tests/cloudflare-staging.py` for disposable local HTTPS tests |
| Output | cloudflare-guest via wrangler.jsonc assets.directory. No dashboard output field needed |
| Automatic builds | No connected build trigger. Preview builds off. Version preview URLs disabled in config |
| Variables and secrets | Required Worker secret STAGING_PASSWORD only. Keep it outside the checkout, frontend, shell history, logs and Git |
| Host | Staging workers.dev only, no routes or custom domains. Require restricted access before exposing tests |

Never promote the guest artifact to production. Production requires a separate parity build and configuration review. Never attach production to the staging branch. No deployment workflow is included. For manual staging use the approved SHA in a fresh checkout, run the build, review every output path and run `npx wrangler@4.176.0 deploy --dry-run` before the authorized deploy command. Existing output deliberately stops the build. Run locally with mocks if private staging cannot be guaranteed for free.

[Cloudflare branch controls](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/) run build and deploy commands on every selected branch push. Selecting audit/cloudflare-prep as the staging Worker’s production branch and unchecking Enable Preview Builds only filters other branches. Leave dashboard commands unset for manual use. The commands above run locally. If a trigger already exists, verify its settings before pushing. Disconnect only the staging integration with owner authorization. The guest builder rejects Workers CI.

Use a fresh staging hostname, dedicated browser profile and no real user data. Confirm free restricted access and absence of routes, production bindings, alternate URLs or prior workers before publishing. Verify headers again on the actual host with HTTP probes before opening it. Do not proceed if access would be public. Guest builds replace backend URLs and JWTs, disable hub credential inputs, exclude all five service worker scripts and block remote connections, external scripts, forms, frames and workers via _headers. Browser storage remains origin-local. CSP does not block ordinary link navigation. Stay on the staging origin. External integrations, PWA install, sign-in, sync and offline play are deliberately unavailable. Recheck every build because new external URLs or credentials require fresh review.

Local evidence with Wrangler 4.176.0 and Chromium: dry run passed, 107 responses carried the isolation policy, nine representative routes made no external requests in an intercepted context, and a synthetic external fetch and worker registration failed. No registrations appeared. No hosted or account-level verification.

### Temporary owner authentication

Use HTTP Basic over HTTPS with a unique random 256-bit password. The browser supplies the native prompt. This is a single shared gate with no MFA, individual revocation, lockout or reliable logout. Signed HttpOnly cookies allow expiry and logout but require a login endpoint, signing key, session validation and CSRF handling. A URL token leaks into history and logs. Client-side prompts and noindex cannot protect files. IP lists are fragile on mobile. Zero Trust enrollment is excluded because it asks this owner for billing authorization.

[Worker-first routing](https://developers.cloudflare.com/workers/static-assets/binding/) is mandatory on every path. The staging script denies plaintext HTTP, fails closed without a valid secret, checks credentials before ASSETS.fetch and passes only range and validator headers. Responses are private, no-store and vary by Authorization. Never use public static uploads, alternate asset hosts, cache overrides, preview URLs or fail-open routes. The public Git repository remains readable. This gate protects only the staging host. Never place sensitive material in the artifact.

[Workers Free limits](https://developers.cloudflare.com/workers/platform/limits/) apply to every asset and rejected request. The account shares 100,000 requests/day resetting at midnight UTC. Excess traffic can exhaust availability. Keep Free, refuse billing prompts and stop if unavailable. Never disable the gate to recover capacity.

### Manual procedure after separate owner approval

1. Leave Workers & Pages empty now. Later verify the account is on Free, reserve a free workers.dev subdomain if prompted and confirm no conflicting Worker. Skip Git import, templates, Zero Trust, payment details, DNS, custom routes and automatic builds. Use a fresh checkout of the approved PR SHA on Linux with Git, Node 22+, npm and Python 3. Run the following from repository root.

```sh
node tools/cloudflare-build.mjs
python3 tests/cloudflare-staging.py
npx wrangler@4.176.0 deploy --dry-run
```

2. Check the generated guest files and _headers. The test creates an ephemeral local secret. For hosted staging use a password manager to generate and store 64 random lowercase hexadecimal characters from 32 random bytes. Use a new credential only for this site. Create a temporary JSON file outside the repository with permission 600 in a private directory. Set its single string property STAGING_PASSWORD to that value. Do not paste credentials in chat, Git, command arguments or dashboard build settings.
3. With deployment approval only, run the following in Bash. Enter the absolute JSON file path when asked. Verify the account and Free plan before the last command. The [secrets file](https://developers.cloudflare.com/workers/configuration/secrets/) uploads the secret together with code on the first release. Do not pre-create an unprotected project. Delete the temporary file securely after use.

```sh
npx wrangler@4.176.0 login
npx wrangler@4.176.0 whoami
read -r -p "Private JSON file path " secret_file
npx wrangler@4.176.0 deploy --secrets-file "$secret_file"
```

4. In Workers & Pages → michellew-portfolio-staging → Settings, verify only workers.dev is active, previews disabled, no Git builds and STAGING_PASSWORD listed as a secret. Probe the returned HTTPS URL anonymously at /, /index.js, /daycurrent-192.png and /retro-game-hub.html. Require empty 401 challenges and no-store even after an authenticated visit. Stop and disable the staging endpoint if any asset is exposed. Test a wrong password, then in a private Android Chrome tab enter username `staging` and the saved password only at the expected HTTPS origin. Verify navigation, screen rotation and direct game URLs. Check CSP, zero remote API traffic, disabled account inputs and no registered workers. Avoid embedded webviews. Close all private tabs after use. Do not save the credential in a shared browser.
5. Rotate by generating a fresh value and running `npx wrangler@4.176.0 secret put STAGING_PASSWORD` in the approved checkout after authorization. This immediately releases a new version. Enter the value only at the protected prompt. Verify the old password fails and the new one works. Disable the staging hostname immediately on suspected exposure. Never restore an older version carrying a revoked secret. At teardown, with approval, delete only michellew-portfolio-staging under Worker Settings, verify the URL no longer serves assets and remove stored credentials and staging browser data. Never remove authentication while assets remain online.

Local verification covered 539 files before and after authenticated access, 124 routing rules, conditional and range requests, wrong credentials, an invalid secret, method restrictions and excluded scripts. Chromium Pixel 5 emulation loaded four authenticated routes with no outside requests. Physical Android, native prompt interaction and edge behavior still require owner acceptance. Do not run the local test harness against a hosted URL.

## Current system and risks

- GitHub Pages API confirms legacy main / with HTTPS enforced and CNAME michellew.io. Public lookup returned registrar-servers.com DNS (dns1 and dns2), apex A 185.199.108.153 through 185.199.111.153, no AAAA answer and www CNAME pharmermichelle.github.io. HTTPS www redirects 301 to apex. Root, /projects/clearledger/, /retro-game-hub and /retro-game-hub.html returned 200. This snapshot cannot replace a zone export.
- Static HTML, JS modules, CSS, manifests and relative links run directly from root. No portfolio compilation. .nojekyll means _config.yml exclusions are insufficient as privacy controls. GitHub supplies directory indexes, extensionless lookup and domain handling. [Workers HTML handling](https://developers.cloudflare.com/workers/static-assets/routing/advanced/html-handling/) is set to none. Generated [routing rules](https://developers.cloudflare.com/workers/static-assets/redirects/) internally serve index files and extensionless aliases, redirect bare directories to trailing slash and leave literal HTML paths intact. Preserve case, escaped spaces, queries and fragments. No SPA fallback.
- See routes.md for 67 HTML entries and 37 launches including ten query-selected classics. Shared media lives under assets, images, videos and game folders. Check both Revive-nature and revive-nature on Linux. Legacy gaming/projects.html has suspect relative paths including gaming/index.js. Compare with live responses before proposing fixes. External Netlify links remain separate deployments.
- Excluded from publishing are tooling, tracked hockey dependencies, docs, SQL, source art, archives, unlinked resume variants, game template, trashed page, PHP and Netlify functions. Neither static host executes submit.php. apps/public/index.html is a React template for separate events and feedback routes / and /feedback (Node 22, npm ci and npm run build in apps). Never mount over the portfolio. Check inbound links and historical downloads against the exclusion list before release. Restore any approved needed assets explicitly. Review resume JSON, PDFs and client materials for permission. The moderation demo has a browser API placeholder. Never supply a real secret or invoke paid services.
- GitHub handles Pages outside the 12 checked-in PR workflows. Keep arcade-performance, arcade-score-player, daily-game-spotlight, personal-library, retro-arcade-regressions, recruiter-homepage, community-operations-console, patient-care-journey and safety-incident-management checks. Preserve portfolio-analytics main push checks and portfolio-consolidation checks for CNAME, .nojekyll and reproducible React builds. flagship-production-smoke targets michellew.io on main and weekly. Keep it as production monitoring and run a separate equivalent against staging. Review path filters and add artifact parity to release checks before enabling automatic builds. Never repoint scheduled checks to staging by accident.

## Staging and data boundaries

- Inspect Supabase Auth URL Configuration privately. Verify Site URL against https://michellew.io and allow-list exact https://michellew.io/retro-player-profile.html for signup/resend and https://michellew.io/retro-game-hub.html for reset and OAuth. These are hardcoded client expectations, not verified dashboard values. Check provider callback against the project's /auth/v1/callback. Session storage retains a validated same-origin game return path and query. Adding a preview wildcard alone would still return users to production.
- Before interactive staging, isolate every client and reward endpoint with local fixtures or an existing isolated free backend. Substitute exact staging callbacks in a reviewed test-only build and configure only its auth provider. Deny production requests, analytics, ads and outbound submissions. Verify isolation from network logs before entering synthetic data. A public preview could otherwise write real scores. No production accounts, migrations, database copies or live ad tests.
- Review Supabase JS CDN loading, Auth refresh, REST row policies, arcade_leaderboard and record_game_presence RPCs and retro-rewards function CORS/JWT checks. Use two synthetic users to verify cross-account denial, permitted public rankings and private profile preferences. Verify game_scores, game_activity, earned_badges, player_inventory, equipped_cosmetics and xp_ledger behavior.
- retro-save-service.js uses localStorage for guest and pending data and game_saves per user/game with revision-checked updates. Preserve IDs, schemas, storage keys, project identity and exact HTTPS apex origin. Preview, www and apex storage are separate. Never clear site data, copy sessions or import staging saves. Captain's Book also uses IndexedDB.
- Root arcade-sw.js fetches arcade navigations online with offline fallback and caches selected shell assets. daycurrent-worker.js scopes to /daycurrent.html. Captain's Book, ClearLedger app and Sharktoothify register directory workers. Test overlapping registrations. Sharktoothify activation can evict unrelated origin caches. Keep worker URLs and scopes stable, revalidate HTML and worker scripts, avoid Cache Everything and script rewriting. Never cache authenticated API replies.

## Acceptance record

Local Wrangler 4 dry run passed. Local HTTP checks matched file contents for all 67 pages and 37 launch URLs, checked 124 generated rules and a real 404. This verifies routing only. Leave every [test row](routes.md) open until the following checks pass. Record build SHA, device, browser, expected and observed result, redacted evidence and reviewer privately.

- [ ] Compare homepage, navigation, deep links, reload, Back, contact destinations, downloads, canonical tags, robots, sitemap and ads.txt. For each page check primary action, errors, assets and MIME types. Exercise case studies and resettable demos, ClearLedger sample import, Captain's Book offline reopen, Daycurrent install, Sharktoothify JSX and mocked location/weather APIs, live ops and client media. No real submissions.
- [ ] Launch each game directly and through the hub on desktop and both mobile profiles. Verify distinct game, first action, touch and keyboard where supported, audio unlock, pause/background, finish, retry, return, score and applicable save after reload. Confirm no multiplayer controls, matching, rooms or gameplay connections. Do not enable multiplayer to test.
- [ ] Test guest, signup, confirmation, login, provider return including game query, refresh, password recovery, expiry, logout and account switch. Test offline pending retry, two-tab revision conflict, no duplicate credits, guest isolation, second-device resume, achievements, XP, unlocks, wardrobe equip persistence and leaderboard privacy.
- [ ] Android Chrome on device and installed PWA, desktop and iOS Safari. Check 320–430px, landscape, tablet, zoom 200%, safe areas, system Back, soft keyboard, focus order, screen reader labels, contrast, reduced motion and touch targets. Test fresh and upgraded workers, cross-app cache survival, offline fallback and reconnect.
- [ ] Compare cold/warm loads and first input with main using [both performance profiles and route budgets](../retro-game-hub/mobile-performance.md). Check console, failed requests, video ranges, manifest icons and cache headers. Require applicable GitHub Actions green or documented equivalent for filtered paths.
- [ ] Rehearse fallback with synthetic data. After approved cutover probe HTTP and HTTPS, apex and www, certificate chain, path/query preservation, 404s, aliases and previously installed clients. Use read-only production checks. Stop on any unexplained route, save, authorization, mobile or performance regression.

## Future DNS change and reversal

1. Export complete zone, registrar NS and DS state, TTLs, Pages settings, certificate status and known-good Git SHA. Verify mail, TXT verification, CAA, MX, SPF, DKIM and DMARC. Lower relevant TTLs at least one prior TTL ahead only with approval.
2. Workers custom domains require an active Cloudflare zone. If approved separately, copy and compare all records with GitHub web records DNS-only. Coordinate DNSSEC DS removal and propagation before switching delegation if signed. Use assigned nameservers only after parity. Verify Pages, mail and TLS through multiple resolvers, then re-establish DNSSEC with correct DS. Keep old zone intact.
3. After separate cutover approval and certificate readiness, replace conflicting apex web records with production Worker custom domain. Configure proxied www with a host-only permanent redirect to HTTPS apex preserving path and query. Confirm TLS coverage before redirecting. Leave GitHub Pages and CNAME enabled and verify fallback certificate validity. Monitor errors, auth and cache behavior through TTL expiry.
4. On failed checks freeze releases. For code-only failures restore a known-good Worker version if available. For initial cutover failure remove conflicting Worker binding and www redirect, restore saved GitHub web records and proxy states in the active zone. Verify DNS, HTTPS, redirects, representative games and saved state. Purge only stale edge assets if needed. Never roll back player tables or erase browser storage. For delegation failure coordinate DS with the registrar before restoring prior nameservers and zone. Monitor both zones during propagation. Rehearse timing before relying on rollback.

## Repository and access plan

| Project group | Recommended boundary after approval |
|---|---|
| Portfolio, resume, selected representative modules, public policies, Retro Game Hub and published games | Keep public at existing paths. Review personal downloads. Keep game services, moderation controls and privileged operations separately restricted |
| Patient Care Journey, Community Operations Console, Safety Incident Management | Keep public case studies and synthetic demos. Separate any real integrations or client work into private repositories |
| ClearLedger, Captain's Book, Daycurrent, Sharktoothify | Separate private development repositories for personal functionality. Keep reviewed public demo artifacts and local data contracts at existing paths |
| Events/feedback, moderation toolkit, AI experiments, live ops prototypes and unfinished games | Private per application or restricted experiments repository. Retain sanitized examples only |
| Gaming client sites, hockey material and personal trip content | Verify redistribution rights. Private originals and approved demonstrations only |
| Unreleased independent work | Separate private repository from inception. No source, internal specs or preview links here |

Grant Cloudflare GitHub App access individually to approved private repositories. Use protected branches and isolated builds, with separate credentials and no fork secrets. Private source can publish public assets. Keep stable paths by publishing reviewed static exports to the portfolio through a reviewed PR, with no private checkout credentials in public CI. Keep confidential logic server-side. Gate genuinely private deployments with access controls covering preview hosts too, or keep offline. Browser JS, source maps, network calls and embedded keys are inspectable.

Before separation inventory full history, tags, PRs, forks, releases, logs, caches and artifacts privately. Rotate exposed secrets first. Deleting files or changing visibility cannot recall clones. Coordinate any history rewrite separately. Prefer a clean reviewed initial export, synthetic fixtures, redacted screenshots and case studies describing the problem, contribution, accessibility, trade-offs and verified results. Compare routes and storage on the same origin before retiring any copy. No moves or visibility changes in this phase.
