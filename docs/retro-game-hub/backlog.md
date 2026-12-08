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

## Next round: save-release verification and portfolio handoff (2026-12-08)

Release baseline: PRs #101–#104 merged into main, with passing PR-head GitHub Actions. **Passing PR checks and a merge do not prove GitHub Pages production deployment or browser behavior.** Verify current production commit, public asset content and live gameplay before marking complete.

| Priority | Work package | Acceptance / evidence |
| --- | --- | --- |
| P0 | Verify deployed revision for #101–#104 | Confirm successful Pages deployment after merge commit `7dd42e28e5fb1d2de37f0861ce8351c5a3ad0bee` or a later main revision containing all four changes; compare public game scripts against committed changes; capture deployment URL/run and verification time. |
| P0 | Inbox Hero checkpoint | Play, save, reload, continue, New Run, repeat after a corrupted/disabled storage case. Confirm progress and no duplicated rewards. |
| P0 | Lemon Pound Cake checkpoint | Upgrade at least two categories, reload mid-run, verify purchases/points and controls, finish run, reload completion, restart and reload again; test invalid/blocked localStorage. |
| P0 | Survive 2026 personal records | Complete two runs with different scores and survival times; reload; confirm both bests persist independently, fresh runs still start fresh and storage failures do not interrupt play. |
| P0 | Coastline Cruiser leaderboard | Submit a top-five score, reload, test malformed saved JSON, disabled storage and initials validation; verify no game-start crash. |
| P1 | Complete 34-game acceptance matrix | Update `game-acceptance.csv` with tested device/browser, commit SHA and evidence for desktop/mobile gameplay, save/restart, XP receipts, guest/account isolation, and leaderboard where relevant; do not mark unrun tests passed. |
| P1 | Inventory remaining save gaps | Re-audit the live catalog including Retro Classics modes; distinguish run-resume, level checkpoint, best record, device-only, cloud-backed and intentionally no-save. Prioritize real data-loss defects over adding saves to short sessions. |
| P1 | Accessibility and shared UX | Check mobile touch targets, no horizontal overflow, sound/mute settings, reduced-motion, focus visibility and understandable save status; file separate focused PRs for defects. |
| P2 | Professional portfolio next phase | Review Patient Care Journey, Community Operations Console and Safety & Incident Management for realistic workflow, synthetic-data disclosures, onboarding, mobile usability and case-study clarity; prioritize demonstrable healthcare/technical operations value. |
| P2 | Web design showcase preparation | Scope separate sample sites for a sports team, boating charter, handmade crafts store and dining-table information guide; establish accessibility, responsive layouts, original assets and project writeups before implementation. |
| P2 | Productivity app preparation | Review Rambling source and define a safe integration plan; scope cat-food calorie calculator with explicit input assumptions and unit tests. |

Release guardrails: keep merges sequential; verify latest head and CI before each merge; never run hosted SQL, alter production auth/RLS or grant XP based on restored client save state. Record failed and untested scenarios explicitly. No additional arcade titles until save and acceptance gaps are resolved.
