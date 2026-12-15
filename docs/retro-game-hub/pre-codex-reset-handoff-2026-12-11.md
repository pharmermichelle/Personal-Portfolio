# Pre-Codex reset handoff — December 11, 2026

Status: documentation-only preparation; **no release authorization**. Snapshot checked against GitHub open-PR API and Jira GH-154 on December 11. Recheck heads and CI before acting.

## Verified open-PR inventory
39 open PRs, mostly drafts. Important candidate heads:
- #119 Inbox Hero: `67c79bc4cb6d31528781111abb56a2e4c3112ac1` — draft; prior exact-head 3/3 CI successful.
- #120 Lemon Pound Cake: `eddbd48ec54e4c1166374ae079fa718d2be58e13` — draft; prior exact-head 4/4 CI successful.
- #126 Arcade favorites/recent/spotlight: `6d5c83d1ce12a5f0375ded7cdff310196d1d0264` — owner physical-device and assistive-tech acceptance pending.
- #146 device history: `732df397fcb8feda39e17e85cbb01aff9c62885f` — do not reuse older handoff SHA.
- #147 consolidated XP proof: `7892a034e4ccb491e15b627ec7eecc0311196a90` — prior 7/7 CI; backend release gates remain.
- #149 documentation/handoff: `4492a6147ece329f567e2fa7e5b35b45de8918c1` at start of this update; this document changes its head.
- #153 layout stability: `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2`.
- #154 Survive 2026 art: `9e07ae4f3ef9da21d8a42c037e8d4f48fa6c2edc`.
- #155 gameplay QA: `bbce5a7dd099a5db05b23616a5947e50badda5cc` — Cornhole and Brick Blitz evidence; low-profile Cornhole CLS still above 0.1 budget; new-head browser/performance checks were pending at last reported check.

## Release gates — GH-154
GH-154 remains In Progress. Latest reviewed Jira comment (Dec 11 07:06 EST) says #117/#120 remain open while historical SQL and fixture coverage is mapped into #147. Green CI **does not** mean production ready. Explicitly outstanding:
1. Named recoverable **production** backup and independently verified restore path (disposable PostgreSQL restore rehearsals are insufficient).
2. Confirm production schema, grants/RPC permissions, unique XP-ledger key, RLS and disabled pending-verifier reward configuration; document migration baseline and rollback.
3. Real-time browser playthrough including full Lemon Pound Cake timed passer and Inbox completion; authenticated and guest ledger receipts, duplicate/idempotent awards, account isolation and restore.
4. Separately obtain owner approval for the **exact production SQL package** before any production mutation.
5. Obtain explicit owner approval of each **exact current head** before merge or publication; re-run checks if head moves.

No paid Supabase preview branch, production SQL, merges or deployments are authorized by this handoff.

## Codex first-pass execution order
1. Refresh open PR heads, base ancestry, conflicts, workflow run IDs and current main; compare against this snapshot.
2. Finish pending #155 exact-head browser/performance checks and investigate Cornhole layout shift; verify full unseeded Brick Blitz campaign without overstating seeded evidence.
3. Finish physical mobile acceptance for #126 and #153: favorites/recent persistence, VoiceOver/TalkBack focus/labels, spotlight rotation, larger text, touch input, and cold CLS.
4. Audit #146/#147 integration ancestry and the individual device-history PRs #129–#145; close only after verified inclusion and explicit decision, not because titles overlap.
5. Reconcile per-game gameplay matrix with verified test evidence; distinguish desktop, emulated touch, physical touch, seeded tests and live signed-in XP.
6. Prepare a **read-only** production backup/restore and schema evidence checklist for owner, plus exact SQL package and rollback proposal. Do not execute SQL.
7. Update Jira and handoff after each evidence-backed milestone. Keep blockers in progress; do not mark completed from green CI alone.

## Source of truth and stale-reference warning
The December 10 executive handoff and game tracker include historical snapshots (#146 and #147 heads have moved). Treat them as evidence history, not current release approval. Refer to release-readiness-2026-12-11.md, score-save-verification-2026-12-11.md, evening-infrastructure-sprint-2026-12-11.md and platform-completion-matrix-2026-12-11.md, then independently verify live heads.

## Owner actions
Provide physical-device accessibility acceptance; choose and verify a recoverable production backup/restore strategy; authorize any exact production SQL package separately; approve specific release SHAs only after gates clear.

## Continuation after reset

GitHub initially returned 44 open PRs before Session 2 opened #158, bringing the count to 45 at main `52a9958a944610b31e329d15cbb1ba5e548c10b8`. The 25 closure proposals remain evidence-backed with unchanged predecessor heads. Keep #117 and #120 open while historical coverage is reconciled. Current main added ClearLedger changes. Dry comparisons found the priority candidates compatible with main. Direct #147/#155 comparison still overlaps the catalog matrix, Revive, Fallen Grid, Gear Rush and Survive. The prior isolated Classics/Survive branch compares cleanly with the updated #147. Session 2 branches were untouched. See the [refreshed inventory](./release-readiness-2026-12-11.md#continuation-inventory).

#147 moved to `619c554f65e80d2750f939363171a224815f1970`. The Cake restored-win dialog previously exposed Start controls. The fix suppresses them until Play Again and preserves the restored device score without adding another record. Cake passed two real-clock, deterministic-randomness browser playthroughs from a fresh guest game through victory, reload and replay. Inbox passed two guest completion/restore/replay cases with a controlled clock. Two focused Cake checkpoint regression cases and 34 Node proof cases passed. The four extended gameplay checks used the Session 2 specs as isolated fixtures. No physical or live Auth verification is implied.

Disposable PostgreSQL 17 validated the complete ordered package, authenticated-only public RPC execution, private table isolation, Whack RLS and the immediate unique ledger index. A disposable restore matched the ledger and RPC ACL fingerprints. Exact SQL files and checksums are unchanged. #119 remains `67c79bc4cb6d31528781111abb56a2e4c3112ac1` with 3/3 hosted workflows and 7 focused local checks. #120 remains `eddbd48ec54e4c1166374ae079fa718d2be58e13` with 4/4 hosted workflows and 2 focused local checks. The exact #120 PostgreSQL proof fixture also passed in isolation. The consolidated #147 remains the path to release.

Production still needs a named recoverable backup, live schema and grants verification, separate schema authorization, separate reward-rule authorization and exact-head publication approval. The rollback proposal preserves the ledger and proof records. Any approved database reversal or restore must be assessed for unrelated writes. [Backup and rollback packet](./december-11-infrastructure-release-sprint.md#production-xp-schema-only-approval-and-no-upgrade-backup)

Local integration smoke passed 32 cases across library, Spotlight and the Classics header. #146 passed 59 local account, score, checkpoint and catalog tests. #148 passed 31 verifier tests. #126 and #153 remain frozen for owner phone acceptance.

Fresh read-only Supabase metadata returned 28 migration records, no proof package versions and RLS on both prerequisite tables. Confirm the live unique ledger key and grants from the owner’s schema evidence. The disposable catalog assertions do not establish the live permissions.

Session 2 advanced #155 to `1a29afb00c6eff1747b46145a4cb8fabec9e740b` and opened #158 at `baee30fd21fda4cd0232165604e382e72c84db6a` during verification. The updated #155 also overlaps Grass Snake on direct #147 comparison. #158 conflicts in the shared Classics HTML and must retain the history and header reservation changes when coordinated. No Session 2 head was edited. An independent rerun of the synthetic two-account browser fixture passed on both profiles, including a delayed response from the old account.

At the final dependency refresh, #155 advanced again to `8ce8eb896fbaa6f34aa4847423d9401686f4b764` with Acorn Ascent gameplay evidence. The seven direct overlaps with #147 remained. The current inventory records the hosted runs at snapshot; subsequent Session 2 heads need their own comparison.

## Release and ticket completion

The board has 45 open PRs. The two historical XP comparisons are complete. The [closure packet](./closure-approval-2026-12-11.md) now covers 27 unchanged predecessor heads and retains every branch. Approval would leave 18 open. GH-120 is Done. Six checks on the current Pages build `52a9958a944610b31e329d15cbb1ba5e548c10b8` verified two Classics modes and a standalone share route on desktop and emulated mobile. GH-32 is also Done. The same live build passed Hub, Profile and Projects navigation, the selected-game share link and the static Venmo destination on both profiles.

#147 has seven successful distinct workflows at `619c554f65e80d2750f939363171a224815f1970`, including all four performance jobs. The schema package remains gated on a verified production recovery point, target grants and the live unique ledger key. Approve schema, reward activation and publication separately.

#126 and #153 retain their frozen heads and all five and three hosted workflows passed respectively. Use the [mobile checklist](./owner-acceptance-2026-12-11.md) for physical acceptance. #151 moved to `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f` for a proposed independent Coastline v1.0.9 release. Its exact-head checks and Android acceptance are required. If v1.1.0 publishes first, reconcile the version badge before a later Coastline release.

The #158 theme patch is reconciled on the existing isolated branch at `c0a011e2ef8643835b3d1472c1854038ae78275b`. It preserves layout reservation and history, and it avoids late theme initialization. Twenty-eight targeted browser cases passed. Low-profile Simon transferred 164,368 bytes under the 175,000 budget. Cold CLS was 0.0643 for Simon, 0 for 2048 and 0.0029 for Cornhole. The #158 source head still has a hosted performance failure. The isolated branch remains separate from publication and needs broader integration clearance. #155 overlaps require Session 2 coordination. #146 and #147 compare cleanly on the isolated integration path. Physical and real hosted Auth checks remain open.


## December 12, 2026 — morning GitHub/Jira reconciliation (08:45 America/New_York)

This section is a fresh snapshot; prior sections retain historical heads/counts. No production publication or SQL authorization is implied.

- **Repository:** 19 open PRs (18 draft, 1 non-draft); Jira GH has **148 non-Done** issues: 124 To Do, 16 In Review, 8 In Progress. The active Jira issues are GH-155, GH-156, GH-154, GH-95, GH-160, GH-94, GH-70, GH-128. This is the full project backlog, not a sprint-only count.
- **#160 combined frontend integration:** exact head `fb8a615bef5080134c661f04d29fcdd7eadf5476`, draft, mergeable; **7/7 exact-head workflows passed** (leaderboard deep link, device/account histories, analytics, catalog, arcade regression, performance). Contains #146 history, #153 header reservation, reconciled #158 cabinet themes, #154 Survive art and #155 gameplay changes. Excludes #147 production XP migrations. Still requires hosted signed-in Auth/restore verification, physical mobile/accessibility acceptance, integration sequencing, and explicit exact-head publication approval. Do not assume separate source PR #158 is green.
- **#159 Ferret Life:** head `91ae9e9e89bdc4701bf0fbc3bfddd70d47cabb42`, draft, mergeable; **3/3 exact-head workflows passed**. Two-room chapter finale, per-room deposited-item goals, persistent completion and replay. Owner previously authorized publication after checks, but physical/live gameplay acceptance is still unverified. Keep as separate frontend candidate; verify production Pages deployment SHA after any approved merge. GH-110 remains To Do until actual live loop evidence.
- **#150 independent gameplay QA:** head `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde`; 3/3 workflows passed. **#155 stacked gameplay branch:** head `3e7f2d386e512a384be7af150f6483a459bff8ff`, analytics passed, arcade regression/performance in progress at snapshot. Do not substitute earlier heads' results.
- **#158 independent cabinet-theme source:** head `baee30fd21fda4cd0232165604e382e72c84db6a`; 2 passed, **performance failed**. The reconciled theme in #160 has its own green exact-head performance; distinguish the two.
- **#151 Coastline Cruiser:** head `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f`; frozen Android acceptance pending. **#126** favorites/recent/Spotlight frozen, phone TalkBack and rotation acceptance pending.
- **#147 XP integration:** head `619c554f65e80d2750f939363171a224815f1970`; CI/disposable SQL evidence does not clear GH-154. Require named recoverable production backup/restore, live schema/grants/unique-ledger-key verification, real signed-in browser/ledger/duplicate testing, separate production schema and reward-rule authorization, rollback plan and exact-head publication approval. #119/#120 were closed unmerged as superseded.
- **GH-156 catalog:** 33 games; historical latest gameplay count 28/33 naturally verified, but recheck against latest #155 and production before upgrading. Remaining focus Claws vs Paws, Cut the Cheese, Fallen Grid, Rink Putt, Ferret Life. Ferret has a draft fix, not a production-verified completion.
- **Portfolio:** Analytics workflow passed for #160 and #159, but this is not a full live-site accessibility, navigation, SEO or mobile audit. Check Projects, Hub, Profile, navigation and GA4 events on the actual Pages build before claiming portfolio-wide acceptance.

**Priority order:** (1) finish exact-head CI and physical/hosted Auth checks for #160, (2) publish/test isolated #159 only at approved exact head after deployment verification, (3) finish remaining five natural gameplay loops and record per-game evidence, (4) finish #151 Android acceptance and #126 TalkBack/Spotlight acceptance, (5) keep #147 SQL/XP release separately gated, (6) reconcile remaining draft PRs and GH-156 evidence without conflating source-code presence with live proof.


## December 12 — 11:16 EST cross-chat, Codex and GitHub reconciliation

**Supersedes the 08:45 snapshot above.** The earlier 19-PR/148-ticket/28-loop counts are historical, not current.

- **GitHub:** 18 open PRs. PR #164 (Codex scope/usage hard rules), #151 (Coastline), #153 (Classics header), and #158 (cabinet themes) are now **merged**. Codex's last release report states Arcade **v1.1.3 live** with #126/#153/#158 release work and verification; retain deployed SHA as a separate production evidence field. PR #126 is no longer open.
- **Jira:** 145 non-Done issues at this snapshot; verify status breakdown before treating all as active. Avoid duplicating historical ticket comments.
- **Gameplay:** newer Codex QA reports **32/33** natural loops verified. Fallen Grid 30-sector campaign, Ferret Life two-room/finale/replay and Rink Putt desktop 10-hole run passed; Rink Putt physical mobile remains checkpoint-based. **Cut the Cheese continuous natural campaign is the only outstanding full-loop acceptance.** Do not confuse emulated/browser checks with physical phone acceptance.
- **#160 combined frontend:** head `ef2393b5d1a849de2cedb6ea79b3c417cab0d177`, **7/7 exact-head CI success**. The branch needs review against the now-merged #153/#158/#151, live hosted Auth, physical mobile acceptance, and final publication head verification before release.
- **#159 Ferret Life:** head `e9a0e2e704fec60d2515cd2babf82a1564353925`, **3/3 exact-head CI success**; latest gameplay QA passed in Codex report, but production publication and physical live acceptance are not confirmed.
- **#161 Brick Blitz / Grass Snake controls:** head `47d9a1459485b02e02b4b4f7b41a251376d84760`, **3/3 exact-head CI success**; physical touch/focus regression pending.
- **#163 Survive art independent release:** head `5ceb165a5752d31509dae2e289fd93f7842f33ff`, **5/5 exact-head CI success**; physical art/performance and release gate pending.
- **#155 progression:** head `ea30c05df72ee73033277ce9860d029a701de4fe`, **3/3 exact-head CI success**. Remaining Cut the Cheese natural-loop QA needs explicit evidence.
- **#162 achievements:** draft, read-only profile badge/wardrobe demo; production rewards remain disabled. Do not mistake a demo or local state for verified XP.
- **#147/GH-154:** production schema and reward activation are still separately gated by named recoverable backup/restore, live grants and ledger unique key, real authenticated XP/duplicate QA, separate SQL authorization, rollback, and exact-head release approval. No SQL change in this scan.
- **Codex budget policy:** merged #164 hard rules; reserve Codex for code changes, debugging and targeted tests. Use regular ChatGPT for Jira, handoffs, trackers, PR/CI review and release planning. Avoid repeated broad audits and paid resources.
- **Portfolio:** PRs #156/#157 ClearLedger app and ZIP removal were merged. Confirm live Projects placement, single-page use, browser-local persistence disclosure, JSON import/export and mobile layout. Verify home/Projects/Hobbies, Game Hub, profile, analytics and accessibility on physical Android.

### Immediate physical Android checklist

1. Live Hub: favorites star/unstar and reload, Recently Opened order/clear/reload, Daily Spotlight open, portrait/landscape and larger text, TalkBack labels and focus.
2. Live Coastline Cruiser: steer, score, crash, initials, replay at zero/center, reload score, no horizontal clipping.
3. Live Ferret Life: collect/deposit each room's goals, transition, chapter finale, reload and replay; distinguish code/QA candidate from deployed live version.
4. Live Rink Putt: play and complete on phone, rotate, reload checkpoint and replay.
5. Live Grass Snake: swipe, edge wrapping, eat bugs, collision/replay, device best, XP persistence; check score ranks total bugs eaten.
6. Live Brick Blitz: focus recovery after dialog, controls and replay.
7. Live Retro Classics: Simon tones/mute, Memory Match, 2048, Minesweeper, Cornhole; large text, contrast, no overflow.
8. Live portfolio: home -> Projects -> ClearLedger -> Hub -> Profile; check back navigation, responsive controls, privacy disclosure, JSON file import/export and event behavior.
9. Cut the Cheese: natural campaign, failure/retry, last level, replay, saved state. This is the last unverified complete loop.

### Documentation cleanup policy

Do **not** delete dated evidence, release gates, QA matrices, SQL recovery packets or old handoffs merely because a newer document supersedes them; those are traceability records. Remove only files verified to be unused/unreferenced and not required for audits, or move them to an archive through a reviewed documentation-only PR. No deletions were performed during this reconciliation.


## December 12, 2026 — physical Android acceptance and two-session Codex handoff (latest)

This supersedes earlier phone-testing and Ferret Life assumptions; previous records remain historical. Current open PR count: **18** (GitHub queried this update). No merge or production SQL was performed in this documentation update.

### Physical owner acceptance (real Android on live michellew.io)

- Hub Favorites: owner confirms favorite selection works; Simon Says, Minesweeper and Grass Snake display starred in the appropriate library views. Browser reload persistence of favorites was not explicitly confirmed.
- Recently Opened: Daily Spotlight's Grass Snake launch recorded in history; Clear recent games **followed by reload** persisted an empty history. PASS.
- Daily Spotlight: December 12 UTC pick Grass Snake launched correctly, and recent-history integration passed. PASS.
- Grass Snake ad containers initially displayed gray/broken-content icons, but ads appeared on reload. Transient; do not claim permanently broken or fixed.
- Coastline Cruiser: physical run, touch steering, scoring, game-over, initials/high-score prompt, replay, and **local high-score persistence after reload** passed. Owner reports repeatedly unavoidable obstacle configurations: FAIL fairness. Source `minigame/coastline-cruiser/cruiser.js` selects random spawn lanes without guaranteed reachable escape. High scores are localStorage `coastlineHighScores` (device/browser only), not account or global; add clear UI label.
- Ferret Life: physical load/viewport, arrow movement, pickup/deposit, and Living Room -> Dining Room transition passed. On live site, Dining Room's enabled **Move to Next Room** button does nothing: FAIL final-room progression. Root cause: main's handler only advances when another level exists; #159 implements Chapter 1 finale but is **open/unmerged**, not deployed. Additional confirmed bug: items can spawn where ferret cannot collect them. UX requests: touch/drag movement, visible carried/capacity count, explain room transitions preserve stash while equipment trades deduct stash, rename Upgrades to Equipment, cozy lived-in cage with inventory/equipment zones, short contextual tutorials. Finale/reload/replay not yet passed.
- Important #159 code review risk: room progress uses `globalStash - roomStartStash`, while equipment trade-ins subtract from global stash. Replace with persisted monotonic per-room deposited counters, validate migration of existing local saves, and ensure replay and per-room goal correctness. Fix reachable spawns with collision-aware walkability. Do NOT merge merely because CI is green.

### Remaining Codex allocation (two existing chats, then one new chat after reset)

- **Existing Chat 1 / Infrastructure, Integration & Releases:** Only reconcile #159 merge/deployment readiness after Chat 2's fix, check current exact-head CI, conflicts with main and safe frontend release sequencing (#160 vs merged #151/#153/#158). Preserve separate #147/GH-154 XP production SQL gate: recoverable backup/restore, grants/ledger unique key, real signed-in browser receipts, separate SQL authorization, rollback, explicit exact-head release approval. No production SQL, paid resources or broad audit.
- **Existing Chat 2 / Gameplay, Art, Accessibility:** First fix #159 Ferret Life per-room monotonic deposited accounting, reachable item spawns, old-save migration, chapter-ending tests and simple capacity/trade-in labeling. Next, if time, Coastline Cruiser reachable obstacle patterns including collidable decorations and mobile timing, with seeded deterministic tests and local-score labeling. Do not edit Chat 1 integration branches. One feature/PR at a time; focused tests only.
- **After usage reset:** Start one new Codex chat. Read this latest section plus repo's merged Codex usage hard rules, inspect actual current main/PR heads, then select one smallest blocker. ChatGPT handles Jira, documentation, PR summaries, release coordination and user testing evidence. No duplicate audit or multiple parallel Codex sessions.

### Next physical Android checks (owner)

1. Game Hub: reload and confirm Favorites still selected; test multiple recent games order; landscape orientation and Android large text; TalkBack favorite state/focus.
2. Coastline: score retention is PASS; do not replay for fairness until new obstacle generator is deployed. Optionally verify rotate/resume.
3. Ferret: stop retesting the current live Dining Room dead button; wait for #159 corrected deployment. Then test chapter completion, persistence, replay and equipment trade-in progress.
4. Rink Putt: physical swipe/drag, orientation, finish a full round, save/reload, replay.
5. Cut the Cheese: continuous natural campaign, finish/retry/save/reload, report first blocking level.
6. Brick Blitz: phone controls, dialog focus return, lose/replay.
7. Grass Snake: swipe/edge wrap, eat bugs, collision/replay, total bugs score, XP after reload.
8. Retro Classics: Simon four distinct tones/mute; Memory Match, Cornhole and Minesweeper mobile/keyboard focus; check text scaling.
9. Portfolio: home -> Projects -> ClearLedger -> Game Hub -> Profile; confirm mobile navigation, ClearLedger device-only data notice, JSON import/export and ad empty-state behavior.

### Future game backlog

Jira GH-162 Solitaire (Klondike), GH-163 FreeCell, GH-164 non-wagering Plinko, GH-165 original SkiFree-style skiing/yeti chase. Future only, not part of current Codex usage window.


## December 12 single-Codex-thread reset addendum

**Current release coordination and exact PR heads:** [single-Codex reset handoff](./single-codex-reset-handoff-2026-12-12.md). This is the superseding operational handoff for the one-thread workflow. Historical inventory, scores and testing evidence above remain retained for traceability; do not treat them as fresh release approval. New draft candidates include Ferret #159, Coastline #166, Plinko #167/#169, Solitaire #171/#173, Rink #168, Grass Snake #170, Brick #172, Tic-Tac-Toe #174 and Cut the Cheese #175. Browser/emulated/seeded tests are distinct from physical Android and real hosted Auth acceptance. No gameplay PR or production SQL was merged or deployed as part of this documentation update.
