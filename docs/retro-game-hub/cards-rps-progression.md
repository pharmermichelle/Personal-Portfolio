# Higher or Lower and Rock Paper Scissors progression

Both games keep their ten turns and 2 XP daily completion award. A first verified finish establishes the UTC daily baseline. Subsequent finished runs earn 1 XP per newly crossed tier. Higher or Lower uses 4, 6, 8 and 10 correct guesses. Rock Paper Scissors uses 6, 8 and 10 wins. Ties have no score. Account lifetime records survive UTC rollover, and the browser's device best remains where it was. Old daily completion ledger entries still count toward the 2 XP base, even when there is no verified record yet.

Signed-in Higher or Lower receives cards one at a time from a server-shuffled deck. The server chooses the opponent after each Rock Paper Scissors move. The private RPC validates ordered turns, locks by player and game, and records the reward together with the new record. Ledger keys prevent repeated base or tier credits. Account games use a ten-second minimum and at most 250 starts per game per UTC day. Guest games retain local play and device bests. Reloading or starting over ends the current on-screen attempt. A confirmed finish persists, and a lost response can be retried in the run through Check XP.

## Release and rollback

Apply the separately approved `20261129041104_cards_rps_daily_improvement.sql` before releasing the frontend. It adds the new proof RPC and retains the legacy route so old tabs can finish while new clients use ordered server proof. Recheck both routes against the same UTC-day ledger key before opening the cutover window. If the website needs rollback, revert the frontend and keep the additive database state and valid credits. Any later retirement of the legacy route requires a separate approval.

Repository-to-hosted timestamp mappings are PR #35 `20261129034809` → `20261129040607` and PR #36 `20261129035609` → `20261129040729`. Both are already installed. Apply only the newly approved SQL.

## Verification

Use dedicated accounts on the isolated service. Finish ten turns, improve across a milestone, repeat that score, retry a failed result and compare the ledger and profile. Verify another account cannot see the run and that a new UTC day clears daily eligibility while retaining lifetime records. Browser tests use synthetic results and block external advertisement requests. `tests/supabase/cards-rps-progression.sql` exercises the actual functions in a rollback-only local transaction.

Run `node --test tests/supabase/cards-rps-concurrency.test.cjs` against the isolated `retro-arcade-db` Docker container to verify simultaneous completions and retries on separate authenticated database connections.

## Hosted preflight (2026-12-08, read-only)

The connected Retro Game Hub Supabase project was ACTIVE_HEALTHY. Its migration history stops at the existing Cornhole record-summary migration `20261129134904`; the Cards/RPS migration `20261129041104` is **not installed**. The existing `public.xp_ledger` and `public.retro_classic_daily_xp(text,text)` are present; `classic_match_private.records` and `public.retro_classic_match_progress(text,text,uuid,integer,integer)` are absent. A read-only query found **zero current ledger receipts** for `higher-or-lower` and `rock-paper-scissors` at the time checked. This is a point-in-time observation, not a guarantee about future credits.

The legacy Classic daily XP RPC uses the same `classic_daily_play_v1` source key and `game:UTC-day` reference as the new match migration, so its existing receipt deduplication contract is preserved. **Not yet verified:** a recoverable hosted backup, isolated SQL/concurrency verification against the production-equivalent schema, migration security advisors, and actual dual-route hosted behavior. Do not run hosted DDL or merge/publish the frontend until separately authorized and these checks are complete.
