# Prioritized development backlog

## Jira

The [GH project](https://michellew-team.atlassian.net/browse/GH-4) was accessible on 2026-11-27. All 119 issue summaries and the recent comments for GH-4, GH-7, GH-52 and GH-64 were reviewed. GH-4 was the only In Progress item. Its latest feedback requests matching styling and one row for Buy a Coffee, Report a Bug and Suggest a Game. Earlier comments describe a shared form with device/browser fields, an email draft and optional manual screenshot attachment. GH-7 and GH-64 are In Review. GH-52 is To Do despite a comment describing the Heads or Tails implementation and rollback checks. Confirm pending manual testing before interpreting these statuses as verification.

Use To Do for pending work, In Progress during active implementation, and In Review when the implemented ticket is ready for owner testing. The owner controls Done.

| Priority | Work package | Acceptance evidence |
| --- | --- | --- |
| P0 | Auth persistence and account isolation ([GH-7](https://michellew-team.atlassian.net/browse/GH-7), [GH-8](https://michellew-team.atlassian.net/browse/GH-8)). | Restore on reload and cross-page navigation, clear on logout, prevent stale save operations from overwriting the current session, and verify across tabs and supported sign-in methods. |
| P0 | Reconcile missing backend schema and enforce per-game XP rules ([GH-19](https://michellew-team.atlassian.net/browse/GH-19), [GH-42](https://michellew-team.atlassian.net/browse/GH-42), [GH-52](https://michellew-team.atlassian.net/browse/GH-52), [GH-64](https://michellew-team.atlassian.net/browse/GH-64)). | Review authoritative migrations in an isolated environment. Test equal/lower replays, concurrent claims, retry after lost response, incremental improvements and UTC rollover. Confirm existing balances and game-specific rules. |
| P0 | Cloud save reliability and ownership ([GH-37](https://michellew-team.atlassian.net/browse/GH-37), [GH-43](https://michellew-team.atlassian.net/browse/GH-43)). | Verify device conflicts, offline recovery, pending writes on logout, owner-only access and separation of guest data. |
| P1 | Browser regression coverage ([GH-116](https://michellew-team.atlassian.net/browse/GH-116)). | Add repeatable desktop/mobile tests for auth, game completion, navigation, progression and saves with synthetic state and blocked live ads. Add staging contracts after database baselines are available. |
| P1 | Profile statistics, presence and leaderboards ([GH-20](https://michellew-team.atlassian.net/browse/GH-20), [GH-24](https://michellew-team.atlassian.net/browse/GH-24), [GH-36](https://michellew-team.atlassian.net/browse/GH-36)). | Validate totals against committed awards, eliminate ledger pagination undercounts, reconcile the Classics presence allowlist, and test consent and public fields. |
| P1 | Shared mobile UI and performance ([GH-4](https://michellew-team.atlassian.net/browse/GH-4), [GH-30](https://michellew-team.atlassian.net/browse/GH-30)). | Test matching feedback controls, no page overflow, visible focus, touch targets, reduced motion, and representative game loading. Fix the stale 17-game fallback count and inspect the unused Survive thumbnail reference. Preserve the selected Classic mode in shared URLs, which currently use the pathname only. |
| P2 | Monetization ([GH-38](https://michellew-team.atlassian.net/browse/GH-38) through [GH-41](https://michellew-team.atlassian.net/browse/GH-41)). | Run consent and no-fill tests with mocks, protect gameplay and review real aggregate metrics through approved reporting. |
| P2 | Retention, wearable rewards and seasonal events ([GH-119](https://michellew-team.atlassian.net/browse/GH-119)). | Preserve existing inventory and verify event eligibility, one-time claims, equip persistence and accessible feedback. |
| P3 | Hangout, catalog and social features ([GH-48](https://michellew-team.atlassian.net/browse/GH-48), [GH-50](https://michellew-team.atlassian.net/browse/GH-50), [GH-118](https://michellew-team.atlassian.net/browse/GH-118)). | Stage multiplayer and friend features behind privacy controls. Add games with original assets, accessible controls, measurable retention and documented progression. Track referrals, Facebook sharing, challenges, achievements and retention analytics as separate work packages. |

## Arcade audio roadmap

| Phase | Scope | Acceptance |
| --- | --- | --- |
| 1 | Shared Web Audio engine, four original synthesized soundtracks, shuffle, independent music and effects settings, and shared routing for existing game sounds. | Every catalog game exposes the same settings. Preferences remain on the device. Audio waits for interaction, yields to rewarded ads and background tabs, and stays out of portfolio pages. |
| 2 | Playtest and balance the original soundtracks and existing effects. Consider dedicated sound cues in games that currently have none. | Check physical mobile Safari and Android, balance perceived loudness, and retain accessible mute and volume controls as the library grows. |
