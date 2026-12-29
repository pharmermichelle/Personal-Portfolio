# Arcade catalog and game feature matrix

**Neon Dispatch** · `neon-dispatch` · Mobile and desktop. Match the incoming symbol before the junction. Wrong or late deliveries cost one of three lives and break the combo. Each consecutive delivery earns 10 more points up to 100. Belts accelerate every five deliveries to level 10. Personal bests stay on this browser, separate for guests and each account. Shared navigation and library history only. No cloud save, tracked time, XP, standings, unlocks or ad inventory.

> [December 11 release sprint](./december-11-infrastructure-release-sprint.md) contains current release sequencing and preview details. See the [release-readiness inventory](./release-readiness-2026-12-11.md) and [title verification grid](./score-save-verification-2026-12-11.md).

> [Evening infrastructure verification](./evening-infrastructure-sprint-2026-12-11.md) and the [platform completion matrix](./platform-completion-matrix-2026-12-11.md) record the latest shared work and release gates.

> See the [midday infrastructure sprint](./midday-infrastructure-sprint-2026-12-10.md) for the latest development heads, approval gates and phone checklist.

> See the [core infrastructure sprint](./core-infrastructure-sprint-2026-12-10.md) for owner acceptance, newer candidate heads and account/XP verification.

> December 10 evidence is in the [33-game tracker](./master-game-tracker-2026-12-09.md) and [executive handoff](./codex-handoff-2026-12-10.md). The public hub contains 33 active titles. The historical source audit below includes Choose Your Adventure, now listed under Projects.

Source audit of `f804a0a6`. The hub's `GAMES` array advertises 34 titles, including 14 modes of the shared Retro Classics page. All catalog routes exist in the checkout. Device support below records the hub's declared support. Gameplay, live rewards, cloud sync, and device behavior require runtime tests. “—” means a dedicated integration was not identified in this pass. All catalog entries use the shared player header.

## Retro Classics

The route is [minigame/retro-classics/index.html](../../minigame/retro-classics/index.html) with the query parameter shown below. All modes declare desktop and mobile support. The shell renders a rules summary and stores a device best for each mode. “Daily completion” means the normal client requests 2 XP per game for the first completion in each UTC day through `retro_classic_daily_xp`. A higher score does not trigger a second award on those modes.

| Game | `?game=` | Completion or score | Account progression |
| --- | --- | --- | --- |
| Simon Says | `simon` | Repeat growing sequences and continue after ten | On GH-76 branch: 2 XP at round ten plus 1 per new UTC-day record round through 40. |
| 2048 | `2048` | Merge tiles | Daily completion |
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
| Backyard Cornhole | `cornhole` | Toss, tournament and replay flows | Existing first-opponent net points and incremental 2/6/10 placement XP. Private daily/lifetime wins and confirmed daily/tournament XP through the Cornhole summary RPC. Guest recovery and tutorial remain available. |

## Standalone titles

Cloud indicates a game-specific `RetroSaveService` adapter in the normal entry point. Shared account activity and elapsed time through the header do not establish a game-specific completion or reward. The shared leaderboard is a separate integration and its production coverage is still unverified.

| Game | Route under `minigame/` | Devices | XP or rewards | Save or instruction evidence |
| --- | --- | --- | --- | --- |
| Brick Blitz | `brick-blitz/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Device progress and cloud |
| Neon Pong | `neon-pong/index.html` | Desktop, mobile | Per-match tiered XP via reward function | Device stats and cloud, controls and XP guide |
| Grass Snake | `grass-snake/index.html` | Desktop, mobile | Record and time milestones via reward function | Device records, account run handling |
| Claws vs. Paws | `claws-vs-paws/index.html` | Desktop, mobile | In-game coins and unlocks | Device progress and cloud, replayable tutorial |
| Cut the Cheese | `Cut-the-Cheese/index.html` | Desktop, mobile | Guarded level XP and cosmetic rewards | Device progress, inventory and cloud, first-level tutorial |
| Fallen Grid | `Tide-Tetris/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Cloud adapter — |
| Revive Nature | `Revive-nature/revive-index.html` | Desktop, mobile | — | Local ecosystem state, first-play tour |
| Rink Putt | `hockey_shooter/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Cloud adapter — |
| Hockey Gear Rush | `hockey-gear-rush/index.html` | Desktop, mobile | Rush levels 1–15 and wearables | Device progress, four-step first-play and replay tutorial |
| Survive 2026 | `survive-2026/index.html` | Desktop, mobile | — | In-page tutorial panel |
| Acorn Ascent | `acorn-ascent/index.html` | Desktop, mobile | Verified branch clears and completion cosmetic | Device progress and cloud, free and optional rewarded hints |
| Bugged Out! | `bugged-out/index.html` | Desktop | — | — |
| Coastline Cruiser | `coastline-cruiser/cruiser.html` | Desktop, mobile | — | Device high scores |
| Lemon Pound Cake Double Take | `pound_cake/index.html` | Desktop, mobile | — | — |
| Wizard's Mana Forge | `clickgame.html` | Desktop, mobile | — | — |
| Whack-a-Bug | `whackgame.html` | Desktop, mobile | — | Guest high score and optional account save. Existing local score can be imported with confirmation. |
| Choose Your Adventure | `game.html` | Desktop, mobile | — | Discovered endings on device |
| Ferret Life (WIP) | `ferret-life/index.html` | Desktop, mobile (owner Android verified Dec 12) | No dedicated XP award identified in current `main.js`; shared XP header alone does not award game completion XP | Device checkpoint saves; owner Android passed tap/drag/HUD, deposits, equipment, chapter completion/reload/replay (5/5). Two rooms currently; more chapters, faster treasure spawning and visual polish backlog. |
| Inbox Hero | `inbox-hero.html` | Desktop, mobile | — | — |
| Community Garden | `community-garden.html` | Desktop, mobile | — | — |

The catalog excludes other checked-in projects. `arcade-floor.html` is a hub destination with the shared player header and a separate `arcade-lobby` activity ID. The literal HTML fallback “17 games” is stale. The rendering code replaces it with the actual count.

Survive 2026 retains a thumbnail path in catalog metadata that has no matching tracked file. The current tile renderer uses icons and does not read thumbnail metadata.

## Automated entry coverage

The catalog smoke suite opens all 34 entries in desktop Chromium and a Pixel 7 emulation. It checks each page and its shared arcade navigation, plus the selected mode on Classics routes. See [testing procedures](testing.md). Per-game mechanics and backend contracts require their own tests.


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


## December 12 single-Codex-thread reset addendum

**Current release coordination and exact PR heads:** [single-Codex reset handoff](./single-codex-reset-handoff-2026-12-12.md). This is the superseding operational handoff for the one-thread workflow. Historical inventory, scores and testing evidence above remain retained for traceability; do not treat them as fresh release approval. New draft candidates include Ferret #159, Coastline #166, Plinko #167/#169, Solitaire #171/#173, Rink #168, Grass Snake #170, Brick #172, Tic-Tac-Toe #174 and Cut the Cheese #175. Browser/emulated/seeded tests are distinct from physical Android and real hosted Auth acceptance. No gameplay PR or production SQL was merged or deployed as part of this documentation update.

## December 13 release reconciliation (ChatGPT coordination)

- Coastline Cruiser sprite alpha-mask collision polish: PR #184 merged to `main`, merge SHA `7254eb79e2708a048cafb1ce49a20634867b5fe1`. All three hosted PR-head checks passed. Physical Android and production behavior not independently verified.
- Grass Snake bugs-eaten score, device best and post-swipe touch-button fix: PR #170 merged to `main`, merge SHA `83d87f8d71f1e6724e3390de2f8b5e70f41057df`. All three hosted PR-head checks passed. Existing survival-based XP unchanged; live XP and physical Android not verified.
- Ferret Life Human Alert: PR #183 previously merged at `a7817aad1791abd9bc120fd682c2d330ea26c829`. Physical Android pending; XP PR #182 remains blocked and unmerged.
- Open Plinko dependency chain: standalone #167, integration #169 and reconciliation #177. Do not publish dependent branches before standalone verification and base reconciliation. Solitaire #171/#173 is another separate chain.
- Daycurrent PR #185 was merged separately at `f9cb109650bd2d776a2e1fd906ef3b2b9b0add98`; this is **not** a Game Hub deliverable and should not consume gaming Codex time. Live deployment not independently verified.
- Workflow: single Codex thread for scoped implementation and focused tests only; ChatGPT owns Jira, docs, PR/CI and release coordination. No production SQL or unapproved publication.

### December 13 Plinko Hub integration CI gate

PR #167 standalone merged at `47746083b9d2bab307c992154e421dc300e8f22a`. PR #169 integration retargeted to main, head `6a3eeae92ad1615d98e11417e8877dcb4a0a4d90`, remains **unmerged**. Codex reports Plinko uniquely registered among 34 games and four applicable targeted browser checks passed. Hosted Spotlight, Personal Library, Analytics and Arcade Performance passed, but **Retro arcade regression failed** (run `49144268243`): at 320px and 125% text, Plinko page scrollWidth is 323px (3px overflow); 319 other tests passed. Fix narrowly and rerun affected test before merge. Physical Android and publication of Hub integration pending; dependent #177 and Solitaire #171/#173 untouched.

### December 13 Plinko follow-up (PR #169)

PR #169 head `74726a0f0b28a593f57461d8e79ec5d06a3c2bf5` fixes Plinko's 320px/125%-text header overflow (323px to 320px) in `minigame/plinko/game.css`. Four hosted checks pass (Analytics, Personal Library, Spotlight, Performance). Retro arcade regression remains **red**, run `49169815407`: mobile `tests/browser/plinko.spec.js:15` waits 5,000ms for `.hit`, receives zero; prior legitimate simulated trajectory measured 5.05 seconds. Verify eventual landing, then narrowly adjust test wait if justified, without changing physics. **Not merged or deployed.** Solitaire #171 untouched pending green CI.

### December 14 Plinko Hub release reconciliation

Owner-approved PR #169 merged into `main` at `c2738c5f4cd5483ed5b6c3bc8d151e5c0fc42429` (final PR head `801b9b84b90ba403dd37febf5ee3c2ded6102b83`). All five hosted checks passed on the exact PR head; Plinko is uniquely registered among 34 catalog games. Earlier 320px enlarged-text overflow and landing-assertion CI failures are resolved. GitHub merge confirmed; **production deployment and physical Android acceptance remain unverified**. Next: standalone Solitaire #171, then reconcile integration #173/#177 without duplicates. No XP or database changes.
