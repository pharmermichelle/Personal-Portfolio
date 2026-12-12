# Arcade catalog and game feature matrix

> [December 11 release sprint](./december-11-infrastructure-release-sprint.md) contains current release sequencing and preview details. See the [release-readiness inventory](./release-readiness-2026-12-11.md) and [title verification grid](./score-save-verification-2026-12-11.md).

> [Evening infrastructure verification](./evening-infrastructure-sprint-2026-12-11.md) and the [platform completion matrix](./platform-completion-matrix-2026-12-11.md) record the latest shared work and release gates.

> See the [midday infrastructure sprint](./midday-infrastructure-sprint-2026-12-10.md) for the latest development heads, approval gates and phone checklist.

> See the [core infrastructure sprint](./core-infrastructure-sprint-2026-12-10.md) for owner acceptance, newer candidate heads and account/XP verification.

> December 10 evidence is in the [33-game tracker](./master-game-tracker-2026-12-09.md) and [executive handoff](./codex-handoff-2026-12-10.md). The public hub contains **33 titles** (14 modes and 19 standalone games). The historical source audit below includes Choose Your Adventure, now listed under Projects.

Source audit of `f804a0a6`. The hub's `GAMES` array advertises 34 titles, including 14 modes of the shared Retro Classics page. All catalog routes exist in the checkout. Device support below records the hub's declared support. Gameplay, live rewards, cloud sync, and device behavior require runtime tests. “—” means a dedicated integration was not identified in this pass. All catalog entries use the shared player header.

## Retro Classics

The route is [minigame/retro-classics/index.html](../../minigame/retro-classics/index.html) with the query parameter shown below. All modes declare desktop and mobile support. The shell renders a rules summary and stores a device best for each mode. “Daily completion” means the normal client requests 2 XP per game for the first completion in each UTC day through `retro_classic_daily_xp`. A higher score does not trigger a second award on those modes.

| Game | `?game=` | Completion or score | Account progression |
| --- | --- | --- | --- |
| Simon Says | `simon` | Repeat growing sequences and continue after ten | On GH-76 branch: 2 XP at round ten plus 1 per new UTC-day record round through 40. |
| 2048 | `2048` | Fresh-board 2048 win in both Chromium profiles with automated legal moves | Daily completion |
| Minesweeper | `mines` | Clear safe cells | Daily completion |
| Word Scramble | `scramble` | Unscramble five words | Daily completion |
| Hangman | `hangman` | Guess the hidden word | Daily completion |
| Reaction Time | `reaction` | Five reaction attempts | Daily completion |
| Five Dice Challenge | `dice` | Fill five categories | Daily completion |
| Memory Match | `memory` | Match eight pairs | Daily completion |
| Four in a Row | `four` | Connect four against the computer | Daily completion |
| Heads or Tails | `coin` | Ten server-mediated guesses for signed-in runs | `retro_coin_daily_xp` awards first-completion XP and daily improvement points |
| Higher or Lower | `cards` | Predict the next card | Daily completion |
| Rock Paper Scissors | `rps` | Ten computer matches | Daily completion |
| Tic-Tac-Toe | `ttt` | Five boards against the computer | Daily completion |
| Backyard Cornhole | `cornhole` | Desktop and emulated-touch guest championship, elimination, reload and restart. Four-step guide includes keyboard and touch timing. | Existing first-opponent net points and incremental 2/6/10 placement XP. Private daily/lifetime wins and confirmed daily/tournament XP through the Cornhole summary RPC. Guest recovery and tutorial remain available. |

## Standalone titles

Cloud indicates a game-specific `RetroSaveService` adapter in the normal entry point. Shared account activity and elapsed time through the header do not establish a game-specific completion or reward. The shared leaderboard is a separate integration and its production coverage is still unverified.

| Game | Route under `minigame/` | Devices | XP or rewards | Save or instruction evidence |
| --- | --- | --- | --- | --- |
| Brick Blitz | `brick-blitz/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Device progress and cloud |
| Neon Pong | `neon-pong/index.html` | Desktop, mobile | Per-match tiered XP via reward function | Device stats and cloud, controls and XP guide |
| Grass Snake | `grass-snake/index.html` | Desktop, mobile | Record and time milestones via reward function | Device records, account run handling |
| Claws vs. Paws | `claws-vs-paws/index.html` | Desktop, mobile | In-game coins and unlocks | Starter victory, reward-free replay and natural loss/retry verified. Device reload verified; live cloud restore pending. |
| Cut the Cheese | `Cut-the-Cheese/index.html` | Desktop, mobile | Guarded level XP and cosmetic rewards | Device progress, inventory and cloud, first-level tutorial |
| Fallen Grid | `Tide-Tetris/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Cloud adapter — |
| Revive Nature | `Revive-nature/revive-index.html` | Desktop, mobile | — | Local ecosystem state, first-play tour |
| Rink Putt | `hockey_shooter/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Cloud adapter — |
| Hockey Gear Rush | `hockey-gear-rush/index.html` | Desktop, mobile | Rush levels 1–15 and wearables | Device progress, four-step first-play and replay tutorial |
| Survive 2026 | `survive-2026/index.html` | Desktop, mobile | — | In-page tutorial panel |
| Acorn Ascent | `acorn-ascent/index.html` | Desktop, mobile | Verified branch clears and completion cosmetic | Device progress and cloud, free and optional rewarded hints |
| Bugged Out! | `bugged-out/index.html` | Desktop | — | — |
| Coastline Cruiser | `coastline-cruiser/cruiser.html` | Desktop, mobile | — | Device high scores |
| Lemon Pound Cake Double Take | `pound_cake/index.html` | Desktop, mobile | Draft PR #120 adds XP; not yet production-verified | Draft restart regression; save behavior requires live verification |
| Wizard's Mana Forge | `clickgame.html` | Desktop, mobile | — | — |
| Whack-a-Bug | `whackgame.html` | Desktop, mobile | — | Guest high score and optional account save. Existing local score can be imported with confirmation. |
| Ferret Life (WIP) | `ferret-life/index.html` | Desktop | — | Catalog labels this a work in progress |
| Inbox Hero | `inbox-hero.html` | Desktop, mobile | Draft PR #119 adds XP; not yet production-verified | Account and device save behavior requires live verification |
| Community Garden | `community-garden.html` | Desktop, mobile | — | — |

The catalog excludes other checked-in projects. `arcade-floor.html` is a hub destination with the shared player header and a separate `arcade-lobby` activity ID. The literal HTML fallback “17 games” is stale. The rendering code replaces it with the actual count.

Survive 2026 retains a thumbnail path in catalog metadata that has no matching tracked file. The current tile renderer uses icons and does not read thumbnail metadata.

## Automated entry coverage

The catalog smoke suite is intended to open all 33 entries in desktop Chromium and a Pixel 7 emulation. It checks each page and its shared arcade navigation, plus the selected mode on Classics routes. See [testing procedures](testing.md). Per-game mechanics and backend contracts require their own tests.


## Functional browser coverage

Playwright exercises Memory Match completion, replay and device bests, 2048 keyboard and touch merges and device bests, Simon Says sequence growth and failure, Reaction Time early taps and completion, and Rock Paper Scissors ties, wins and replay. The existing Heads or Tails browser case exercises completion and client reward presentation. Start with these specs when extending functional coverage to the remaining entries.

Minesweeper now has a browser regression for first-click safety, flag mode and restart. Word Scramble covers keyboard submission, feedback, completing all five rounds and replay.

Higher or Lower checks a ten-guess run, best score and replay. Tic-Tac-Toe exercises winning and restarting a five-board series. Five Dice Challenge covers held dice, one award per category, round completion and restart.

## December 9 release-candidate reconciliation (15:00 ET)

This section supersedes older branch/head references above for **candidate status only**; retain the historical audit detail. All changes remain **draft** and no hosted SQL, merge, or publication was performed.

| Workstream | Draft PR | Exact candidate head | Evidence and limit |
| --- | --- | --- | --- |
| All 33 device histories and account-only profile readout | [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) | `dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b` | 7/7 exact-head CI green. No live gameplay or production release verification. |
| Inbox/Cake proof + device-history integration | [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) | `1ee7083049372ed134a5c2ff45433ecb481efc3e` | 6/6 exact-head CI green, including isolated PostgreSQL reward-rule and Cake recovery tests. Based on #146 head; separate backend approval and signed-in QA required. |
| Global Best verifier design and offline pilot | [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) | `8bea83add5b167ac63ef9a3e01313b7b92cabdbb` | Pure Tic-Tac-Toe replay verifier, 33/33 candidate eligibility inventory. Seven synthetic cases pass local JS execution; fresh exact-head hosted CI must be rechecked. No global score service or verified public rankings. |
| Verified-score design only | [#128](https://github.com/pharmermichelle/Personal-Portfolio/pull/128) | `64c56f135aa37020c4e0efff2dcb49d1194c11b3` | Its proposal is incorporated into #148; do not merge both without duplicate-document reconciliation. |

**Important:** A green automated workflow verifies its own test scope, not 33 real game completions, live XP, restore across devices, OpenArt completeness, accessibility, or public deployment. Account history, local history, verified XP and independently verified Global Best are four different concepts. The 33-game catalog inventory in #148 is exact; it is a **proposed verification classification**, not proof of production support.

**Codex Dec 10 priorities:** (1) recheck exact PR heads, base ancestry, conflicts and required workflows; (2) review #146 as independent, no-SQL candidate; (3) review #147 Cake network recovery and security, confirm actual recoverable backup and request separate SQL approval before any hosted change; (4) verify live signed-in/guest/mobile receipts without claiming server XP from device-only play; (5) continue #148 with server-owned random transcript/nonce and private authenticated attempt model in disposable tests only; (6) complete GH-156 per-game evidence for XP, save/restore, art, sound, tutorials, performance and deployment. Never assume CI or a local best establishes a verified Global Best.

## December 9, 16:00 ET cutoff update

Final pre-cutoff exact-head CI: #146 `dcbc5099` 7/7 success; #147 `1ee70830` 6/6 success; #148 `8bea83ad` 2/2 success. #149 documentation-only head changed during cutoff reconciliation and has no required workflows evidenced. All remain open drafts, not production. The 33 IDs were checked against `retro-game-hub.html` at main and are recorded in [the dated master tracker](./master-game-tracker-2026-12-09.md). The tracker deliberately leaves unknown art, sound, tutorial, per-game real gameplay, cross-device save, and live XP fields unverified. #147 remains stacked on #146 but is not a prerequisite for independent #146 release. See [Codex handoff](./codex-handoff-2026-12-10.md).


## December 9 evening interim checkpoint (not midnight cutoff)

The historical 34-game audit above is retained for traceability; the current catalog is **33 titles (14 Classics and 19 standalone)**. Choose Your Adventure is Projects-only.
| Candidate | Exact head | Base / evidence as last observed |
|---|---|---|
| [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) | `e60347372990e6261364f9f7e6bf76cf7ffb4cd0` | main; latest account-score history workflow [48406797234](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406797234) success, 6 other workflows queued/running when checked; previous catalog test [48406386266](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406386266) passed at be863b4. |
| [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) | `7bdb33acd7fd85da3eb024c795b442ea3e35baf3` | base branch #146; PR metadata still reports older base dcbc5099, mergeability fluctuated during updates. 5/6 success, performance pending. Cake regression [48405834887](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834887) and disposable PostgreSQL [48405834975](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834975) passed. Reconcile against actual latest #146 before relying on integrated result. |
| [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) | `22c58bca065dafd479c49b4f185b8404a7c053ce` | main; documentation-only successor to code/test head c83a0cad2df700d8e029ac8a02480a71e2c539eb, verifier [48406261225](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406261225) passed on code/test head; new head has no returned workflows at check. Offline only. |
| [#126](https://github.com/pharmermichelle/Personal-Portfolio/pull/126) | `db9a8909b2541a25f8a37715a0c322ddc906a30f` | main; personal library, spotlight and analytics workflows passed; arcade browser [48406716995](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406716995) and performance pending. Overlaps #124/#125. |


New synthetic regression coverage: every game records/reloads a device result independently, stage keys are isolated, retries do not duplicate results, transient read errors do not overwrite existing records, and malformed account score fields do not become verified zero. Cake restart transport/auth guard and offline Tic-Tac-Toe attempt model are separate candidates. See [dated tracker](./master-game-tracker-2026-12-09.md) for per-game unknowns and [handoff](./codex-handoff-2026-12-10.md) for exact next steps. No public verified score or new live XP, cloud restore, OpenArt, tutorial or physical device claims.

## December 9 evening — continuation checkpoint (not midnight)

- #146 `b0506e3dad28ac421e21391d32e9329248e8da40`: previous head e6034737 failed performance (Simon 175008 vs 175000 bytes; low-profile CLS >0.1 in Classics plus Claws/Cheese/Rink/Acorn). Reduced Classics startup overhead by deferring history and preserving original completion timestamps; CSS formatting compaction, no changed performance budgets. [History CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951529) passed; [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951609) and arcade regression running at observation. Do not mark CLS fixed until verified.
- #147 `0d48c2b8ca614ca9630c8a7425d94753cfa8c218`: Cake checks account after successful proof receipt, rejects stale or anonymous account before applying receipt. [Restart regression](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417059019) passed. No SQL changes. Exact-head other workflows pending. Compare current #146 vs #147: 9 base-only / 34 proof-only commits, common ancestor dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b, no intersecting changed paths. Need current-base integrated testing; no merge or force-push performed.
- #148 `e94c04e382521f2b5acc0dd95fa9c242eec321e3`: added process-lifetime bounded nonce tombstones, rejects backward/invalid clock, invalid limits and entropy failures, tested mixed outcomes. [Verifier CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417217902) queued at observation. In-memory only; durable nonce history and transactions still needed. No production service.
- #126 `db9a8909b2541a25f8a37715a0c322ddc906a30f`: 5/5 exact-head workflows passed including [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406717045); ready for review only, no release approval inferred.

Jira GH-154/155/156/157/158 updated. No merges, publication, production SQL, migrations edited or paid resources. No change to per-game live XP/save/art/tutorial evidence from these synthetic tests.

## December 10 reconciliation pointer

Historical source matrix retained. For current 33-title QA, consult [Session 2 tracker](https://github.com/pharmermichelle/Personal-Portfolio/blob/19fb52fa1125d816edf5ffcd6c4dd71622e22e3b/docs/retro-game-hub/master-game-tracker-2026-12-10.md), [afternoon release and art reconciliation](./codex-evening-reconciliation-2026-12-10.md) and [art tracker](https://github.com/pharmermichelle/Personal-Portfolio/blob/art/asset-sprint-20261210-v9/docs/retro-game-hub/art-sprint-2026-12-10/master-artwork-tracker.md). Do not promote candidate implementation or mocked receipts to production evidence. The current catalog remains 33 titles; Choose Your Adventure excluded from catalog, portfolio disposition pending separate verification.

[December 11 consolidation and verification](./december-11-infrastructure-release-sprint.md#december-11-consolidation) · [Mobile owner acceptance](./owner-acceptance-2026-12-11.md).

- **Proof QA, December 11 continuation**. Cake restored-win startup was corrected on the XP integration branch. Cake and Inbox passed isolated guest browser runs. The exact-head and scope record distinguishes these runs from live account evidence. [Continuation evidence](./pre-codex-reset-handoff-2026-12-11.md#continuation-after-reset)

## Score history and verification status (2026-12-09)

The cumulative device-history candidate is based on #145 at `fdebdc33ce619b8e06f1cf3586912b737240067e`. All 33 active game IDs are implemented in this draft, not published. Earlier individual CI results are not a substitute for this candidate's exact-head regression and performance checks. Device history is browser-local, not an account score or a server-verified competitive result. Historical undated bests stay separate. Account history reads only the signed-in owner's verified game_scores rows; it does not synthesize missing rows.

| Standalone game | Draft | Device record metric |
| --- | --- | --- |
| Coastline Cruiser | #130 | Terminal score, highest first |
| Survive 2026 | #130 | Terminal score, highest first |
| Grass Snake | #131 | Completed survival seconds, highest first |
| Neon Pong | #131 | Completed match best rally, highest first |
| Bugged Out! | #132 | Terminal garden-defense points, highest first |
| Fallen Grid | #133 | Terminal campaign points, highest first |
| Brick Blitz | #133 | Individual successful level-clear points, highest first |
| Rink Putt | #134 | Fewest strokes per hole |
| Hockey Gear Rush | #135 | Fastest unassisted Rush time per room |
| Acorn Ascent | #136 | Fewest successful placements per hint-free branch |
| Cut the Cheese | #137 | Fewest shots per cleared level (1–200), tools allowed |
| Claws vs. Paws | #138 | Fastest victorious campaign/practice battle per level, bonus excluded |
| Wizard's Mana Forge | #139 | Fewest total mana collected at tenth golem purchase |
| Revive Nature | #140 corrected | New restoration milestones per biome (5/10/15/20/25) |
| Community Garden | #141 | Positive-action growth milestones (10/25/50/75/100) |
| Ferret Life (WIP) | #142 | Banked items at Living Room to Dining Room unlock only |
| Whack-a-Bug | #143 | Final points after a completed 20-second round |
| Inbox Hero | #144 | Final score at last-life transition |
| Lemon Pound Cake | #145 | Fewest uninterested passers at first 100% display victory |

All 14 Classics modes have bounded, dated device-best history via #122, including separate Simon and Cornhole terminal hooks. Shared profile and leaderboard navigation and private account score readout are integrated via #129. Stage and milestone history supports both ascending and descending metrics.

**Release boundaries:** #147 is the consolidated proof candidate for Whack, Inbox and Cake. No production SQL or XP activation is included in this history candidate. Global Best is not implemented as a verified competitive score; do not substitute XP or local scores. The separate hub features #126 and design-only #128 are not included here.

**Verification:** exact-head CI, full real-play completion and reload evidence per game, mobile/desktop behavior, account identity isolation, and public deployment verification remain required. Seeded, simulated, and hook-level tests are not equivalent to real gameplay. Per-game artwork, sound, tutorial, live XP ledger and cross-device restore remain unverified unless individually evidenced.

## December 11 gameplay continuation

- Community Garden completes all tracked goals from a new device save, reloads the result and supports confirmed restart.
- Hockey Gear Rush completes the guide and all 15 rooms with final-room replay and persisted stars and bests. The authenticated first-clear receipt still needs an isolated environment.
- Revive Nature harvests all 100 ripe plots in a seeded-maturity fixture, grants the four biome finales once and restores progress. Natural care and purchase paths across the whole region are pending.
- Wizard's Mana Forge earns ten golems from zero, shows victory, restores it and starts over.

See the [executive handoff](./codex-handoff-2026-12-11.md) for exact release evidence and the counts used for the current QA review.

## Current campaign evidence

The December tracker covers 33 active routes. The older source-audit count above describes its own snapshot. Rink Putt has a ten-hole completion summary and a persisted best total. Fallen Grid requires three clears per sector and restores campaign completion. Whack-a-Bug has verified guest scoring, replay and local best. The [master QA tracker](./master-game-tracker-2026-12-10.md) records the fixture and account scope.
