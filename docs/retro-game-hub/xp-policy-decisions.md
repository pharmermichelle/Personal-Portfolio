# XP policy decisions · v1.11.0

All nine rows are **disabled**. These numbers are recommendations for review only. No rule change, retroactive credit or release is authorized. The [verification matrix](xp-integrity.md#phase-2c-batch-2) records the evidence.

## Comparison and recommendations

[Existing rewards](backend-and-rewards.md) give 2 XP for a short daily Classic, 3–5 XP for the opening clear of several campaigns, 10 XP for a ten-message Inbox set and 12 XP for Cake's nine purchases. Snowbound uses lifetime survival thresholds. The proposed daily ceilings below apply per game and account at UTC midnight. A first-clear key persists across days, reinstalls and resets. Caps are maxima, with no credit for pre-integration saves.

| Game | Proposed payout | Daily cap | Qualifying activity, server evidence and abuse controls |
|---|---|---|---|
| Whack-a-Bug | 2 per verified round, up to five | 10 | Keep the proposed ceiling. Five hits over 20 seconds is closer to a short Classic than a full Inbox set. Issue a unique target schedule, timestamp hits on the server, count five distinct visible targets, wait for the full round and consume its ID once. Reject overlapping rounds, impossible hit rates and imported scores. |
| Ferret Life | 5 for chapter 1 and 10 for chapter 2, once each | 15 | Prefer the dormant [chapter schedule](https://github.com/pharmermichelle/Personal-Portfolio/pull/182) over 12. A 12 cap would truncate two earned clears on the same day. Lifetime maximum 15. Issue receipts only after validating movement, inventory capacity, losses and each room's required deposits. Replay and local flags never reissue receipts. |
| Wizard's Mana Forge | 4 at five golems and 8 at ten, once each | 12 | Keep 12 for a full victory. Reconstruct escalating costs, income, boosts, cooldowns and active time from a trusted start. Limit accepted input rate and reconcile passive earnings. No direct XP for idle ticks, reload, or Play Again. |
| Community Garden | 4 at 50 growth and 8 at 100 with all structure goals, once each | 12 | Retain 12 for the full objective. There is no harvest cycle. Confirm this substitute explicitly. Replay moderation actions, penalties, tile upgrades and resource spending. Require two outreach vehicles, two buildings, a park, city hall and a thriving community together at the final claim. Re-crossing thresholds and expansion alone pay nothing. |
| Claws vs. Paws | 3 per new campaign level | 12 | Use the low end of first-clear rates because the opening battle can resolve automatically. Replay the authorized roster, resources, opponent schedule and castle outcome. Exclude practice, bonus missions, losses and imported unlocks. Unique account and level. |
| Revive Nature | 2 for each five newly restored plots, plus 2 at biome completion | 12 | A full 25-plot biome matches Cake's ceiling. Verify land ownership, seed and care history, growth time and the first restoration of each plot. Use lifetime biome and threshold keys. Exclude repeat sales, passive hydro cycles and cash balances as proof. |
| Survive 2026 | 1 per new ten-second survival threshold | 12 | Adapt Snowbound's lifetime record model. First verified run starts at 10 seconds. Later runs must beat the prior best and reach 60 seconds. Verify seeded hazards, movement, health, effects and death. Exclude assistance, pauses and idle runs. Cap is reached after 120 newly credited seconds. |
| Bugged Out! | 2 each for clearing waves 1, 3 and 5, plus 4 for wave 10 | 10 | Pay each threshold once per UTC day. Simulate spawns, tower costs, upgrades, damage and escapes from a trusted checkpoint. Require remaining health, no pending spawns and no live bugs including fifth-wave bosses. Restarts share day keys. |
| Coastline Cruiser | 2 each at 10, 25 and 50 hazards passed | 6 | Short runs and passive scoring favor a lower ceiling. Verify traffic, lane inputs, collision bounds and terminal crash. Require active steering and independent hazard IDs. Exclude collectible points and idle lanes. Only new bands per UTC day pay. |

## Required before activation

1. Owner confirms the event, amount, cap and repeat scope for each game. Decide whether to retain Ferret's lifetime schedule and replace the Garden harvest proposal with actual game objectives.
2. Bind a server challenge to the authenticated player, game, rules version and expiry. Validate ordered actions, elapsed time and terminal state. Rate-limit starts and allow only one active qualifying attempt per account and game.
3. Serialize settlement per account and game. Check the enabled rule, stable event key and remaining daily allowance in the same transaction as the ledger insert. For permanent events, defer whole over-cap receipts for later verified settlement so no first clear is lost. Never reissue a consumed event.
4. In isolated fixtures prove positive and negative cases, concurrent duplicate delivery, account switches, UTC rollover, abandoned attempts, saves, guest play and Player HQ after reload on both browser profiles. Review release authorization separately.
