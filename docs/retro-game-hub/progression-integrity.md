# GH-189 · XP and progression integrity

Based on main `8d67c5b` (v1.10.0). Candidate v1.10.1. GitHub search returned no matches before editing. Direct enumeration after opening #219 identified 28 earlier open PRs. All new evidence comes from isolated fixtures.

## Open PR coordination

Reviewed the 28 titles and file lists, then checked descriptions for relevant integrations. Results apply to main alone.

- Reconcile the Hub release label and Acorn script version with #218 (candidate v1.11.0). Check Hub shell changes in #212, #177, #163, #162 and #150 before merging.
- Preserve both sets of changes when resolving overlapping game HTML in #193, #161, #160, #155, #146 and #43. Check the shared reward client against #39 and browser mocks against #114 and #55.
- Keep pending proof, history and reward work in #193, #182, #148, #147, #114, #85, #55, #43 and #42 separate from current eligibility. GH-154 remains open. No other branch was integrated.

## Findings

- The shared reward client could return the pending start for a different level. It now waits and rechecks the account and level. A late response for a restored attempt could also delete a newer pending clear. Cleanup now checks the attempt ID. Both defects reproduced before the fix.
- In a synthetic account swap, an old completion waiting on a start could consume the new account’s attempt. The client now checks the session generation. The level adapter cancels old requests, shares in-flight completions and returns explicit guest outcomes.
- The checked-in activity constraint stopped at Brick Blitz. A later presence function accepts 14 Classics whose first visits failed the constraint. The proposed migration keeps every prior ID and adds those 14. The local regression reproduces the rejection on 2048, then exercises all 33 tracked IDs twice. It requires one visit per game and no XP change. No hosted schema was inspected or modified.
- 22 award routes produced positive ledger rows locally. Eleven games await verifiers and five have no account award path. No rules, timers, achievement criteria or past awards changed.

## Verification matrix

**P** passed the scoped check below. **F** failed. **F→P** reproduced on the baseline and passed locally with the fix. **—** unsupported for this feature. **?** unverified. History uses GH-189’s prior aggregate snapshot (Y = positive award seen, 0 = none), with no fresh production query.

- **XP** checks the real SQL award and ledger insert for a representative eligible case. **Replay** checks duplicate completion or resubmission against that ledger. Refresh coverage includes presence, restored claims and the saves indicated. These tests do not certify every possible refresh point or prove client-reported gameplay.
- **Result** checks a terminal or milestone result, score or puzzle solution in local gameplay tests or the Cornhole RPC simulation. Controlled fixtures include final-board and end-handler calls. The 11 daily routes each exercised the final scoring handler, a duplicate-credit reply and a best-score reload. Cornhole checks resume history after three throws and at tournament end. **Save** includes a device best, checkpoint, or account restore where exercised. FreeCell and Solitaire have no persistent deal save in these routes. A saved high score does not imply mid-run resume.
- **Trophy** checks the existing debut evidence rule against SQL receipts, including non-qualification for a first Coin run. Other mastery challenges require separate evidence. **HQ** checks account visit routing and profile row mapping. **Board** covers enabled per-game XP filters, with level and survival checks where applicable. All ledger credits count toward opt-in overall XP.
- **Sessions** checks guest navigation and signed-in header restoration on the catalog route, including presence dispatch where supported. **Hosted** covers the full browser-to-deployed-service flow and remains unverified by design. No live sign-ins or real player records were used.

| Game | Path and condition | History | XP | Result | Trophy | HQ | Board | Save | Sessions | Replay | Hosted |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Simon Says | Simon · round 10, then new daily rounds 11–40 | Y | P | P | P | F→P | — | P | P | P | ? |
| 2048 | Daily · terminal board | Y | P | P | P | F→P | — | P | P | P | ? |
| Minesweeper | Daily · board result | Y | P | P | P | F→P | — | P | P | P | ? |
| Word Scramble | Daily · five puzzles | Y | P | P | P | F→P | — | P | P | P | ? |
| Hangman | Daily · five puzzles | 0 | P | P | P | F→P | — | P | P | P | ? |
| Reaction Time | Daily · five attempts | 0 | P | P | P | F→P | — | P | P | P | ? |
| Five Dice Challenge | Daily · five categories | 0 | P | P | P | F→P | — | P | P | P | ? |
| Memory Match | Daily · eight pairs | Y | P | P | P | F→P | — | P | P | P | ? |
| Four in a Row | Daily · five boards | 0 | P | P | P | F→P | — | P | P | P | ? |
| Heads or Tails | Coin · ten flips, then daily best gains | Y | P | P | P | F→P | — | P | P | P | ? |
| FreeCell | Local · deal | 0 | — | P | — | — | — | — | P | — | ? |
| Snowbound Sprint | Local · ski run | 0 | — | P | — | — | — | P | P | — | ? |
| Solitaire | Local · deal | 0 | — | P | — | — | — | — | P | — | ? |
| Higher or Lower | Daily · ten guesses | 0 | P | P | P | F→P | — | P | P | P | ? |
| Rock Paper Scissors | Daily · ten throws | 0 | P | P | P | F→P | — | P | P | P | ? |
| Tic-Tac-Toe | Daily · five boards | Y | P | P | P | F→P | — | P | P | P | ? |
| Backyard Cornhole | Cornhole · fresh daily opponent points and placement | Y | P | P | P | F→P | — | P | P | P | ? |
| Brick Blitz | Timed · board 1–12, 12s | 0 | P | P | P | P | P | P | P | P | ? |
| Neon Pong | Pong · match to 7, score thresholds or rally PB | Y | P | P | P | P | P | P | P | P | ? |
| Grass Snake: Bug Hunt | Snake · new survival checkpoints | Y | P | P | — | P | P | P | P | P | ? |
| Claws vs. Paws: Castle Clash | Disabled · stage | 0 | — | P | — | P | — | P | P | — | ? |
| Cut the Cheese | Cheese · first level clears 1–200, 3s | Y | P | P | P | P | — | P | P | P | ? |
| Fallen Grid | Timed · sector 1–30, 8s | 0 | P | P | P | P | P | P | P | P | ? |
| Revive Nature | Disabled · harvest | 0 | — | P | — | P | — | P | P | — | ? |
| Rink Putt | Timed · hole 1–10, 6s | 0 | P | P | P | P | P | P | P | P | ? |
| Hockey Gear Rush | Timed · unassisted Rush 1–15, 6s | 0 | P | P | P | P | P | P | P | P | ? |
| Survive 2026 | Disabled · survival | 0 | — | P | — | P | — | P | P | — | ? |
| Acorn Ascent | Acorn · verified branch 1–10 | Y | P | P | P | P | — | P | P | P | ? |
| Bugged Out! | Disabled · waves | 0 | — | P | — | P | — | P | P | — | ? |
| Coastline Cruiser | Disabled · drive | 0 | — | P | — | P | — | P | P | — | ? |
| Lemon Pound Cake Double Take | Disabled · recipe | 0 | — | P | — | P | — | P | P | — | ? |
| Wizard's Mana Forge | Disabled · forge victory | 0 | — | P | — | P | — | P | P | — | ? |
| Whack‑a‑Bug | Disabled · score | 0 | — | P | — | P | — | P | P | — | ? |
| Ferret Life (WIP) | Disabled · chapter | 0 | — | P | — | P | — | P | P | — | ? |
| Inbox Hero | Disabled · inbox run | 0 | — | P | — | P | — | P | P | — | ? |
| Community Garden | Disabled · garden expansion | 0 | — | P | — | P | — | P | P | — | ? |
| Plinko | Local · five drops | 0 | — | P | — | — | — | P | P | — | ? |
| Neon Dispatch | Local · dispatch run | 0 | — | P | — | — | — | P | P | — | ? |

## Award paths and limits

| Path | Client and server evidence |
|---|---|
| Daily | Classics `completeReward` calls `retro_classic_daily_xp`. First completed session per game per UTC day, at least 10 seconds, 2 XP. The server checks time and identity, not the final score. |
| Coin | `retro_coin_daily_xp` records ten ordered flips, a ten-second minimum and subsequent same-day best improvements. Tested base credit and duplicate completion. |
| Simon | `retro_simon_progress` prepares and checks sequences. Tested through round 11 and resubmission. |
| Cornhole | `cornhole_xp_start` and `cornhole_xp_throw` record eligible points and placement. The local CPU fixture misses, allowing deterministic checks of all five stages and duplicate throws. |
| Timed | `RetroLevelXP` → `RetroRewards` → `claim_catalog_level`. First clear per account and level. Tested too early, valid, reused attempt and fresh replay. The SQL tests age fixture timestamps. The browser checks send synthetic clears to a mock returning zero for replay. |
| Acorn / Cheese | `RetroRewards` calls the reward edge, which uses `claim_verified_level` or `claim_cheese_level`. Tested first-level receipts and spent attempts. Acorn proof tests cover ten solutions and malformed inputs separately. |
| Pong / Snake | `claim_pong_match` requires a completed match and time gate. `claim_snake_checkpoint` awards new ten-second milestones from 10 seconds initially, then at least 60 and above the previous best. Tested a 3–7 result and a ten-second final run. |
| Disabled / Local | The former have disabled rules. The latter have no current award integration. Both reject daily and timed fallback requests. Device progress remains separate. |

## Reproduction and open work

Use Node 24, `npm ci`, then `npm run test:progression`. The SQL fixture uses in-memory PGlite with selected migration definitions, synthetic auth and local dependencies. For the browser tests use `npm run test:browser -- --project=desktop --workers=1 catalog-account timed-receipts device-results` with Chromium installed. The shared fixture blocks external requests and WebSockets. Keep ad delivery and real accounts out of automation.

- Check hosted schema drift before considering the activity migration. Its local reproduction establishes a migration-history defect only. Approval and deployment are separate.
- Retain GH-154 for Inbox Hero and Lemon Pound Cake. Neither has a verified reward path. Long offline periods, multiple concurrent tabs and full playthroughs on physical devices remain outside these fixtures.
- The reward client still stores one pending receipt per account and game. Multiple offline clears can replace that slot. A durable queue would need a separate storage and expiry design.
- No physical Android, deployed edge, hosted policy, or live leaderboard acceptance. No conclusion about why GH-189 saw zero historical awards for the four timed games.

## Test results

- `npm run test:progression` passed 9 client and 26 SQL suite assertions/tests (25 subtests and their parent). The migration runs only in memory.
- Desktop Chromium passed 179 existing cases across runs. The initial selection had 154 passes, 24 profile skips, 20 failures and 5 not run. Timing pressure and two Playwright installations affected that run. The serial locked-install rerun passed all 25 outstanding cases and five new cases, with two mobile-only skips. The initial selection excluded analytics, Daycurrent and audio-panel specs.
- All 18 added desktop cases passed across targeted runs (7 catalog/account, 7 device and 4 timed). Pixel 7 emulation passed 7 checks (4 timed, HQ activity and 2 profile totals). Physical Android remains unverified.
- Clubhouse directory and exact-route launches, traditional library browsing and favorites, Trophy Room evidence and session isolation, HQ navigation and ledger pagination passed. Additional local checks passed for Acorn proofs, save authentication, Inbox checkpoints, personal library, FreeCell, Snowbound, Solitaire and artwork.
