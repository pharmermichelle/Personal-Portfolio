# Retro Game Hub engineering guide

Audit baseline `f804a0a6` on main, inspected 2026-11-27. Engineering changes on the development branch are called out separately. The evidence in this guide comes from repository source, Git history, and current Jira tickets. Production was not exercised.

## Start here

- [Architecture and implementation audit](architecture.md)
- [Game-by-game matrix](game-matrix.md)
- [XP, cloud saves and backend security](backend-and-rewards.md)
- [34-game XP and replayability audit](xp-replayability.md) and [Simon reference implementation](simon-progression.md)
- [Progression consistency and candidate priority](progression-consistency.md)
- [UI, accessibility and monetization](ui-and-monetization.md)
- [Testing procedures](testing.md)
- [New game template and acceptance checklist](new-game.md)
- [Prioritized development backlog](backlog.md)
- [Release readiness for PRs #3–#7](release-pr3-7.md)
- [Isolated Supabase baseline](supabase-baseline.md)
- [Progression follow-up](progression-audit.md)

## Existing handoffs

- [Profile product specification](../../RETRO_PLAYER_PROFILE_PRODUCT_SPEC.md)
- [Sprint A engineering continuation](SPRINT_A_ENGINEERING_CONTINUATION_2026-11-22.md) and [RLS audit](SPRINT_A_RLS_AUDIT_2026-11-22.md)
- [Sprint B cloud saves and sharing](SPRINT_B_CLOUD_SAVES_SHARING_2026-11-22.md)
- [Gear Rush redesign](SPRINT_B_GEAR_RUSH_GAMEPLAY_REDESIGN_2026-11-22.md), [mobile rink fix](SPRINT_B_GEAR_RUSH_MOBILE_RED_RINK_FIX_2026-11-23.md), [first-play tutorial](GEAR_RUSH_FIRST_PLAY_TUTORIAL_2026-11-23.md) and [hidden object difficulty](GEAR_RUSH_HIDDEN_OBJECT_DIFFICULTY_FIX_2026-11-23.md)
- [Wardrobe, seasonal rewards and leaderboard release](RELEASE_2026-11-23_MOBILE_WARDROBE_THANKSGIVING_LEADERBOARDS.md)
- [Rewarded hints setup](../REWARDED_HINTS_SETUP.md)

Use dated handoffs for context and check current code and the latest Jira discussion before changing behavior.
