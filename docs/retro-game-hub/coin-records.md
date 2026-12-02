# Heads or Tails record panel

This follow-up reuses the Simon progression panel. The new authenticated, read-only RPC reports today's best completed score and confirmed XP plus the all-time best among recorded completed runs. It derives the day from the server's UTC clock. The daily total uses the existing ledger keys, including base awards issued before server-verified Coin records were available. Unfinished runs and other accounts are excluded. The game displays its current run's confirmed award separately.

The 2 XP base and +1 per improved point are unchanged. The previous completion and replay checks now also assert the panel's record and XP values. Records from before the server-recorded version cannot be reconstructed from local bests. Guest play and approved ads use their existing paths. If the summary is temporarily unavailable, play and confirmation continue through the existing reward RPC.

Apply the read-only function migration only after separate hosted approval and before publishing the panel. A frontend rollback leaves the XP ledger and Coin records unchanged. The isolated rollback fixture verifies cross-day totals, unfinished-run exclusion and account access.
