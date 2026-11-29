# Simon Says progression (GH-76)

| Completed rounds | 10 | 15 | 18 | 22 | 20 | 25 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| XP on successive runs in one UTC day | 2 | 5 | 3 | 4 | 0 | 3 |

The example earns 17 XP. The first eligible clear at ten uses the existing daily ledger key. Each new daily record round above ten earns one additional XP. Round 40 ends the run and caps the day's Simon award at 32 XP. The account all-time best and lifetime XP carry forward. Existing device scores stay on-device and never become account proof. Legacy account rounds were not retained before this migration, so the new all-time account field starts with verified runs from this version.

The server issues one additional cue per round and verifies the submitted sequence after a server-timed playback interval. Each account's requests serialize in a transaction. Ledger uniqueness, current-day binding and stored run totals allow retrying lost responses without a second award. The public RPC forwards requests to a private function with fixed search paths, account-owned lookups and private tables. The server caps attempts at 250 per UTC day and prunes that account's old transient runs when a new run starts. Daily and lifetime records are retained.

This is server-validated, timed progression. A browser has to see the cues, so this proof tier does not establish human play and is unsuitable for competitive rankings. Simon continues to contribute to the overall XP ledger. A Simon-specific competitive board is outside this change.

## Local and manual acceptance

- Run the browser suite with ads and external services blocked. Simon-specific cases cover guest continuation, confirmed XP, a lost-response retry, reload, sign-out, and the same ledger total across the game header, hub and profile.
- With the candidate SQL applied only in the isolated Docker database, run the fixtures below. The first uses a rollback-only clock and readiness simulation. The second uses independent database connections and deletes its synthetic account after testing.
- In an isolated mobile session, play a few sequences with touch, reach ten, choose Continue, intentionally miss a cue, replay, and verify the same or lower record yields no award. Reload and open the game in a second browser profile. Verify daily/lifetime totals and that guest play still works with connection errors.

```sh
{ printf 'SET retro.test_only = on;\n'; cat tests/supabase/simon-progression.sql; } |
  docker exec -i retro-arcade-db psql -U postgres -v ON_ERROR_STOP=1
node tests/supabase/simon-concurrency.test.cjs
```

## Release and recovery

Hosted SQL and the GitHub Pages publication require separate approval. Coordinate them in one release window. The migration disables the old Simon-only timing claim to prevent it from bypassing sequence validation. The old page can still play during the cutover, with authenticated Simon rewards temporarily unavailable until the new page is published. Other Classic claim paths retain their existing definitions.

For a rollback, preserve all confirmed ledger entries and records. Restore the old page and, with separate database approval, reinstate the previous Classic RPC definition and disable the Simon RPC. The existing base ledger key prevents any double payment on the rollback day. Keep the private record tables to support a later forward fix.
