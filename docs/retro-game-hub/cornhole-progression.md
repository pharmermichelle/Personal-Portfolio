# Cornhole progression records

Signed-in players see the most wins in a single tournament today and across all time, confirmed XP today, and confirmed XP for the active or resumed tournament. Today's wins use the existing UTC date attached to authenticated throw results. Legacy undated throws can contribute to lifetime best. The display keeps historical XP and saves in place.

The existing throw RPC still controls XP and wearables. Only the first attempt at each opponent each UTC day qualifies for one XP per net point. Improving daily tournament placement grants the difference between the prior rewarded tier and the new 2, 6 or 10 XP tier. The panel shows the next opponent that has yet to be attempted.

Use migration `20261129041102_cornhole_record_summary.sql` only after owner approval. It requires the private summary schema already installed by PR #36. The owner-recorded mappings are PR #35 repository `20261129034809` → hosted `20261129040607` and PR #36 repository `20261129035609` → hosted `20261129040729`. Preserve those mappings and apply only the newly approved SQL. This is an additive read-only RPC, so the frontend can be rolled back independently.

On an isolated service, resume an active tournament, finish a scoring end, repeat an opponent, advance to another opponent and check the progression panel. Compare the confirmed amounts with the ledger. Open the tournament in a second session and sign out to verify account isolation and guest recovery. The rollback-only SQL fixture is in `tests/supabase/cornhole-record-summary.sql` and browser coverage is in `tests/browser/cornhole-progression.spec.js`.
