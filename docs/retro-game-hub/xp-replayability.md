# XP and replayability audit

Baseline `875e99a1`. See the [game matrix](game-matrix.md) for routes and device support and the [backend audit](backend-and-rewards.md) for the existing trust tiers. This review covers the 34 catalog entries. Existing account awards and local records are preserved. The rules in the last column are proposals unless explicitly marked implemented or verified.

All games share account navigation. Estimated focused-page time is recorded separately where enabled and confers no XP. Grass Snake uses verified survival checkpoints as its own progression input. The ledger drives account XP on the hub, shared header and profile through the paginated reader. Public leaderboards opt in and expose only supported metrics. Device bests stay local and confer no account XP.

## Classics

The common daily path awards a single 2 XP after an eligible run and server timing gate, with UTC reset. Its timing check has limited gameplay proof. Existing modes keep their guest bests and show the current result. Except where specified, they lack an authoritative daily best, cross-device all-time best, and per-run confirmed XP breakdown.

| Game | Existing XP and record | Replay rule and status |
| --- | --- | --- |
| Simon Says | 2 daily, 10 sequences, device best | 2 at ten, +1 per newly cleared round past ten to round 40. Continue at ten. Server sequence, daily and lifetime tracking, and confirmed XP UI in GH-76. |
| Heads or Tails | 2 daily at ten flips and +1 per daily record point | Preserve server flips and current formula. Shared confirmed record display in the Coin follow-up. Reward rules unchanged. |
| Higher or Lower | 2 daily, ten guesses | Preserve base reward, then +1 per new two-correct threshold using a server deck. Proposed. |
| Rock Paper Scissors | 2 daily, ten throws | Award +1 per two new wins above four using server opponents. Proposed. |
| Tic-Tac-Toe | 2 daily, five boards | Award newly achieved win milestones in the series. Avoid rewarding intentional draws or quick resets. Proposed. |
| Backyard Cornhole | First eligible daily matchup earns points. Incremental placement awards and lifetime wearables. | Existing XP unchanged. Account panel reports wins per tournament, UTC daily XP and confirmed tournament XP. Shows the next unattempted opponent and placement rules. Requires the Cornhole summary migration. |
| Five Dice Challenge | 2 daily, five categories | Award +1 per new 20-point threshold above 60, with a server-owned dice and category transcript. Proposed. |
| Memory Match | 2 daily, eight pairs | Reward new lower attempt bands only after completing all eight pairs on a server-issued board. Proposed. |
| Four in a Row | 2 daily | Reward new wins at each difficulty tier with server replay. Keep aborted boards ineligible. Proposed. |
| 2048 | 2 daily; device stores score | Award milestones at 256, 512, 1024 and 2048 on a replayable board. Proposed. |
| Minesweeper | 2 daily | Reward new complete-board difficulty or qualified speed bands, with first reveal and mine placement validated. Proposed. |
| Word Scramble | 2 daily, five words | Reward additional correct puzzles above the baseline using a server-issued word set. Proposed. |
| Hangman | 2 daily, five words | Reward new solved-word milestones with server validation. Keep failed attempts ineligible for improvement XP. Proposed. |
| Reaction Time | 2 daily, five attempts | Reward verified aggregate improvement bands with false starts excluded and a conservative timing floor. Proposed. |

## Standalone games

| Game | Existing XP and record | Replay rule and status |
| --- | --- | --- |
| Brick Blitz | First lifetime clear per level. Device and cloud progress. | Preserve first clears. Consider verified daily stage depth and bounded clean-clear bonuses. Proposed. |
| Neon Pong | Per completed match adds points thresholds, win, and lifetime rally improvement. | Preserve existing rewards pending telemetry. Consider bounded daily rally or opponent progression if same-opponent repetition dominates. Proposed. |
| Grass Snake | Server-timed lifetime 10-second checkpoints after initial gates. Device and account run records. | Draft implementation. A finished 30-second run establishes a UTC baseline. Later completed runs can earn +1 at newly reached 60/90/120-second tiers. Lifetime priority avoids paying the same tier twice. The existing proof validates elapsed time. Physics replay remains future work. |
| Claws vs. Paws | Local coins/unlocks, optional cloud save. No account XP path verified. | Gate daily rewards on server-validated stage completion. Proposed. |
| Cut the Cheese | One-time level XP and ten-level hat. Device and cloud progress. | Preserve first clears and cosmetic. Consider timed replay medals with server-attested completion. Proposed. |
| Fallen Grid | One-time XP per sector through 30. | Reward daily verified sectors or line milestones, excluding restarts. Proposed. |
| Revive Nature | Local ecosystem progress. No account XP path verified. | Reward restored-area milestones with server-verifiable objectives. Proposed. |
| Rink Putt | Timed first-clear XP through ten holes. | Reward lower stroke bands only after verified hole completion. Preserve level grants. Proposed. |
| Hockey Gear Rush | Timed first clears through 15 and gear at milestone levels. | Preserve gear and first clears. Consider qualified daily room streaks. Proposed. |
| Survive 2026 | No account XP path verified. | Introduce server-validated unassisted survival tiers. Proposed. |
| Acorn Ascent | Verified first-clear branch XP and completion badge/shirt. | Preserve first clears. Consider qualified route efficiency milestones without changing rewarded hints. Proposed. |
| Bugged Out! | No account XP path verified. | Validate wave completion before adding daily higher-wave bands. Proposed. |
| Coastline Cruiser | Local high score. No account XP path verified. | Reward verified distance bands, avoiding distance from idle or retries. Proposed. |
| Lemon Pound Cake Double Take | Local game progress. No account XP path verified. | Reward complete recipes and meaningful efficiency bands after verified completion. Proposed. |
| Wizard's Mana Forge | Local mana progression. No account XP path verified. | Reward verified milestones with idle and automation caps. Proposed. |
| Whack-a-Bug | Local and optional account save. No account XP. | Reward score bands from server-verifiable rounds. Keep existing saves separate from proof. Proposed. |
| Choose Your Adventure | Local discovered endings. No account XP path verified. | Reward distinct canonical endings and daily discovery milestones. Proposed. |
| Ferret Life | Work in progress. No account XP path verified. | Reward verified stash goals after stabilizing room transitions. Proposed. |
| Inbox Hero | No account XP path verified. | Reward unique verified resolution milestones. Proposed. |
| Community Garden | No account XP path verified. | Reward verified harvest or restoration milestones with daily limits. Proposed. |

## Initial economy model

These are design scenarios, not player telemetry. They assume fresh eligibility where applicable and no account-history imports. Whole rewards are approximate.

| Scenario | 5 min | 15 min | 30 min | 60 min | Interpretation |
| --- | ---: | ---: | ---: | ---: | --- |
| Typical daily Classic already eligible | 2 | 2 | 2 | 2 | Current participation plateaus after one round. |
| Heads or Tails begins at 5 then raises daily best to up to 8 | 2–3 | 2–4 | 2–5 | 2–5 | Record-based saturation already limits repetition. |
| Simon completes 10, then reaches 15, 18 and 22 | 2–7 | 7–10 | 10–14 | 14 | Starting skill and replay count dominate. The round-40 ceiling bounds daily XP at 32. |
| Eligible first clears at roughly one per minute, 4–8 XP each, ten remaining | 20–40 | 40–80 | 40–80 | 40–80 | Finite progression can outpace daily arcade modes for new accounts. |
| Repeatable eligible Pong matches at 3 min per match, 2–5 XP each | 2–5 | 10–25 | 20–50 | 40–100 | Measure average wins and opponents before tuning the existing rule. |

Review median and upper-percentile XP per active minute, replay rates, game variety, proof tier and XP concentration before approving each batch. A provisional balancing target is an optional second attempt with meaningful upside and a naturally tapering award curve. The existing level formula and historical ledger are unchanged.

## Batch gates

1. Confirm Simon authorizations, live mobile timing, guest continuity and ledger parity.
2. Reuse its daily-record response and feedback pattern for the existing coin and Cornhole contracts.
3. Add verified Classic board and puzzle results in small batches, followed by survival and level replays.
4. Verify leaderboard opt-in and mobile layouts with synthetic accounts. Compare fresh and established accounts before broad rollout.

Relevant QA tickets include GH-76, GH-19, GH-20, GH-21, GH-52 and GH-64. Hosted schema and publication each require owner approval.

### Grass Snake retry verification

The draft stores a cumulative run total and returns the same final receipt for an identical authorized retry. A changed final payload or another player cannot recover that receipt. The client retries one transport or server failure with the original payload and displays the cumulative total once. Local tests cover UTC rollover, simultaneous attempts, final retry, and owner isolation. If this is rolled back after separate approval, restore the prior checkpoint function and retain ledger entries and private records.
