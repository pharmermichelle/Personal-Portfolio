# Release readiness for PRs #3–#7

Integration candidate `42815538` on `retro-game-hub/integration-pr3-7`. The candidate includes the recorded heads of PRs #3–#7. Git merged the documentation overlap in #5 and #6 with no conflicts. The diff contains arcade source, docs, tests and SQL history. It does not touch unrelated portfolio projects, hosting configuration or workflows.

## Verification

- 24 Playwright cases passed with desktop Chromium and Pixel 7 emulation, including navigation for all 34 catalog entries, session reload and logout, XP presentation, and Brick Blitz and Whack-a-Bug saves.
- Eight focused cloud-save regression tests passed. The isolated API integration passed real password auth, token refresh, two-account save ownership, cross-device revision conflicts, and duplicate Heads or Tails and Memory Match rewards.
- Real Chromium against local GoTrue and PostgREST passed hub and Classics reloads, profile sign-in state, tab reopening, logout, Brick Blitz restore, and Whack-a-Bug guest/account separation.
- The 28-file schema history previously replayed cleanly from an empty local database. All 12 recovered or corrected SQL bodies match the read-only hosted history after trimming trailing whitespace. Five Classic/Cornhole RPCs and eight RLS policy fingerprints match hosted definitions. Three repo-only migration versions still need reconciliation before any hosted migration operation. The branch contains no workflow, linked-project configuration, or migration command wired to a release. Hosted external automation was outside repository inspection.

## Merge recommendation

1. Merge #3 first. Before merging #5 or #6, retarget each to `main` and confirm its diff contains only its own changes. Take #5 before #6 and rerun the combined checks after retargeting.
2. Merge #4 independently, after manual feedback layout and mail-client checks.
3. Merge #7 as a source archive after confirming external release tooling does not apply migrations. Keep hosted migration-history reconciliation as its own approval-gated operation.
4. Keep release approval pending hosted GH-7 verification, owner approval of GH-4, and a check of the hosting and migration automation settings. The local candidate is ready for that review.

GH-120 and subsequent work packages are separate from this candidate.

## Follow-up integration

The temporary `retro-game-hub/integration-next` branch also combines PRs #8–#12. Two documentation conflicts were resolved by retaining both smoke and gameplay coverage notes. The final candidate `06aa4cc6` passed 44 Playwright cases, eight focused save regressions, two isolated API integration cases, and the real local Chromium authentication, profile and save checks.

PRs #8–#11 depend on #3 for the browser fixtures. PR #12 depends on #7 for the isolated schema and API fixtures. Retarget these follow-ups after their bases land and inspect each diff before merging. Remaining acceptance work includes hosted GH-7, GH-4 email behavior, cross-surface XP consistency, leaderboard consent and metrics, presence backgrounding, Cornhole eligibility, and deeper mechanics across the rest of the catalog.
