# Retro Game Hub — single-Codex-thread handoff (December 12, 2026)

Status: **documentation and release coordination only; no deployment, merge, or production SQL approval.** Owner reset Codex usage and will operate **one Codex chat** going forward. ChatGPT owns Jira, documentation, CI/PR checks and release tracking; Codex owns implementation, debugging and targeted browser tests.

## Evidence boundaries

This handoff reconciles user-pasted reports from three Codex chats with GitHub PR metadata and exact-head CI checked in ChatGPT. The **final outputs** of the last three pre-reset assignments (Chat 1 dry-merge planning, Chat 2 Rink/Brick pointer reliability, Chat 3 Plinko/Solitaire heap investigation) were **not provided**. Do not claim those assignments completed, nor repeat them automatically. First check whether they produced new branches/PRs, using GitHub evidence. Prior source docs are dated snapshots and may describe older heads.

## Verified draft release inventory (no merges or deployments)

| PR | Head SHA | Work | Gates |
|---|---|---|---|
| #159 | e5cc7f4507cde4c3f6aebd16ba0e0eef475a7e10 | Ferret Life finale, per-room deposits, reachable pickups, old-save handling, v1.1.5 visible/accessibility badge | Hosted CI green; real Android corrected-game acceptance and final exact-head approval outstanding |
| #166 | 066efbabff8f041a19742fbca8208eb2cc666405 | Coastline Cruiser reachable traffic/scenery, local-score labeling, v1.1.6 | Hosted CI green; after #159 reconcile version badge and rerun CI; corrected gameplay Android acceptance outstanding |
| #160 | ac3f39f879db0af1663b817d1f5a55ce1b3a1afa | Combined Arcade frontend and account/device history integration; Ferret unlock regression tests | 11/11 hosted jobs green. **Not** genuine hosted Auth/cloud restore acceptance. Exact-head isolated preview and two disposable QA accounts needed. No production SQL |
| #167 | 5e1a7bb44b277e26529b5515f5fddb588967dab4 | Plinko standalone, 7 zones, 5 rounds, local best, analytics | Hosted CI green; Android acceptance and approval |
| #169 | 70e59ca3394864f5c15d913f287f497bbd07fddb | Plinko Hub catalog/search/launch and performance budgets | Hosted CI green; depends on #167, retarget/reconcile after #167 merges. Nonblocking heap-growth diagnostic requires assessment |
| #171 | 158941143ba48dd482b0ff076eed05cd5a995027 | Klondike Solitaire standalone, hints, undo, replay, keyboard/mobile; session-only progress | Hosted CI green; Android acceptance and approval |
| #173 | 5d2d76f85306376036e5e2f4bee52ad45ab8ebb6 | Solitaire Hub registration/search/launch/performance budgets | Hosted CI green; depends on #171, retarget/reconcile after standalone merge |
| #168 | 434d2069cba50bc5539fb970d188fbfa3f76518c | Rink Putt compact shot controls, drag-to-fire, touch/rotation fit | Hosted CI green; Android rotation, drag, exit-scroll test |
| #170 | a34eb4602652cba5d6ac7515b4661d4efa4ba36f | Grass Snake run score and personal best = bugs eaten; XP survival logic unchanged | Hosted CI green; Android swipe, replay, reload |
| #172 | 5e78b88da76922639104f4e529dc8c98ade368c5 | Brick Blitz quick flick between physics frames | Hosted CI green; Android quick flick/long drag |
| #174 | d92cb61ae216caac2c89f7d617bf74e66cdb3485 | Tic-Tac-Toe keyboard focus after moves/board transitions | Hosted CI green; device/accessibility acceptance |
| #175 | db3ec013f90d8a209cf2430eb3022f2cfe6b2c27 | Cut the Cheese level-200 finale, legacy level-201 recovery, drag-then-FIRE touch | Hosted CI green; deterministic generated-board campaign test is **not** unseeded/natural or physical Android proof |

Heads above were verified as draft, open and mergeable on December 12. Exact-head CI was verified green for these in this conversation. **Recheck each head, base, conflicts and CI before acting**; mergeability at one snapshot does not guarantee clean sequential integration.

## Critical dependencies and release order

1. Independent candidates #159 (v1.1.5) and then #166 (v1.1.6) have a shared version-badge conflict. Reconcile the badge, its accessible label, and run exact-head CI after each change. No release without physical/owner acceptance.
2. Plinko: standalone #167 **before** catalog #169; retarget #169 to main and reconcile catalog counts/version and CI.
3. Solitaire: standalone #171 **before** catalog #173; retarget #173 to main and reconcile catalog counts/version and CI.
4. Other isolated gameplay/accessibility fixes (#168, #170, #172, #174, #175) can be scheduled individually after dependency/conflict checks and physical acceptance. Do not batch untested branches into one giant release.
5. #160 requires an exact-head isolated preview and real two-account hosted Auth/cloud-save QA. Existing synthetic tests do not prove account restore or isolation. Test account A/B, logout, clean browser restore and device-local Ferret unlock staying local. Do not create paid Supabase branches or expose credentials.
6. #147/GH-154 production XP SQL remains **strictly separate**. Require named recoverable production backup and independently tested restore, live schema/grants/ledger unique-key checks, RLS, signed-in receipts, rollback, and separate explicit approval of schema, reward activation and exact publication head. No production SQL writes from this handoff.

## Android owner checklist (candidate-specific; do not mistake current live for unreleased PRs)

- Ferret: old-save migration; Dining Room finale, reload, continue exploring, replay; equipment spending does not decrement deposited room progress; reachable treasure.
- Coastline: rapid traffic/scenery fairness, touch steer, crash, initials, replay centered/zero, score survives reload.
- Rink: enter play, rotate, choose shot, drag/release, no scroll/zoom, exit restores scroll.
- Grass Snake: edge wrap, eat bugs, end, replay resets score, reload retains best single-run bug count; XP remains as before.
- Brick Blitz: quick flick and long drag, no page movement; dialogs/replay.
- Cut the Cheese: aim drag then immediate FIRE, one shot/no scroll; level unlock after reload; level-200 finale/replay retains equipment.
- Plinko: drop, scoring zones, five rounds, replay, mute, local best persistence, mobile controls.
- Solitaire: deal, drag/tap, hint/undo, win/replay, keyboard and phone viewport; session-only progress intentionally not persisted.
- Tic-Tac-Toe: keyboard focus through five-board play and replay; TalkBack where feasible.
- Hub/portfolio: Favorites reload, recent clear/reload, Spotlight, TalkBack, large font, Projects/ClearLedger privacy notice and JSON import/export, mobile navigation.

## Operating rules

- **One Codex chat only.** No parallel Codex sessions. First task: select the smallest **release-blocking implementation** requiring code/tests, not another comprehensive audit.
- ChatGPT handles Jira comments/status, documentation, handoff, exact-head CI review and release coordination. Codex does not spend usage on these.
- One PR/one bounded change at a time, focused tests, no repeated full suites, no speculative refactors, no new games while backlog is release-blocked.
- Do not merge, deploy, publish, or modify SQL without the appropriate owner approval and exact-head checks. No paid infrastructure.
- Report PR, full SHA, changed files, exact tests, CI, physical QA steps and blockers. Stop at the next actionable handoff.

## Immediate next action

Reconcile any new PRs/heads created by the three final pre-reset assignments; then pick the smallest confirmed blocker in the first release candidate. If only physical acceptance remains, **do not burn Codex usage**: provide the owner a testable exact-head preview or a concise blocker, and return the release decision to ChatGPT. Do not conflate green CI with live acceptance.


## December 12 evening — single-thread release update

- **Ferret Life #159** merged at `bbff713f3fe7f3789a401e094662216d89aa2bea` (v1.1.5). Owner requested tap-to-move, drag-to-steer, and external HUD before further acceptance.
- **Coastline Cruiser #166** merged at `1baef58378a2f8d4708c2c47cc45543d07beaa0a` (v1.1.6). Fairness randomizer uses reachable paths across consecutive waves, reaction allowance, scaled collision bounds; owner reports live gameplay worked great. **New visual-only follow-up:** scroll boardwalk texture seamlessly and anchor trash cans/fixtures to scrolling boardwalk; preserve physics, randomizer and art.
- Two parallel Codex responses produced duplicate Ferret implementations: **#178** `0188e84bfe279ad4de40549815f6155b0cccea2f` (4 files, dedicated `ferret-touch.spec.js`, 3/3 hosted CI) and **#179** `3c4db0baec767d34757fa4d988501eafd0087bc2` (5 files, chapter tests, Hub v1.2.0 badge, 5/5 hosted CI). **#179 merged** at `3809cd7171f6d35a7305e99079176381e8ca1234`; **#178 closed unmerged** to avoid duplicate implementation. The unique #178 touch-test coverage may be selectively reused later only if a concrete gap is identified.
- Ferret v1.2.0 production deployment and owner physical Android acceptance **not yet verified**; post-merge push checks initially in progress. Do not claim published until production confirms version.
- **#177** Plinko + Solitaire combined reconciliation `b018624e730bd7484922b08697f5e5b87e00d077` remains staged, with exact-head 5/5 CI previously verified; release dependencies #167 → #169 and #171 → #177 retarget/reconcile. Do not merge dependent integration out of order.
- **Only one Codex chat** going forward. Next bounded task: Coastline Cruiser boardwalk scrolling and fixture anchoring, no art or gameplay changes. ChatGPT maintains Jira/docs/CI/release coordination.


## Owner Android gameplay review — December 12

- Owner supplied Ferret Life and Coastline Cruiser Android gameplay recordings and reports both games play great. Ferret touch controls and HUD accepted; Coastline gameplay accepted. This is owner feedback, not exhaustive automated verification of every save/replay edge case.
- Ferret Life content backlog: more levels/rooms/chapters; treasure currently feels slow to populate. Current code `ITEM_SPAWN_INTERVAL = 750` update ticks and `MAX_ITEMS = 10`; investigate measured pacing before changing both. Room visuals need later polish but are not release-blocking.
- Ferret XP: `minigame/ferret-life/index.html` loads the shared `retro-arcade-header.js` which displays account XP, but `minigame/ferret-life/main.js` has no game-specific XP award/ledger call. Treat Ferret XP earnings as **not implemented/verified**, distinct from displaying global XP. Design milestone-based, deduplicated chapter rewards before implementation; do not award XP per unlimited treasure spawn.
- Coastline visual follow-up remains boardwalk texture/fixtures synchronized scrolling. Single Codex chat only; do not duplicate current work.
