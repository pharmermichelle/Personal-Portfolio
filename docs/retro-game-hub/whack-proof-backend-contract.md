# Whack-a-Bug proof backend — implementation contract (draft)

Status: **not deployed**. The live Retro Game Hub database has no `retro_whack_proof` function or Whack-specific proof tables (read-only checked 2026-12-08). The frontend in PR #117 intentionally falls back to device play when the RPC is missing.

## RPC contract

`public.retro_whack_proof(p_run uuid, p_action text, p_target text DEFAULT NULL) RETURNS jsonb`, callable only by authenticated players. Never accept player IDs, scores, elapsed time, hit counts, or XP amounts from the browser.

- `start`: create an account-owned run, server start time, 20-second duration, and a server-generated schedule of uniquely identified targets. Return `{status:"ready",starts_at,server_now,targets:[{id,lane,offset_ms,duration_ms}]}`. Lanes are integers 0–5, offsets/durations are finite nonnegative/positive milliseconds. The server retains this schedule privately. An idempotent retry of the same run UUID must return the same schedule, not reset the timer.
- `hit`: check `auth.uid()` owns the run; reject unknown/repeated target IDs, hits outside the target's server-clock visibility window, hits on a completed run, and any impossible timing. Record at most one accepted hit per target. Return a stable receipt on duplicate delivery; **do not increment twice**.
- `finish`: reject before the full 20-second server-clock window. Count only accepted server-verified hits. Require at least five distinct hits to qualify for a daily reward; return `{status:"complete",awarded_xp:integer}` (0 when ineligible or the daily reward belongs to another run). Retrying `finish` for a completed run returns its original award receipt, even after UTC rollover. Never trust the browser's displayed score.
- For concurrent starts/hits/finishes, lock the run row and protect the XP receipt with the existing unique index `(user_id,source_key,source_ref)`. Use a fixed game ID `whack-a-bug` and a UTC-day source reference, so a player cannot farm XP by replaying or submitting different run IDs.
- Bound starts per account/day, target count, RPC argument sizes, and storage growth. Keep gameplay available for signed-out players without server rewards.

## Security / schema

Keep proof tables in a non-exposed private schema, with RLS enabled and no direct anon/authenticated table grants. Prefer an authenticated `SECURITY INVOKER` public RPC that calls a private, narrowly scoped `SECURITY DEFINER SET search_path = ''` function when privileged writes are unavoidable. Revoke default PUBLIC EXECUTE; grant only the required wrapper to `authenticated`. Check `auth.uid()` inside privileged code, never take a client-supplied user ID. Use schema-qualified objects and explicit roles. A role named `authenticated` is not sufficient to distinguish anonymous sign-ins: verify the auth identity is a real player per the project’s auth model.


## Existing live reward configuration (read-only, 2026-12-08)

The `public.game_xp_rules` row for `whack-a-bug` currently has `enabled = false`, `verification_tier = 'pending_verifier'`, `base_xp = 0`, `step_xp = 0`, `cap_xp = 0`, and `min_seconds = 0`. **Installing an RPC alone would not authorize an XP payout.** A separately reviewed reward-policy decision and explicit hosted change must enable a positive, capped award after the verifier is proven. Do not silently set reward amounts in a migration or bypass the rule table.

## Isolated acceptance tests (mandatory before migration)

1. Start returns a bounded six-lane schedule; same run ID returns the exact same targets and start time.
2. A valid scheduled hit is accepted once; duplicate hit is stable; unknown target, early/late hit and replay are rejected.
3. Finish before 20 seconds or with fewer than five accepted hits awards zero.
4. Five valid hits after 20 seconds award the configured amount **once per UTC day**; repeat finish and another run cannot duplicate it; next UTC day resets correctly.
5. Parallel hits and parallel finishes cannot double-credit XP.
6. Player B cannot inspect, hit, finish or receive player A’s run. Anonymous callers cannot execute the proof RPC or access proof tables.
7. Server clock is authoritative; forged client score, elapsed time and target ID are ignored.
8. Test account logout/switch, request failure, delayed start, reset, replay and guest fallback in desktop and mobile browser tests.
9. Confirm all current cloud-save, keyboard-accessibility, round-result and ad-layout checks still pass.

## Release gates

1. Generate a timestamped migration using the Supabase CLI in an environment with CLI access; stage and review SQL plus isolated rollback-safe test script. Do not treat this contract as a migration.
2. Confirm a recoverable backup/restore point and run the migration against an isolated database, including security advisors and concurrency tests.
3. Obtain **explicit separate approval** for hosted SQL. Verify the live RPC signature, grants, ownership isolation and XP receipts after deployment.
4. Only then seek separate frontend publication approval for PR #117 and verify the public deployment.

The frontend's target coloring is visual only; XP is based on server-verified hit count, not red/green client scoring.
