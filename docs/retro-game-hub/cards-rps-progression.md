# Higher or Lower and Rock Paper Scissors progression

Both games keep their ten turns and 2 XP daily completion award. A first verified finish establishes the UTC daily baseline. Subsequent finished runs earn 1 XP per newly crossed tier. Higher or Lower uses 4, 6, 8 and 10 correct guesses. Rock Paper Scissors uses 6, 8 and 10 wins. Ties have no score. Account lifetime records survive UTC rollover, and the browser's device best remains where it was. Old daily completion ledger entries still count toward the 2 XP base, even when there is no verified record yet.

Signed-in Higher or Lower receives cards one at a time from a server-shuffled deck. The server chooses the opponent after each Rock Paper Scissors move. The private RPC validates ordered turns, locks by player and game, and records the reward together with the new record. Ledger keys prevent repeated base or tier credits. Account games use a ten-second minimum and at most 250 starts per game per UTC day. Guest games retain local play and device bests. Reloading or starting over ends the current on-screen attempt. A confirmed finish persists, and a lost response can be retried in the run through Check XP.

## Release and rollback

The new code needs `20261129041104_cards_rps_daily_improvement.sql`. It installs the new RPC and retires only the two legacy timing-based reward routes. Review the live legacy definition against the migration and coordinate the website release with the approved hosted SQL cutover. Old pages for these games need a refresh after cutover. If the website must be rolled back, restore the prior legacy allowlist from the pre-release definition in a separately approved SQL change. Keep the new records and ledger credits. The common base ledger key prevents double payment across the cutover.

Repository-to-hosted timestamp mappings are PR #35 `20261129034809` → `20261129040607` and PR #36 `20261129035609` → `20261129040729`. Both are already installed. Apply only the newly approved SQL.

## Verification

Use dedicated accounts on the isolated service. Finish ten turns, improve across a milestone, repeat that score, retry a failed result and compare the ledger and profile. Verify another account cannot see the run and that a new UTC day clears daily eligibility while retaining lifetime records. Browser tests use synthetic results and block external advertisement requests. `tests/supabase/cards-rps-progression.sql` exercises the actual functions in a rollback-only local transaction.

Run `node --test tests/supabase/cards-rps-concurrency.test.cjs` against the isolated `retro-arcade-db` Docker container to verify simultaneous completions and retries on separate authenticated database connections.
