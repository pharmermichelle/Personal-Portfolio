# Arcade catalog and game feature matrix

Source audit updated 2026-12-09 against the current `main` hub catalog. The `GAMES` array advertises **33 titles**: 14 modes of the shared Retro Classics page and 19 standalone games. Choose Your Adventure is now a Projects listing, not a Game Hub entry. All catalog routes exist in the checkout. Device support below records the hub's declared support. Gameplay, live rewards, cloud sync, and device behavior require runtime tests. “—” means a dedicated integration was not identified in this pass. All catalog entries use the shared player header.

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

- Draft [PR #122](https://github.com/pharmermichelle/Personal-Portfolio/pull/122) implements device-best history for the 14 Classics modes. CI passed at `c1499ad49286ced653d70620ec30820697fdb9b2`; this is not a production-release assertion.
- Draft [PR #123](https://github.com/pharmermichelle/Personal-Portfolio/pull/123) implements account-best history; CI passed at `4b02e9f200aaff6b63d73ed210fac3bcf37c4365`. The server score-recording path still requires separately verified production evidence before Global Best can be advertised.
- **Global Best is not verified:** existing leaderboard XP entries are not equivalent to replay-verified competitive scores. Do not label XP leaderboards as verified game scores or fabricate a #1 score from empty data.
- Per-game OpenArt artwork completion, sound, tutorial, live XP ledger and cross-device restore remain **unverified** unless individually evidenced. A checked-in code path or passing load smoke is not proof of live behavior.
