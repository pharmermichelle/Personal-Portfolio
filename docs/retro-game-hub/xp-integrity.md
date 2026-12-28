# GH-189 · XP integrity across 38 games

Reviewed main `8d67c5b3aa838d47a6b71543fa4bd2f8dcbc6adc`. Phase 2B adds five candidate paths to the original 22 after Phase 2A verified the shared start fixes. Existing award values, saves and production settings are unchanged.

## How to read the results

**Phase 2E · 38/38 candidate games have an enabled earning path.** [Automated acceptance](#phase-3a-automated-acceptance) · [Owner steps and remaining gates](xp-final-acceptance.md)

PASS covers the stated isolated fixture. UNVERIFIED marks missing game-specific evidence. Earlier phase totals below are historical. No row certifies production.

- **History** is the Dec 23 aggregate snapshot from [GH-189](https://michellew-team.atlassian.net/browse/GH-189). None means no positive entry in that snapshot. No new production query was made.
- **Award, Math, Duplicate, Abandon** cover the [original SQL cases](../../tests/xp-integrity.cjs), [five Phase 2B replay cases](../../tests/verified-runs.test.cjs) and [two daily runs](../../tests/browser/daily-runs.spec.js). PASS means an eligible input credited the expected amount, retrying did not increase the ledger, and starting without the qualifying event did not credit XP. Checkpoints already earned remain valid. These cases exercise selected server functions, not physical play, deployed Edge functions, concurrent requests, UTC rollover or every alternate mode. Timed claims rely on client completion signals.
- **Session** covers a [mocked ledger reload, guest transition and reauthentication](../../tests/browser/profile-xp.spec.js). **HQ** checks all 38 distinct per-game cells and the 741 total on desktop and Pixel 7 emulation. The 1–38 values are synthetic display markers only. For the original 22 earning paths the SQL test also reopens a database snapshot and verifies every total under the authenticated role, switches to a different account with no visible rows, then restores the original account. Phase 2B separately reopens its five-game ledger and checks owner visibility. Phase 2C repeats the snapshot and visibility checks for both new awards. Phase 2D adds four receipt and account-isolation checks. See Phase 2D for the subsequent lifetime and daily settlement evidence.
- **Guest** covers at least the first interaction. **Mobile** requires mobile gameplay plus an account reporting check for the same game. **Keep** requires game-specific evidence of preserved records. A working launch alone does not establish those results. No physical device was used.

[Phase 3B results](#phase-3b-touch-and-record-evidence) · [Original gaps and physical tests](phase-3b-android.md)

## Matrix

| Game | Eligibility and evidence | History | Award | Math | Session | HQ | Duplicate | Abandon | Guest | Mobile | Keep |
|---|---|---|---|---|---|---|---|---|---|---|---|
| [Claws vs. Paws](../../minigame/claws-vs-paws/index.html) | [Lifetime · campaign](#phase-2d-batch-3) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Cut the Cheese](../../minigame/Cut-the-Cheese/index.html) | claim_cheese_level · first clears 1,10,11,200, min(25,4+2L) | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Grass Snake: Bug Hunt](../../minigame/grass-snake/index.html) | claim_snake_checkpoint · first run 20s, two milestones | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Neon Pong](../../minigame/neon-pong/index.html) | claim_pong_match · 7–4 win with new rally record, 6 | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Brick Blitz](../../minigame/brick-blitz/index.html) | Level · 12 levels, 3/+1/12 | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Fallen Grid](../../minigame/Tide-Tetris/index.html) | Level · 30 sectors, 4/+1/18 | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Revive Nature](../../minigame/Revive-nature/revive-index.html) | [Lifetime · restoration](#phase-2d-batch-3) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Rink Putt](../../minigame/hockey_shooter/index.html) | Level · 10 goals, 5/+1/15 | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Hockey Gear Rush](../../minigame/hockey-gear-rush/index.html) | Level · 15 Rush rooms, unassisted ≥6s, 5/+2/15 | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Survive 2026](../../minigame/survive-2026/index.html) | [Lifetime · survival](#phase-2d-batch-3) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Acorn Ascent](../../minigame/acorn-ascent/index.html) | claim_verified_level · v2 first clears 1–10, 2 × level | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Bugged Out!](../../minigame/bugged-out/index.html) | [Daily · wave](#phase-3a-automated-acceptance) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Coastline Cruiser](../../minigame/coastline-cruiser/cruiser.html) | [Daily · traffic](#phase-3a-automated-acceptance) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Lemon Pound Cake](../../minigame/pound_cake/index.html) | [12 XP daily · 100% display](#phase-2c-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Wizard's Mana Forge](../../minigame/clickgame.html) | [4 + 8 · golems](#phase-2d-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Whack-a-Bug](../../minigame/whackgame.html) | [2 per round · 10 daily](#phase-2d-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Ferret Life](../../minigame/ferret-life/index.html) | [5 + 10 · chapters](#phase-2d-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Inbox Hero](../../minigame/inbox-hero.html) | [10 XP daily · 8/10 correct](#phase-2c-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Community Garden](../../minigame/community-garden.html) | [4 + 8 · community goals](#phase-2d-batch-1) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Simon Says](../../minigame/retro-classics/index.html?game=simon) | retro_simon_progress · rounds 1–40, 2 at 10 then +1 | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [2048](../../minigame/retro-classics/index.html?game=2048) | Daily · 2048 or no moves | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Minesweeper](../../minigame/retro-classics/index.html?game=mines) | Daily · mine or clear | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Word Scramble](../../minigame/retro-classics/index.html?game=scramble) | Daily · 5 words | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Hangman](../../minigame/retro-classics/index.html?game=hangman) | Daily · 5 puzzles | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Reaction Time](../../minigame/retro-classics/index.html?game=reaction) | Daily · 5 attempts | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Five Dice Challenge](../../minigame/retro-classics/index.html?game=dice) | Daily · 5 categories | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Memory Match](../../minigame/retro-classics/index.html?game=memory) | Daily · 8 pairs | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Four in a Row](../../minigame/retro-classics/index.html?game=four) | Daily · 5 boards | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Heads or Tails](../../minigame/retro-classics/index.html?game=coin) | retro_coin_daily_xp · ten flips, first daily 2 | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Higher or Lower](../../minigame/retro-classics/index.html?game=cards) | Daily · 10 guesses | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Rock Paper Scissors](../../minigame/retro-classics/index.html?game=rps) | Daily · 10 throws | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Tic-Tac-Toe](../../minigame/retro-classics/index.html?game=ttt) | Daily · 5 boards | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Solitaire](../../minigame/solitaire/index.html) | [Klondike · verified 52-card win](backend-and-rewards.md#phase-2b-verified-runs) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [FreeCell](../../minigame/freecell/index.html) | [FreeCell · verified 52-card win](backend-and-rewards.md#phase-2b-verified-runs) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Snowbound Sprint](../../minigame/snowbound/index.html) | [Slope replay · lifetime survival](backend-and-rewards.md#phase-2b-verified-runs) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Plinko](../../minigame/plinko/index.html) | [Five server-locked releases](backend-and-rewards.md#phase-2b-verified-runs) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Neon Dispatch](../../minigame/neon-dispatch/index.html) | [Verified shift · successful delivery](backend-and-rewards.md#phase-2b-verified-runs) | None | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |
| [Backyard Cornhole](../../minigame/retro-classics/index.html?game=cornhole) | cornhole_xp_throw · first eligible end, 12 net points | Yes | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS | PASS |

## Evidence and reproduction

- **Daily** uses `add` or `finishSingle` → `completeReward` in [Classics](../../minigame/retro-classics/index.html) → `retro_classic_daily_xp` in migration 20261129034809. Each of 11 games returned start-required, then too-soon, then 2 XP after the ten-second gate, then zero. No points were granted for starting alone.
- **Level** uses [RetroLevelXP](../../retro-level-xp.js) → [RetroRewards](../../retro-rewards.js) → [Edge handler](../../supabase/functions/retro-rewards/index.ts) → `claim_catalog_level`. Numbers show base, step and cap. The SQL fixture covered every level, rejected redeemed attempts and gave zero for a second attempt on the same clear. Migrations 20261121185312, 20261122211700 and 20261123175457 supply the rules.
- **Regression** — the client previously coalesced a new level start into the previous level's in-flight request. All four [adapter cases](../../tests/level-xp.test.cjs) failed before the change and passed after the initial fix. Phase 2A below supersedes the initial queue. The [Rink browser case](../../tests/browser/level-checkpoints.spec.js) delays hole 1, skips it and triggers the hole 2 goal twice. Only one completion was sent. The header and HQ showed the mocked 6 XP on desktop and mobile. This does not establish why the historical snapshot was empty.
- The remaining seven active rows name the RPC exercised directly. Acorn checks the completion badge, Cheese samples the cap boundary, Snake checks a repeated live milestone and Pong checks one redeemed win. Coin uses a first run only. Simon submits every round twice. Cornhole uses four hole shots against deterministic CPU misses. Record improvements, later tournaments and placement bonuses need wider coverage.
- Dedicated service functions remain authoritative for Acorn and Cheese. Disabled generic fallback rows do not disable those games. Choose Adventure is outside the 38 playable routes.

Run from the repository root with Node 24 and local Chromium. PGlite is pinned as a development dependency. The fixture builds an in-memory database with synthetic auth, minimal supporting tables and selected migration definitions. It never reads connection credentials.

```sh
npm ci
node tests/release/verify-arcade-artwork.cjs
node tests/retro-save-auth.test.cjs
node --test tests/inbox-hero-checkpoint.test.cjs tests/level-xp.test.cjs
node tests/xp-integrity.cjs
node tests/verified-runs.test.cjs
RETRO_TEST_CHROMIUM=/usr/bin/chromium npm run test:browser -- --workers=2
RETRO_TEST_CHROMIUM=/usr/bin/chromium RETRO_PERF_SECONDS=1 node tools/performance/runtime.cjs /tmp/runtime.json
```

The artwork check passed for 68 WebPs and 14 loaders. Save/auth passed 8 cases, Inbox checkpoint passed 5 and the adapter passed 4. The newly added HQ and Rink tests passed on both projects. See the draft PR checks for full regression and performance results. A one-second runtime sample is a control smoke test only.
## Browser evidence by game

The [runtime harness](../../tools/performance/runtime.cjs) uses the catalog links and blocks external requests. Guest PASS covers a successful first control action at 390 × 844 with guest storage. Bugged Out and Ferret Life use desktop inputs in that harness. The [catalog tests](../../tests/browser/catalog.spec.js) also visited all 38 routes on both browser projects.

Mobile PASS requires a gameplay interaction and a game-specific account display test on the mobile project. See [level game fixtures](../../tests/browser/level-xp.spec.js), [Coin](../../tests/browser/arcade.spec.js), [Simon](../../tests/browser/simon-progression.spec.js), [Memory](../../tests/browser/memory-progression.spec.js), [Acorn](../../tests/browser/acorn-progression.spec.js), [Rink](../../tests/browser/level-checkpoints.spec.js) and [Cornhole](../../tests/browser/cornhole-progression.spec.js). The Rink and Acorn tests trigger completion callbacks directly. Cornhole checks the confirmed account panel. Other games still need mobile reward confirmation even when their mobile controls and HQ cells passed.

Keep PASS is limited to the following sampled records in `tests/browser/*.spec.js`. No complete inventory migration or production reconciliation was performed.

- `arcade` checks Brick Blitz account unlocks, Heads or Tails best and Whack-a-Bug guest/account scores. `level-checkpoints` covers Rink best and next hole plus Fallen Grid sector and score.
- `classics-functional` checks Memory and 2048 bests and Higher or Lower replay. `simon-progression` checks the guest best. `grass-snake-score`, `coastline-score`, `plinko` and `neon-dispatch` exercise local scores.
- `bugged-out-checkpoints`, `cheese-opening`, `garden-ferret-checkpoints`, `pound-cake` and `wizard-checkpoints` cover wave, level, inventory, garden, legacy and milestone restores. The Node Inbox test covers its checkpoint. The Acorn SQL case checks badge deduplication and the browser fixture checks lifetime records.
- Shared `player-identity` cases cover badge, title and local pin persistence. Full achievement, best and save parity for every individual title still requires owner acceptance.

## Local results

The initial 458-case browser run started before the new specs were added. It passed 410, skipped 38 and failed 10. All ten passed with `--last-failed --workers=1` and unchanged assertions. The retries covered DayCurrent, Ferret Life, Plinko, two avatar exports on both projects and Simon guest play. The new cases passed separately in four project runs. This was not a clean single run.

Guest actions passed on 34 routes initially. Five Dice, Cornhole and Survive 2026 passed in an isolated rerun. Rink Putt's current scoreboard clears legacy canvas hit targets. The harness now taps the visible Slapshot button and verifies its pressed state. It passed on mid and low profiles. Retain the existing release gates, including physical Android acceptance and full CI.

## Phase 2A · PR #220

All five hosted workflows passed at `44ce8baa22cabfeb3e44c67862f3e089a0702036`, including [regression](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/51606450538), [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/51606450566), analytics, personal library and spotlight. Refer to the [PR checks](https://github.com/pharmermichelle/Personal-Portfolio/pull/220/checks) for subsequent commits.

### Ten original local failures

The same ten passed serially with unchanged assertions. No shared-account leakage or gameplay regression was demonstrated. CPU contention is plausible because the first run overlapped a throttled performance run. The logs cannot establish it as the sole cause.

| Cases | Evidence from initial run | Disposition |
|---|---|---|
| DayCurrent desktop (1) | 30-second test deadline during reload at line 36 | Likely load-sensitive. No app change. |
| Aurora Courier and Deep Sea Adventurer, both projects (4) | Avatar export cases at player-identity line 331 exceeded the 30-second test budget | Likely load-sensitive. No assertion or timeout change. |
| Ferret chapter desktop and mobile touch routes (2) | Clock advanced past the target between reading browser time and pausing it | Test race. Install and pause before navigation. |
| Plinko desktop landings and keyboard (2) | No hit after seven seconds or next round after five. Each frame advances at most 50 ms and launch velocity varies. | Timing and random trajectory sensitivity. A controlled four-second trial also missed a landing. Use fixed launch randomness and five seconds of simulated frames per release. |
| Simon mobile guest (1) | Expected Watch carefully, already at Repeat the sequence | Transient state race. Freeze time before loading and drive existing sequence timers manually. |

Focused two-worker reruns passed five Ferret/Simon cases and four Plinko cases across both profiles. One desktop case was skipped by the existing touch-only guard. The five whole-test timeouts retain their serial and hosted passing evidence.

### Four affected games

The initial queue delayed the current server start behind an abandoned request. Fallen Grid advanced again before that queue drained, invalidating the just-cleared sector on both browser projects. The adapter now starts a replacement immediately and ignores superseded responses. Same-level starts still coalesce. Minimum durations and server dedupe remain unchanged.

[Adapter tests](../../tests/level-xp.test.cjs) passed 4/4. [Three page fixtures](../../tests/browser/level-xp.spec.js) and the [Rink skip fixture](../../tests/browser/level-checkpoints.spec.js) passed 8/8 across Chromium desktop and Pixel 7 emulation. Each checked one completion for the intended attempt and matching header and HQ values.

| Game | Delayed start and qualifying action | Mock receipt using the existing rule |
|---|---|---|
| Brick Blitz | Hold level 3, start saved level 4, invoke its clear handler | 6 XP |
| Fallen Grid | Hold sector 1, move and drop the final piece of a prepared sector 2 board, auto-advance | 5 XP |
| Hockey Gear Rush | Hold room 2, start Rush room 1, wait past six seconds and select checklist items | 5 XP |
| Rink Putt | Skip pending hole 1, invoke hole 2 goal twice | 6 XP |

These tests use simulated starts, controlled game state and mock receipts. They do not verify deployed timing, physical devices or live account writes. The five proposed integrations were approved for Phase 2B.

## Phase 2B · Five verified integrations

All eight hosted checks on `aa8add5f8f297582a2552132eef89a7b6f389559` passed before work began. This phase changes the five previously unmatched rows only. The eleven pending verifier games retain their prior statuses. [Policy and operating limits](backend-and-rewards.md#phase-2b-verified-runs) describe the draft migration and service requirements.

| Fixture | Verified result on Chromium desktop and Pixel 7 emulation |
|---|---|
| Solitaire | Undo a draw, complete a controlled legal 52-card deal through the controls, 2 XP. |
| FreeCell | Undo a reserve move, complete all four foundations through the controls, 2 XP. |
| Snowbound Sprint | Pause for twelve simulated seconds, resume, collide after 812 active steps. Only the first ten-second milestone earns 1 XP. |
| Plinko | Five sequential server-bound drops, no claim on the first four, 2 XP after the fifth. |
| Neon Dispatch | Correct station followed by three missed deadlines, 2 XP. Immediate replay receives a different attempt and no second daily award. |

All ten [signed-in browser cases](../../tests/browser/verified-runs.spec.js) passed. They exercise the page, [replay handler](../../supabase/functions/retro-rewards/replay.mjs), migration, shared header and Player HQ including refresh. The [fixture](../../tests/replay-fixture.cjs) supplies synthetic auth, solvable openings and deterministic streams. It substitutes local PostgreSQL calls for network requests, advances attempt timestamps for accelerated games and reads the resulting rows into the browser fixture. Card controls after the initial interaction use scripted clicks. No deployed SDK, hosted database or physical phone was involved.

[Database cases](../../tests/verified-runs.test.cjs) passed for all five. They cover partial and malformed proofs, wrong users and games, repeat and overlapping submissions, fresh-attempt deduplication, clock gates, ordered Plinko retries, expiry, start limits, service-only execution and owner-only visibility after a database restart. PGlite serializes transactions, so hosted multi-connection contention remains a staging check.

Existing guest controls, card undo/restart and victory checks passed. The Snowbound guest test initially hit a pine before steering assertions. With a controlled test clock both profiles passed the same steering, pause, collision and replay checks. The latest focused browser batch passed 19 cases with one existing touch-only skip. Six additional runs retained higher Plinko, Snowbound and Dispatch bests. The two card games have no pre-existing persistent best or save contract. Keep PASS here covers these scoped checks, not production achievement reconciliation. The gateway passed Deno type checking.

Run the five-game verification from the repository root after `npm ci`.

```sh
node --test tests/verified-runs.test.cjs tests/freecell.test.cjs tests/solitaire.test.cjs tests/snowbound.test.cjs
RETRO_TEST_CHROMIUM=/usr/bin/chromium npm run test:browser -- '^(.*\/)?(verified-runs|freecell|solitaire|snowbound|neon-dispatch|plinko)\.spec\.js$' --workers=2
deno check --node-modules-dir=none supabase/functions/retro-rewards/index.ts
```

## Phase 2C Batch 1

Candidate v1.11.0 started from `a471f9b` with 27 award paths and 11 disabled rows. Two verified daily paths bring candidate coverage to **29/38**. Selection favored existing proof work, then games with reproducible milestone and restore tests. Claws vs. Paws, Revive Nature, Survive 2026, Bugged Out! and Coastline Cruiser remain outside this batch.

| Game | Previous gap and evidence | Candidate result |
|---|---|---|
| Inbox Hero | The device checkpoint lacks an authenticated question sequence. [Prior policy](https://github.com/pharmermichelle/Personal-Portfolio/blob/eddbd48ec54e4c1166374ae079fa718d2be58e13/supabase/migrations/20261209010000_inbox_proof.sql) | PASS. Ten seeded messages, at least eight correct with a life remaining. The four-second interval requires 36 seconds to reach message ten. 10 XP once per UTC day. |
| Lemon Pound Cake | [Earlier proof](https://github.com/pharmermichelle/Personal-Portfolio/blob/eddbd48ec54e4c1166374ae079fa718d2be58e13/supabase/migrations/20261209020000_cake_proof.sql) allows one passer at a time. Current passers overlap. | PASS. Replayed active ticks, spawn and reaction rolls, sheriff taps and ordered purchases. All nine upgrades and 100% required. 12 XP once per UTC day. |
| Whack-a-Bug | [#117](https://github.com/pharmermichelle/Personal-Portfolio/pull/117) specifies five distinct timed hits over 20 seconds. Account bests can be imported. | Disabled. Require server-timed target receipts and approval of a positive daily amount and cap. |
| Ferret Life | [#182](https://github.com/pharmermichelle/Personal-Portfolio/pull/182) consumes chapter receipts but has no trusted issuer. Four rooms now span two chapters. | Disabled. Verify treasure pickup, carry, loss and per-room deposits before issuing a one-time chapter receipt. Proposed payouts still need authorization. |
| Wizard's Mana Forge | A saved ten-golem win can be restored locally. Passive mana, surges and boosts affect affordability. | Disabled. Replay timed earning and spending from a trusted balance. Select the qualifying milestone, amount and repeat policy. |
| Community Garden | Two positive moderation actions can fund a 10-point expansion. Spending points and reloading a larger grid do not prove growth. | Disabled. Define a qualifying growth or merge milestone and capped policy, then verify actions, resources and tile transitions. |

[Daily browser tests](../../tests/browser/daily-runs.spec.js) use desktop Chromium and Pixel 7 emulation, isolated auth, seeded gameplay and PGlite. Both awards reached the shared header and the correct Player HQ row after reload. Tests accelerate game and database time, check truncated, premature, repeated and cross-account requests, then reopen the ledger under two identities. [Negative controls](../../tests/batch-one.test.cjs) exercise disabled rules, fabricated results and the eight-answer boundary. For the four blocked games, mobile XP, persistence and award arithmetic remain UNVERIFIED even when gameplay and checkpoint checks pass. HQ PASS on those rows refers only to existing display fixtures.

Run `node --test tests/batch-one.test.cjs tests/verified-runs.test.cjs tests/inbox-hero-checkpoint.test.cjs` and `npm run test:browser -- --workers=2 daily-runs pound-cake wizard-checkpoints garden-ferret-checkpoints ferret-chapter`. Whack account import and guest score isolation are in `arcade.spec.js`. Hosted CI results are tracked on [draft #220](https://github.com/pharmermichelle/Personal-Portfolio/pull/220). No live account or deployed gateway was exercised.

Local results across unique cases were 44 browser passes and two expected desktop skips for touch-only Ferret tests. The initial run had 40 passes, two skips and four fixture failures. A paused clock blocked Whack header refresh on both profiles, and two mobile workers loaded the previous fixture without the rule catalog during a SQL edit. After resuming the clock and loading the complete catalog in fresh workers, all six cases in `daily-runs` passed. Inbox checkpoints, prior replay regressions, Batch 1 negative controls and Deno type checking passed.

## Phase 2C Batch 2

Candidate v1.11.0 continues from `1e0823d`. Coverage remains **29/38**. All five catalog rows have zero base and cap, disabled status and `pending_verifier`. No approved game-specific payout or trusted completion issuer was found. [Nine policy decisions](xp-policy-decisions.md) remain open. No XP rules changed.

| Game | Evidence on desktop and Pixel 7 emulation | Why account XP remains blocked |
|---|---|---|
| [Claws vs. Paws](../../tests/browser/claws-campaign.spec.js) | Advance normal combat steps through a first win, retain coins and level after reload, repeat in practice with an unchanged save. | Optional cloud saves and campaign flags cannot prove a castle victory. Separate practice, bonus and campaign outcomes. |
| [Revive Nature](../../tests/browser/revive-finale.spec.js) | With seeded mature plants, harvest 100 plots across four biomes. Verify every milestone and reload. Before the fix, a replanted crop worth 74 paid 574. Now only the first transition to 25 restored plots pays the 500 cash bonus, saved with the harvest. | Cash is local currency. Device maturity, ownership and restoration counters lack trusted provenance. No prior balance was reduced. Coordinate the overlapping bonus fix with [#155](https://github.com/pharmermichelle/Personal-Portfolio/pull/155), which supplied the campaign fixture patterns. |
| [Survive 2026](../../tests/browser/batch-two.spec.js) | Start from the UI, advance seeded simulation through death, replay and reload. Best score and survival duration persist. | Final device records do not prove active survival, effects or an unassisted run. |
| [Bugged Out!](../../tests/browser/bugged-out-campaign.spec.js) | Lose without defenses, retry, place four towers and earn a persisted wave 2 checkpoint. | The original premature-spawn concern is addressed locally by checking pending spawns and live bugs. A build checkpoint cannot certify the wave or boss outcome to the server. |
| [Coastline Cruiser](../../tests/browser/coastline-score.spec.js) | Earn a traffic point, collide, save initials and replay. Check the delayed initials prompt on desktop. | The local table mixes hazards passed (+1) with teeth (+10). It cannot establish distance or active steering. |

[Database tests](../../tests/batch-two.test.cjs) deny forged saves, repeated completions and an attempt issued for a different game under two synthetic identities. Both retain only their own existing marker after database reopen. [Browser checks](../../tests/browser/batch-two.spec.js) verify signed-in launches and an unchanged unrelated HQ total after reload. Original HQ display fixtures still cover the five IDs. Positive award, calculation, earned persistence, mobile XP and duplicate settlement remain unverified because no eligible claim exists. Keep covers the specific device records above, not every achievement or live cloud synchronization.

Run `node --test tests/batch-two.test.cjs` and `npm run test:browser -- --workers=2 claws-campaign revive-finale batch-two bugged-out-campaign coastline-score`.

Local results across focused runs were 15 passes and one mobile skip for Coastline's keyboard shortcut. Two Survive assertions initially targeted the narrative instead of the final stats panel. The Claws desktop jump bar intercepted the pointer on the previous level. Desktop keyboard and mobile touch replay passed, but desktop pointer access remains an open UI concern. All three adjusted cases passed on rerun. The two-account database test passed.

## Phase 2D Batch 1

Draft v1.11.0 continues from `2e292d8`. Four newly approved schedules bring isolated candidate coverage from 29 to **33 of 38**. The [remaining five daily ceilings](xp-policy-decisions.md) are recorded for later review. No eligibility or payout change was made for them.

| Game | Verified qualifying activity | Account receipt |
|---|---|---|
| Whack-a-Bug | Five separate server-scheduled hits in a 20-second round. Wrong lane, repeated target, premature settlement, stale attempt and cross-day claims denied. | 2 per qualifying round. Six rounds yielded 10 XP total on one UTC date. |
| Ferret Life | Played all four room goals with normal pathfinding, pickup, deposit, speed purchases and human visit logic. Forged movement and missing deposits failed. | 5 at chapter 1, 10 at chapter 2. Maximum 15 lifetime. |
| Wizard's Mana Forge | Started with clicks and paid for all ten golems using live passive ticks. Replay checks affordability, boosts and timing. | 4 at five golems and 8 at ten. Maximum 12 lifetime. |
| Community Garden | Replayed moderation and paid tile upgrades through the full structure objective. Growth alone could only reach tier one. | 4 at 50 growth and 8 for at least 100 plus all structure goals together. Maximum 12 lifetime. |

[Browser cases](../../tests/browser/progress.spec.js) connect the actual game pages to the gateway handler and PGlite with isolated authentication. Controlled seeds, accelerated clocks and programmatic inputs make long sessions reproducible. They check receipt retries, cross-account attempts, header refresh, page reload and the correct Player HQ row. Guest and device record evidence comes from the existing checkpoint, chapter, human, score and account import specs. Tests do not certify physical devices, live cloud saves or a deployed Edge function.

[Security tests](../../tests/progress.test.cjs) cover fabricated saves, invalid resource balances, rate limits, expiry, disabled rules, retries and ledger visibility. A separate temporary PostgreSQL 19 instance listened only on a private Unix socket. Ten simultaneous connections submitted overlapping service-level settlements per game using synthetic eligibility fixtures. Combined deltas were 2, 15, 12 and 12 respectively in table order. After a database restart the owner saw the same totals, another identity saw no rows and the owner saw unchanged totals again. This race isolates SQL settlement from browser proof generation. The local server was stopped.

Reproduce with `node --test --test-concurrency=1 tests/progress.test.cjs tests/batch-one.test.cjs tests/batch-two.test.cjs tests/verified-runs.test.cjs` and `npm run test:browser -- --workers=2 progress.spec.js`. See [limits and session behavior](backend-and-rewards.md#phase-2d-progress-receipts). These results apply to the draft only.

Local results were 44 browser passes including all eight new signed-in cases, six existing profile-specific skips and no failures. The four Node test files and Deno gateway check passed. Hosted results are recorded on [draft #220](https://github.com/pharmermichelle/Personal-Portfolio/pull/220).

## Phase 2D Batch 2

Draft v1.11.0 from `8955ca8` retains **33/38 enabled paths**. Three proposed policies passed isolated cases. Both activation gates remain closed. [Owner decisions and effort](xp-policy-decisions.md#phase-2d-batch-2-decision) cover each 4 XP proposal and the three permanent firsts model.

| Game | Fixture result | Preservation evidence |
|---|---|---|
| Claws vs. Paws | PASS for three successive campaign wins with earned recruits and paid boosts. No starting unlock imports. | Corrected the map offset so the jump bar clears the previous level. Desktop click and mobile tap both launched practice after reload. Saved level, streak and coins stayed unchanged after practice. |
| Revive Nature | PASS for 5, 10 and 15 fresh plots with seeded health, treatment costs and maturity checks. | All four biome finales and reload passed. The one-time cash bonus guard remains intact. |
| Survive 2026 | PASS at 30, 60 and 90 seconds of active seeded play. Idle proof rejected. | Terminal records and bests survived replay and reload. |

[Node tests](../../tests/objectives.test.cjs) checked the disabled default, early and incomplete submissions, superseded attempts, edited saves, retries and cross-owner access. Reopened PGlite showed 36 XP, zero, then 36 across owner switches. A private PostgreSQL 19 Unix socket fixture used ten separate connections per game submitting overlapping tiers. Each game settled at 12 XP combined. The server was stopped.

[Playwright](../../tests/browser/objectives.spec.js) used isolated auth, local gateway logic, synthetic time, scripted gameplay and a test-only browser response override. First-tier awards of 4 reached the header, reload and matching HQ row on desktop and emulated mobile. Later tiers were exercised in Node. All 12 targeted browser cases passed, including guest regressions. Deno gateway check passed. Dedicated achievement unlocks and physical devices remain unverified. See [operational and final acceptance limits](backend-and-rewards.md#phase-2d-objective-review).

Run `node --test tests/objectives.test.cjs` and `npm run test:browser -- --workers=2 objectives.spec claws-campaign revive-finale batch-two.spec -g "isolated objective|signed-in launches|Claws vs. Paws wins|Revive Nature grants|Survive 2026 saves"`. Hosted checks are on [draft #220](https://github.com/pharmermichelle/Personal-Portfolio/pull/220).

## Phase 2D Batch 3

Draft v1.11.0 from `5a99253` retains 33 paths and activates three owner-approved lifetime policies. **36/38 enabled, two fixture-only proposals.** [Policy decisions](xp-policy-decisions.md#phase-2d-batch-3--lifetime-approvals-and-daily-proposals) · [Final acceptance checklist](xp-final-acceptance.md)

| Game | Candidate enforcement | Isolated evidence |
|---|---|---|
| Claws vs. Paws | First campaign wins 1–3, 4 each | PASS. Existing practice pointer and saved campaign regression passed. |
| Revive Nature | First 5, 10 and 15 original restorations, 4 each | PASS. Four one-time cash finales retained. |
| Survive 2026 | Active 30, 60 and 90 seconds, 4 each | PASS. Idle denied. Best score retained. Exact clock dictionary replay passed for over 10,000 frames. |
| Bugged Out! | Disabled. Proposed 2 per wave 1–5, 10 daily | PASS in fixture. Fresh build, token costs, spawn cadence, combat and boss required. Missing boss, illegal unlock and undefended run rejected. Guest retry and checkpoint retained. |
| Coastline Cruiser | Disabled. Proposed 2 at 10, 25 and 50 hazards, 6 daily | PASS in fixture. Seeded traffic and powerups replayed. Invalid lane jump and stationary run denied. Collision, replay, initials and score regressions passed. |

[Local gateway and database tests](../../tests/objectives.test.cjs) cover every tier, account isolation, ledger reload, superseded attempts, disabled gates and duplicate requests. The first three pay up to 12 each across all dates. Moving ledger timestamps back two days did not reopen eligibility. Daily tests reject an old attempt and an identical verified history on a new UTC day, then accept fresh actions. Ten simultaneous PostgreSQL 19 connections per game submitted overlapping tier requests with distinct fixture fingerprints. Combined awards were 12, 12, 12, 10 and 6 respectively. The private socket server was stopped.

[Browser verification](../../tests/browser/objectives.spec.js) used isolated authentication, synthetic clocks and real game updates on desktop and mobile Chromium. First milestones appeared in the header after reload and in the correct Player HQ row. Only the last two games used gate overrides. Targeted results were 28 passes and two mobile skips for desktop-specific cases. One desktop Bugged Out request returned 409 while the service contract was changing. A fresh worker passed with the final contract. Initial hosted checks exposed a stale launch mock that emptied the ledger on challenge start. The updated test uses PGlite, verifies exactly three start requests and preserves the prior Heads or Tails award through all five launches on both profiles. Deno gateway check passed.

Reproduce with `node --test --test-concurrency=1 tests/objectives.test.cjs tests/batch-two.test.cjs` and `npm run test:browser -- --workers=2 objectives.spec claws-campaign revive-finale batch-two.spec bugged-out-campaign coastline-score coastline-traffic -g "isolated objective|signed-in launches|Claws vs. Paws wins|Revive Nature grants|Survive 2026 saves|Bugged Out reaches|Coastline"`. See [hosted checks](https://github.com/pharmermichelle/Personal-Portfolio/pull/220/checks).

## Phase 3A automated acceptance

Phase 2E applies the [two approved schedules](xp-policy-decisions.md) after 0519082. The new migration changes only Bugged Out! and Coastline Cruiser. Their desktop and mobile tests use actual candidate gates, isolated auth and a synthetic clock. First awards survived reload and appeared in Player HQ. Full tier histories settled at 10 and 6 XP. Both rejected stale attempts, identical history on a new day, incorrect owners and duplicate delivery. Changed valid play earned again after UTC rollover. Ten concurrent PostgreSQL 19 connections per game produced totals of 12, 12, 12, 10 and 6 for Claws, Revive, Survive, Bugged Out and Coastline respectively.

- [Schema acceptance](../../tests/xp-acceptance.test.cjs) matched the 38 unique HQ IDs against active rules and dedicated functions. The earlier 22-game SQL audit rechecked persisted totals and owner-only reads. Retained replay evidence covers the rest. The all-ID browser test uses synthetic amounts totaling 741 to detect row mix-ups, separate from payout verification.
- Ten targeted Node tests, eight save/auth tests and 34 desktop/mobile Chromium cases passed. The 260-row ledger, account switching, sign-out, reduced motion, accessible achievement navigation, legacy and corrupt Ferret saves, Bugged Out retries and Coastline score replay were exercised. Two official ten-level awards required distinct clears. Duplicate clears created no second badge. Trophy Room checks covered server badges, titles, mastery and account scoping. A synthetic unverified score did not inflate XP ranking. Opted-out leaderboard entries remained private.
- A controlled Ferret interruption restored the Dining Room, preserved deposits and paid zero. A fresh uninterrupted run earned 5 then 10 XP. Whack rejected a hit just after expiry, accepted five server arrivals 450 ms into their windows and paid 2 XP once. Real network variance remains open.
- Phase 3A ended with 13 Mobile and 11 Keep cells without complete per-game evidence. Device compatibility and synthetic HQ rows alone do not prove a full signed-in mobile completion or preservation of every personal best. Test these first in [final acceptance](xp-final-acceptance.md). No physical device, live schema or deployed service was accessed.

Reproduce with `node --test --test-concurrency=1 tests/{xp-acceptance,progress,batch-two,objectives}.test.cjs`, `node tests/retro-save-auth.test.cjs`, `node tests/xp-integrity.cjs` and the draft's hosted browser workflow. See [database assumptions](backend-and-rewards.md#phase-3a-database-readiness).

## Phase 3B touch and record evidence

[15/15 mobile cases](../../tests/browser/mobile-acceptance.spec.js) passed together in 35.7 seconds against candidate 3912cb1. Run `npm run test:browser -- --project=mobile --workers=1 mobile-acceptance.spec` with Chromium installed. The [gap list](phase-3b-android.md#mandatory--original-gaps) identifies all 13 Mobile and 11 Keep changes. Nine games needed both.

Ten Classics completed and credited 2 each. Reload checked the daily state and records, including five prior Four in a Row wins surviving a losing series. Neon Pong paid 6 and retained wins and rally. Grass Snake paid 1 at the first checkpoint and Cut the Cheese paid 6 on level one. Each of these 13 checked its own ledger projection in HQ. Hockey Gear Rush retained room progress, collection, stars and time. Backyard Cornhole restored the guest tournament after paired throws.

These are emulated Chromium inputs, isolated SQL migrations in PGlite and simulated service responses. Scripted puzzle answers, accelerated updates and aged start timestamps isolate completion and reporting. They cannot establish real timing, deployed authentication, hardware compatibility or every save variant. See [remaining gates](xp-final-acceptance.md).
