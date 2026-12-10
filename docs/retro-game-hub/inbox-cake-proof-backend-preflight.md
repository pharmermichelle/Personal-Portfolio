# Inbox Hero and Lemon Pound Cake: verified-XP backend preflight

Status: **NOT DEPLOYABLE / review only**. Prepared from read-only production schema inspection, December 2026.

## Confirmed production facts
- Supabase Retro Game Hub project `dxemotgroklcjsbunspg` is active.
- Neither `public.retro_inbox_proof` nor `public.retro_cake_proof` exists in production.
- `public.xp_ledger` contains `user_id`, `game_id`, `source_key`, `source_ref`, `amount`, `rule_version`, `created_at`; it has a unique index on `(user_id, source_key, source_ref)`.
- `public.game_xp_rules` contains `game_id`, `reward_type`, `base_xp`, `step_xp`, `cap_xp`, `min_seconds`, `enabled`, `verification_tier`. No Cake/Inbox rule row matched by game_id in the read-only inspection.

## Frontend RPC contracts (must match exactly)
- Inbox Hero calls `retro_inbox_proof(p_run uuid, p_turn integer, p_action text)`; on turn zero, return `status=ready` and a server-selected `item`. Later responses use `status=played|complete|failed`, `correct`, `lives`, `item`, and `awarded_xp` on terminal receipts. The server must independently validate each answer against its private, fixed message sequence; never trust client-reported correctness.
- Lemon Pound Cake calls `retro_cake_proof(p_run uuid, p_step integer, p_action text, p_target integer)`. Start returns `status=ready`; spawn returns `status=played`, `passer`, `sheriff`, `server_now`, `resolve_at`, `next_spawn`, or `status=spawn_too_soon`; interactions and purchases return authoritative `points` and terminal `status=complete`, `awarded_xp`. The server must validate spawn cadence, passer resolution, affordability, purchase order and completion without trusting local score.

## Required security and release tests
1. Create a migration with the Supabase CLI and stage it in a review PR; do **not** apply hosted SQL as part of this frontend work.
2. Verify authenticated user ownership of run IDs, anonymous/unauthenticated denial, private run state, RLS and EXECUTE grants; protect SECURITY DEFINER paths with explicit auth checks and fixed search_path.
3. Verify replay and duplicate receipt idempotence, parallel calls, step ordering, forged actions/targets, forged timers, cross-account run IDs, UTC-day XP deduplication, and reward-rule disabled behavior.
4. Validate the SQL in isolated PostgreSQL with disposable accounts, then run security advisors.
5. Confirm a recoverable production backup/restore point and obtain **separate explicit authorization** for hosted SQL; deploy backend first.
6. Run signed-in desktop and mobile browser QA with real receipts; verify guest/device-only play still works, account XP matches ledger, and retries do not duplicate awards.
7. Only then request separate approval to merge/publish PR #119 and #120.

**No SQL or production changes are authorized by this document.**

## Reconciled history candidate — release blockers (2026-12-09)

The combined proof/history branch carries the previously reviewed SQL unchanged. It is an integration candidate only. It is intentionally separate from the main-based device-history-only PR #146.

- Draft correction: Inbox and Cake consult game_xp_rules at terminal award time. Missing, disabled, pending-verifier and nonpositive rules award zero; enabled rules are capped by both configured base/cap and original hard limits (10 and 12). Disposable PostgreSQL regression exercises seven independent rule conditions and immutable terminal receipts after rule re-enablement. Reward-rule correction verified: all six workflows passed at b91580a6cb6fce9aa2ea80e7831bbeee2c5ad7f3, including disposable PostgreSQL. Recheck on subsequent exact heads. No production rule rows are created or changed.
- Draft Cake recovery correction: serialize each passer resolution, schedule next spawn only after accepted resolution, reuse the same step on bounded early-response retries, convert late tap rejection into normal resolve, and fall back to device-only play for unreconcilable pending/invalid state or exhausted retries. No timing thresholds loosened. Added mock regression for retry sequence, single-flight, fallback, and restart cancellation; exact-head CI and actual signed-in gameplay remain required.
- Verify original Whack, Inbox and Cake SQL tests in disposable PostgreSQL, and signed-in and guest browser behavior together with the new device history.
- Verify recoverable backup/restore evidence, obtain separate hosted SQL authorization, and verify actual account ledger receipts before publication. No production SQL has been run.

## December 10 migration and session checklist

- Confirm the target schema has Supabase `auth.uid()` and `auth.jwt()`, the `anon` and `authenticated` roles, private schema protection, the expected `game_xp_rules` columns, and an `xp_ledger` unique constraint on `(user_id, source_key, source_ref)`. Review the three RPC signatures, ownership, role grants, search paths and production rule rows against the target before asking for SQL approval.
- Review `20261209010000_inbox_proof.sql` and `20261209020000_cake_proof.sql`. The Whack proof is still review SQL under `docs/retro-game-hub/`. Stage an orderable migration from that reviewed implementation and keep its reward disabled until policy is approved.
- Perform and record a backup restore rehearsal before any production change. After approved SQL, verify the deployed RPCs with two controlled accounts and guest mode, including account switch during an in-flight request, lost responses, replay after a terminal receipt and a duplicate award on the same UTC day. Validate XP against ledger rows.
- Whack now checks the current round and non-anonymous owner on both sides of a successful RPC. A restart cancels client receipt handling and disables retries for the abandoned round. A retry on the current round reuses the original request.
