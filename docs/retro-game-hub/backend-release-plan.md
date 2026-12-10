# Retro Game Hub — backend completion and release plan
Updated 2026-12-08. This document is planning only: **no production SQL or frontend deployment authorized**.

## What is complete
- Whack-a-Bug frontend proof integration ported onto current gameplay in draft PR #117, preserving keyboard controls, save integration, result panel and guest fallback.
- SQL implementation staged at `supabase/migrations/20261210165412_whack_proof.sql` (versioned for separate approval), contract at `docs/retro-game-hub/whack-proof-backend-contract.md`, isolated SQL security assertions at `tests/supabase/whack-proof-contract.sql`.
- GitHub static review, arcade regression and performance checks passed on earlier heads; recheck newest head before approval.
- Read-only production audit confirmed `retro_whack_proof` absent and Whack reward rule disabled (zero XP).
- Cards/RPS draft PR #114 has three green workflows, but hosted proof backend is not deployed.

## Phase 1 — complete before asking for hosted SQL approval
1. **Choose an isolated database environment**. Supabase development branch incurs charges and requires explicit cost agreement. Alternatively use a disposable local Supabase/PostgreSQL setup. Do not use production as a test database.
2. Generate the real migration with the installed Supabase CLI (check `supabase --help`, `supabase migration new --help`); promote the reviewed SQL into that migration. Keep XP rule disabled.
3. Run SQL security checks and behavioral tests with two disposable authenticated users and an anonymous caller: same-run retries, 10 targets, early/late hit, duplicate hit, unauthorized run, finish before 20 seconds, fewer than 5 hits, 5+ hits, simultaneous hits and finishes, UTC midnight, disabled rule, and enabled positive capped rule in isolation only.
4. Review private-schema permissions, `SECURITY DEFINER` ownership, `auth.jwt()` anonymous-user handling, RLS and Supabase security advisors. Confirm no direct table grants.
5. Verify a **recoverable production backup/restore point** and rollback strategy. SQL tests passing does not authorize deployment.

## Phase 2 — approvals and release
6. Agree on Whack-a-Bug XP amount and cap based on hub economy. Production `game_xp_rules` currently has `enabled=false`, `base_xp=0`, `cap_xp=0`. Reward-policy changes require explicit approval and should be separate from proof schema deployment.
7. Request explicit approval for the exact SQL migration after isolated tests and backup evidence. Apply migration to production, verify RPC signature, authenticated-only access and disabled-rule behavior.
8. Request separate approval to enable the reward policy and publish PR #117. Verify GitHub Pages deployment commit, signed-in reward receipts, guest play, mobile/desktop, cloud saves and no duplicate XP. Keep a quick rollback option.

## Remaining open PRs / order
- **#117 Whack**: finish above, then release.
- **#114 Cards/RPS**: isolated backend tests, migration and policy approvals, frontend release.
- **#85 Batch A**: superseded Whack integration; port Inbox Hero and Lemon Pound Cake individually from the old branch onto current main. Do not merge old files wholesale. Choose Your Adventure should move to portfolio-only, without game-hub XP/theme; build the nurse-triage story separately.
- **#55 Memory Match**: verify restore point, two QA accounts, isolated SQL and save/XP proof, then release.
- **#42 Grass Snake**: isolated daily improvement and gateway validation.
- **#43 Rink Putt**: finish multi-hole stroke proof before SQL or XP.
- **#39 Audio**: four soundtrack scores already salvaged in merged #116; port playback/settings onto current shared audio without replacing newer engine. Close old PR only after remaining work is preserved.

## Exit criteria
No XP feature is marked complete until its SQL and policy are approved, deployed, tested with real signed-in accounts, and the exact frontend commit is publicly verified. Close superseded PRs only after preserving their remaining unique work. Track the remaining work as explicit issues or follow-on PRs rather than deleting it.
