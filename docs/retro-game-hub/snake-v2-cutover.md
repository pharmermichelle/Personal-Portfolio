# Grass Snake versioned cutover draft

This isolated draft preserves the deployed v1 route and its service-only checkpoint RPC. The authenticated Edge gateway accepts v1 and v2, stamps the requested version into the attempt, and calls the matching service-only RPC. The v2 checkpoint checks the version on the stored attempt. Both routes use the existing lifetime milestone ledger keys and account record lock. Only v2 can reach the daily improvement ledger path.

Release order after separate approvals:

1. Confirm the current database attempt constraints, active Edge source and existing RPC grants. Rehearse both client versions concurrently using an isolated Supabase project. Recheck the exact frontend, gateway and SQL.
2. Apply only the approved additive SQL. Smoke-test v1 while it still uses the existing RPC.
3. Deploy the dual-version Edge gateway and smoke-test v1 plus valid and mismatched v2 attempts in the controlled account context.
4. Publish the approved frontend and verify real play, final receipts, UTC rollover and XP totals. Revert the frontend first if necessary. Keep the dual-version gateway available for already-open v2 sessions and preserve valid receipts. Retain the additive SQL unless separately authorized recovery requires a database change.

The local fixture passed the daily cap, both version paths, rejected a legacy attempt at the new endpoint, and checked final receipt recovery, ownership and UTC rollover. The gateway draft has not been exercised against the hosted service. Fixture timestamps are synthetic and no hosted change was made.

Draft SQL SHA-256: 1ae5c61829d420f76ae6c85df240180f72d313f7214ee021d54a973166c93f72
