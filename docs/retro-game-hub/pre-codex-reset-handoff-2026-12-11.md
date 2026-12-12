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

## Execution record

Owner-approved #149 merged from `c5f63eb561cd5bad6ccb2d9e2b5343aba5e062e8` as Markdown-only commit `9a3a4153138ebbfc7ff3b72078aa5e8a3e2b2444`. GitHub Pages completed its build. All 27 authorized predecessors closed with replacement comments and verified retained source branches. The inventory went from 45 to 17 after one merge and 27 closures.

The six #155 conflicts are resolved on `integration/classics-history-layout-20261211` at `70275c9c6f5c306f8f256ca48defe1a1c7cbb38e`. Thirty-one targeted gameplay checks passed after rerunning three cases affected by shared trace output, with one viewport-specific skip. Eight further Rink, Fallen Grid, Revive and Gear Rush save/history checks passed. Two synthetic Cornhole account-resume cases restored a server-shaped checkpoint on an empty device and after local storage was cleared. Hosted Auth remains unverified. No paid environment was created.

#151 passed its final performance workflow and all six hosted jobs at `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f`. Android acceptance and exact-head approval remain. If #126 publishes first, #151 needs the next unused version badge and reapproval. #158 source performance remains red. The isolated predecessor at `c0a011e2ef8643835b3d1472c1854038ae78275b` passed focused low-profile transfer and CLS for Simon, 2048 and Cornhole. Its full combined catalog gate remains separate.

For #147, record a named production recovery point or a verified encrypted logical backup and disposable restore. Use the recovered schema to confirm the live immediate unique key on `(user_id, source_key, source_ref)` and complete RPC/table grants and RLS. Approve installation of the existing migration package separately from reward activation and frontend release. [Production checklist](./december-11-infrastructure-release-sprint.md#production-xp-schema-only-approval-and-no-upgrade-backup)

## Final release preparation

#126, #153 and #151 retain their accepted hosted evidence and have no new owner authorization. Release #126 then #153 after separate physical results and exact-head approvals. Coastline passed all six hosted jobs at `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f`. A phone preview serves the exact game HTML, JavaScript and CSS with external services blocked. Canvas and touch controls passed at 320 pixels in emulation. If v1.1.0 goes first, Coastline needs the next unused badge and new approval. [Coastline phone preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/coastline-qa/minigame/coastline-cruiser/cruiser.html)

The combined startup catalog run reproduced five standalone CLS failures and cleared the original #158 Classics startup failure on the integrated theme path. At `8edde4cee1d393e85c203ec06fe27c370a44582a`, header space is reserved only on the five affected routes. Claws applies its existing mobile scaling earlier. All affected low and mid startup samples passed the unchanged budgets after the fix. Six focused gameplay and history checks passed. Physical and hosted Auth evidence remain separate. Supabase still lists no development branch. The private badge pilot now persists earned ownership and duplicate receipt protection in SQLite at `01ea403c8ed7bbe29d242b89f02013ff95ada022`. Six reward tests passed. Production rewards remain disabled.

GH-84 closed after live desktop and emulated-mobile Word Scramble checks. The open PR count is now 18 after Session 2 opened #159. No redundant PR was reopened.

| Open PRs | Next action |
| --- | --- |
| #126, #151, #153 | Physical acceptance, version check and exact-head approval |
| #146 | Combined performance and authorized hosted Auth test accounts |
| #147 | Owner recovery evidence, unique ledger key, grants and schema authorization |
| #148 | Hosted Auth proof before verified leaderboard integration |
| #152 | Decide eligibility and limits before mounting the disabled referral profile |
| #150, #154, #155, #159 | Scope parent QA, Survive art and progression separately. #159 needs its browser fix and Ferret save/history reconciliation with Session 2 |
| #158 | Carry forward the verified isolated theme resolution and get hosted performance on the eventual release head |
| #114, #85 | Compare remaining proof scope after #147 and retain earlier source work |
| #55, #42 | Decide Memory Match persistence and Snake scoring contracts with Session 2 |
| #43 | Keep Rink stroke proof separate from ordinary save/history |
| #39 | Compare unique audio changes against the live soundtrack implementation and finish physical audio acceptance |

Final catalog performance sampled all 33 routes on both gameplay profiles. The budget checker exited successfully and reported advisory timing/heap findings. Cut the Cheese already exceeded its low-profile frame target on #146. Tic-Tac-Toe's low-profile input warning did not reproduce in the focused rerun. Startup evidence combines the original full catalog with targeted low/mid reruns on the five changed routes. All retained startup samples meet the existing thresholds. GH-78 is Done after seeded live 2048 mechanics checks on desktop and emulated mobile. No production changes were published.

## December 12 hosted integration and profile

Draft [#160](https://github.com/pharmermichelle/Personal-Portfolio/pull/160) at `fb8a615bef5080134c661f04d29fcdd7eadf5476` completed all 11 hosted jobs with a clean merge comparison. The branch includes the integrated #158 themes and Session 2 gameplay through `581a8ffa979587611a8a31236d7e350d5d599202`. Later #155 evidence at `3e7f2d386e512a384be7af150f6483a459bff8ff` changes tests and docs, and both of its Cheese opening tests passed against #160. Current #159 overlaps Ferret HTML and JavaScript and remains separate. Hosted Auth, release sequence and exact-head approval remain open. No source release candidate moved.

[Arcade achievement preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/sampler-qa/retro-player-profile.html#arcade-achievement-heading) adds First Game, Arcade Sampler, and Arcade Explorer in the existing profile Badge Cabinet at `d3bb9611cfc17196b538088b1e987ac46dc3e67d`. The demo records isolated completions, shows accessible progress and persists badge ownership. The demo cap can be equipped and removed after Sampler. Ownership and equipment persisted across reload and stayed private to the demo session. The existing live cap unlock is unchanged. Personal Best and Level Up still need trusted scoring and level inputs. No production flag or reward was enabled.

GH-60 reached Done after live desktop and emulated-mobile guest play through all five Tic-Tac-Toe boards. There are 19 open PRs including the hosted integration draft. No releases were published during this sprint.

## December 12 production execution

Owner's low-risk frontend authorization applied to #126 and #153. Arcade v1.1.0 published from #126 at `6d5c83d1ce12a5f0375ded7cdff310196d1d0264` as Pages commit `fd35cebf3cef27fa0d169be0df94c4ad05c678e7`. Live browser smoke passed Favorites, recent-launch persistence and clearing, Spotlight launch, account dialog and 320px reflow. GH-157 and GH-158 are Done. [Live Game Hub](https://michellew.io/retro-game-hub.html)

Arcade v1.1.1 published layout #153 at `0524f72fa0d9a149b158f6583b32fb598a3ca1b8` as Pages commit `db77dee1fbcc3341b8db799282958f234d472236`. Eight hosted jobs and live 320/390px Simon checks passed. GH-159 is Done. Physical phone checks, assistive technology, display enlargement/rotation and real-ad behavior remain deferred. The targeted rollback is a revert of the culprit release commit. For the layout merge, revert against first parent and rebuild Pages. [Live Simon Says](https://michellew.io/minigame/retro-classics/index.html?game=simon)

Ferret #159 at `e9a0e2e704fec60d2515cd2babf82a1564353925` preserves the legacy Living Room goal progress and banked inventory. Eight targeted checks passed. Legacy later-room deposits have no reliable room attribution. Gameplay and save acceptance remain separate. Arcade Sampler's locked catalog and read-only Level Up progress are staged at `eb5544ec2b319c8bf8c5e1252aa932f5f61d36bb`. The same account ledger supplies level progress, and no grants or claims are exposed on the static profile. Demo ownership and wardrobe remain isolated. #146/#160 still require authorized hosted Auth accounts. The #147 schema, reward and publication gates remain unchanged.

Arcade v1.1.3 published the standalone Classics cabinet themes from #158 at `725c8f1e70da37ec493f6fac42819c72af4c5987` as Pages merge `44499cad3a5c17229ff17d41d90a26fee45f1ebe`. All eight hosted jobs passed. The live desktop and 320px smoke confirmed distinct Simon and Memory Match colors, available play controls and no overflow. Roll back the theme merge against its first parent to return to v1.1.1. [Live Memory Match](https://michellew.io/minigame/retro-classics/index.html?game=memory)

Coastline #151 is now staged at `c339c9a9bef5c5c81feb5e10d8d3aea8d72a54ad` with v1.1.4. Game assets match the previously verified candidate. New-head hosted CI and Android input/replay acceptance remain open. #160 reconciled the live theme HTML with its isolated history path at `ef2393b5d1a849de2cedb6ea79b3c417cab0d177` and passed 28 targeted checks. New-head CI is running and hosted Auth remains open. The sprint ended with 17 PRs open after three merges and Session 2's new #161.
