# XP policy decisions · v1.11.0

## Phase 2D Batch 1 approval

The candidate preserves the four schedules below. Batch 3 activates three more permanent policies. Phase 2E activates both approved daily schedules. No release or historical credit is authorized.

| Approved game | Candidate payout | Verification and enforcement |
|---|---|---|
| Whack-a-Bug | 2 XP per eligible 20-second round, up to 10 per UTC day | Five different live target receipts per round. Server time, lane, attempt and target window must match. No score imports. |
| Ferret Life | 5 for chapter 1, 10 for chapter 2, 15 lifetime | Replay four room goals, including seeded treasure, movement, pickups, inventory limits, human visits, losses, equipment and deposits. One ledger key per chapter. |
| Wizard's Mana Forge | 4 at five golems, 8 at ten, 12 lifetime | Reconstruct input timing, resource balances, surge milestones, paid Tome, cooldown, passive ticks and escalating purchases. No rewards for resets or passive ticks alone. |
| Community Garden | 4 at 50 growth, 8 at 100 with all structure goals, 12 lifetime | Replay moderation, penalties, expansion and paid upgrades. Require two outreach vehicles, two buildings, one park, one city hall and one thriving community together. No harvest mechanic. |

See [receipt design and operational limits](backend-and-rewards.md#phase-2d-progress-receipts) and [verification evidence](xp-integrity.md#phase-2d-batch-1).

## Phase 2E · approved lifetime and daily schedules

[Existing rewards](backend-and-rewards.md) give 2 XP for a short daily Classic, 3–5 XP for the opening clear of several campaigns, 10 XP for a ten-message Inbox set and 12 XP for Cake's nine purchases. Snowbound uses lifetime survival thresholds. Only the last two rows reset at UTC midnight. A first-clear key persists across days, reinstalls and resets. Caps are maxima, with no credit for pre-integration saves.

| Game | Payout | Approved cap | Qualifying activity, server evidence and abuse controls |
|---|---|---|---|
| Claws vs. Paws | 4 per first victory at campaign levels 1–3 | 12 lifetime | Within the existing 3–5 opening range. Seed 7 won level 1 with Tabby alone in 7,372 steps at 60 Hz, about 123 seconds, or roughly 41 seconds of equivalent simulation at 3×. Automatic wins make repeats too cheap. Replay purchases, boosts, opponents and castle destruction. Exclude practice and bonus battles. |
| Revive Nature | 4 at 5, 10 and 15 distinct original restorations | 12 lifetime | Each existing five-plot milestone takes at least 35 treatments plus five harvests. That supports 4 XP for a group. One crop would reach the cap after only three plots. Reconstruct starting land, layout, supply spending, both care minima and sales. Exclude repeat sales and hydro. |
| Survive 2026 | 4 at 30, 60 and 90 active seconds | 12 lifetime | Each band spans three ten-second difficulty increases. Twice the Whack payout for a longer continuous risk interval is reasonable for a first record. Replay hazards, movement, effects and death. Require pointer travel in every ten-second window. Corner play can still reduce effort. |
| Bugged Out! | 2 per verified wave 1–5 | 10 daily | The fixture cleared seven opening bugs in 33 seconds and the first boss wave by 95 seconds. Later waves were faster with earned upgrades. Mean effort per clear is close to a 20-second Whack round. Require a fresh garden, legal tower upgrades, all scheduled spawns and remaining health. |
| Coastline Cruiser | 2 at 10, 25 and 50 hazards | 6 daily | About 24, 47 and 78 seconds cumulatively on seed 1. The increasing gaps compensate for accelerating traffic and passive passes. Require steering in every band, a continuous run and no collision. Ignore tooth points and imported scores. |

## Phase 2D Batch 2 decision

The owner approved the first three rows as permanent firsts across days, account sessions, reinstalls and save resets. Each receipt pays 4 XP once. A verified later milestone can recover missed earlier tiers. Automatic opening victories count. Claws practice and bonus missions never qualify.

The owner approved both daily schedules. Each threshold pays once per account per UTC date across sessions, installations and resets. Bugged Out requires a fresh verified garden. Coastline requires steering in each band and counts passed hazards independently of tooth points. Full histories can recover missed earlier tiers. Repeated claims, cross-midnight attempts and identical previously awarded histories are rejected. A new day requires a new attempt and new verified play.

[Verification evidence](xp-integrity.md#phase-3a-automated-acceptance) · [Session limits](backend-and-rewards.md#phase-2d-objective-review) · [Release checks](xp-final-acceptance.md)
