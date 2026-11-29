# Memory Match account runs

This change builds on PR #52. The signed-in board and its receipts use the new authenticated RPC. Guest play uses the existing device board. The game keeps the existing 2 XP daily maximum, eight matches, and ten-second minimum. The UTC date and lowest completed tries are recorded on the server. Older scores lack a verified account run and are not imported.

## Manual QA on an isolated environment

1. Play as a guest, then sign in with a dedicated QA account. Start an account board, reveal a card, and reload. Check that the same card is still visible. Repeat with a mismatch, then dismiss it and continue.
2. Open a second browser with the same account and confirm that the board resumes. Use another account and verify its board and records are independent. Sign out and confirm guest play resumes separately.
3. Finish a first eligible board after at least ten seconds. Expect 2 confirmed XP for the run and 2 for the UTC day. Interrupt the request and use Retry account sync. Reload and confirm the account shows the same receipt. Another completion the same UTC day earns 0; fewer tries can still improve the records.
4. After UTC rollover the daily best starts fresh and the lifetime best remains. The next eligible run can earn 2 XP. Confirm that the shared header and profile reflect the credited XP.

Review the migration against the target project schema before approving deployment. Apply only this new migration before publishing the client, and verify guest and authenticated play. If the client needs to roll back, restore the previous frontend and retain the added tables and credited ledger rows. The legacy completion route shares the same daily ledger key.
