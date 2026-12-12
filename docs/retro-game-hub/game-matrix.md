# Arcade catalog and game feature matrix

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
| Cut the Cheese | `Cut-the-Cheese/index.html` | Desktop, mobile | Guarded level XP and cosmetic rewards | Level 2 reload and timeout retry verified. Seeded Level 200 finale, reload and replay verified. Continuous campaign open. Device inventory and cloud adapters exist. |
| Fallen Grid | `Tide-Tetris/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | Fresh ten-hole desktop course finished in 39 strokes via automated shot input and accelerated physics. Device best restored. Touch checks use seeded progression |
| Revive Nature | `Revive-nature/revive-index.html` | Desktop, mobile | — | Local ecosystem state, first-play tour |
| Rink Putt | `hockey_shooter/index.html` | Desktop, mobile | First clears via `RetroLevelXP` | All 30 generated sectors verified by automated input; device finale and replay verified |
| Hockey Gear Rush | `hockey-gear-rush/index.html` | Desktop, mobile | Rush levels 1–15 and wearables | Device progress, four-step first-play and replay tutorial |
| Survive 2026 | `survive-2026/index.html` | Desktop, mobile | — | In-page tutorial panel |
| Acorn Ascent | `acorn-ascent/index.html` | Desktop, mobile | Verified branch clears and completion cosmetic | Device progress and cloud, free and optional rewarded hints |
| Bugged Out! | `bugged-out/index.html` | Desktop | — | — |
| Coastline Cruiser | `coastline-cruiser/cruiser.html` | Desktop, mobile | — | Device high scores |
| Lemon Pound Cake Double Take | `pound_cake/index.html` | Desktop, mobile | — | — |
| Wizard's Mana Forge | `clickgame.html` | Desktop, mobile | — | — |
| Whack-a-Bug | `whackgame.html` | Desktop, mobile | — | Guest high score and optional account save. Existing local score can be imported with confirmation. |
| Choose Your Adventure | `game.html` | Desktop, mobile | — | Discovered endings on device |
| Ferret Life (WIP) | `ferret-life/index.html` | Desktop | — | Chapter 1 finale and replay verified in #159 with deterministic spawns. Catalog lists desktop WIP. |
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

## December 11 gameplay continuation

- Community Garden completes all tracked goals from a new device save, reloads the result and supports confirmed restart.
- Hockey Gear Rush completes the guide and all 15 rooms with final-room replay and persisted stars and bests. The authenticated first-clear receipt still needs an isolated environment.
- Revive Nature harvests all 100 ripe plots in a seeded-maturity fixture, grants the four biome finales once and restores progress. Natural care and purchase paths across the whole region are pending.
- Wizard's Mana Forge earns ten golems from zero, shows victory, restores it and starts over.

See the [executive handoff](./codex-handoff-2026-12-11.md) for exact release evidence and the counts used for the current QA review.

## Current campaign evidence

The December tracker covers 33 active routes. The older source-audit count above describes its own snapshot. Rink Putt has a ten-hole completion summary and a persisted best total. Fallen Grid requires three clears per sector and restores campaign completion. Whack-a-Bug has verified guest scoring, replay and local best. The [master QA tracker](./master-game-tracker-2026-12-10.md) records the fixture and account scope.
