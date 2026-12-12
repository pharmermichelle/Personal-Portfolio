# Arcade catalog and game feature matrix

Source audit updated 2026-12-09 against the current `main` hub catalog. The `GAMES` array advertises **33 titles**: 14 modes of the shared Retro Classics page and 19 standalone games. Choose Your Adventure is now a Projects listing, not a Game Hub entry. All catalog routes exist in the checkout. Device support below records the hub's declared support. Gameplay, live rewards, cloud sync, and device behavior require runtime tests. “—” means a dedicated integration was not identified in this pass. All catalog entries use the shared player header.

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
