# XP policy decisions · v1.11.0

## Phase 2D Batch 1 approval

Four reward schedules are approved and implemented in the draft. The other five have **daily cap approval only**. Their triggers, individual amounts and repeat conditions below remain proposals. They are disabled. Nothing in this document authorizes release or retroactive credit.

| Approved game | Candidate payout | Verification and enforcement |
|---|---|---|
| Whack-a-Bug | 2 XP per eligible 20-second round, up to 10 per UTC day | Five different live target receipts per round. Server time, lane, attempt and target window must match. No score imports. |
| Ferret Life | 5 for chapter 1, 10 for chapter 2, 15 lifetime | Replay four room goals, including seeded treasure, movement, pickups, inventory limits, human visits, losses, equipment and deposits. One ledger key per chapter. |
| Wizard's Mana Forge | 4 at five golems, 8 at ten, 12 lifetime | Reconstruct input timing, resource balances, surge milestones, paid Tome, cooldown, passive ticks and escalating purchases. No rewards for resets or passive ticks alone. |
| Community Garden | 4 at 50 growth, 8 at 100 with all structure goals, 12 lifetime | Replay moderation, penalties, expansion and paid upgrades. Require two outreach vehicles, two buildings, one park, one city hall and one thriving community together. No harvest mechanic. |

See [receipt design and operational limits](backend-and-rewards.md#phase-2d-progress-receipts) and [verification evidence](xp-integrity.md#phase-2d-batch-1).

## Remaining decisions · approved daily ceilings only

[Existing rewards](backend-and-rewards.md) give 2 XP for a short daily Classic, 3–5 XP for the opening clear of several campaigns, 10 XP for a ten-message Inbox set and 12 XP for Cake's nine purchases. Snowbound uses lifetime survival thresholds. The approved daily ceilings below apply per game and account at UTC midnight. A first-clear key persists across days, reinstalls and resets. Caps are maxima, with no credit for pre-integration saves.

| Game | Proposed payout | Approved daily cap | Qualifying activity, server evidence and abuse controls |
|---|---|---|---|
| Claws vs. Paws | 4 per first victory at campaign levels 1–3 | 12 | Within the existing 3–5 opening range. Seed 7 won level 1 with Tabby alone in 7,372 steps at 60 Hz, about 123 seconds, or roughly 41 seconds of equivalent simulation at 3×. Automatic wins make repeats too cheap. Replay purchases, boosts, opponents and castle destruction. Exclude practice and bonus battles. |
| Revive Nature | 4 at 5, 10 and 15 distinct original restorations | 12 | Each existing five-plot milestone takes at least 35 treatments plus five harvests. That supports 4 XP for a group. One crop would reach the cap after only three plots. Reconstruct starting land, layout, supply spending, both care minima and sales. Exclude repeat sales and hydro. |
| Survive 2026 | 4 at 30, 60 and 90 active seconds | 12 | Each band spans three ten-second difficulty increases. Twice the Whack payout for a longer continuous risk interval is reasonable for a first record. Replay hazards, movement, effects and death. Require pointer travel in every ten-second window. Corner play can still reduce effort. |
| Bugged Out! | 2 each for clearing waves 1, 3 and 5, plus 4 for wave 10 | 10 | Pay each threshold once per UTC day. Simulate spawns, tower costs, upgrades, damage and escapes from a trusted checkpoint. Require remaining health, no pending spawns and no live bugs including fifth-wave bosses. Restarts share day keys. |
| Coastline Cruiser | 2 each at 10, 25 and 50 hazards passed | 6 | Short runs and passive scoring favor a lower ceiling. Verify traffic, lane inputs, collision bounds and terminal crash. Require active steering and independent hazard IDs. Exclude collectible points and idle lanes. Only new bands per UTC day pay. |

## Phase 2D Batch 2 decision

Approve or revise each 4 XP amount, its three thresholds and the proposed **once per account across days** limit together. The review model reaches the approved daily ceiling once. A fresh challenge may recover earlier missed milestones from a complete history. It cannot pay a milestone twice. This narrower lifetime scope needs explicit approval. Consider requiring active boosts for Claws and stronger movement for Survive if automatic or low-input clears are undesirable. Neither extra condition is in the fixture.

The [isolated tests](xp-integrity.md#phase-2d-batch-2) exercise the proposals only. Existing saves remain playable. The verifier cannot certify an imported starting position. Review the [session limits](backend-and-rewards.md#phase-2d-objective-review) before enabling anything.

## Required before future activation

1. Owner confirms each remaining event, individual payout and repeat scope within the approved ceiling.
2. Bind a server challenge to the authenticated player, game, rules version and expiry. Validate ordered actions, elapsed time and terminal state. Rate-limit starts and allow only one active qualifying attempt per account and game.
3. Serialize settlement per account and game. Check the enabled rule, stable event key and remaining daily allowance in the same transaction as the ledger insert. For permanent events, defer whole over-cap receipts for later verified settlement so no first clear is lost. Never reissue a consumed event.
4. In isolated fixtures prove positive and negative cases, concurrent duplicate delivery, account switches, UTC rollover, abandoned attempts, saves, guest play and Player HQ after reload on both browser profiles. Review release authorization separately.
