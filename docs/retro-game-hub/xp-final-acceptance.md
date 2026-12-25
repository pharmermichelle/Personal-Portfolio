# Final XP acceptance · v1.11.0

Use [all 38 rows of the verification matrix](xp-integrity.md#matrix) as the per-game sign-off sheet. Record build SHA, environment, account aliases, UTC time, device and evidence for each row. These are open release checks. Local evidence alone does not close them.

## Scope and player data

- [ ] Confirm the 36 candidate paths, including the three permanent 4/4/4 schedules. Exercise the other two as disabled defaults until the owner approves both exact schedules. Confirm approval before changing either gate. Never count a fixture override as release coverage.
- [ ] For each row play as a guest and as isolated account A. Verify abandonment, loss, legitimate completion, payout math, duplicate requests, concurrent delivery, offline retry, UTC rollover, account B isolation, A reauthentication, reload, header and Player HQ totals and per-game attribution.
- [ ] Capture previous achievements, equipped rewards, saves, checkpoints, initials and bests. Earn each relevant achievement normally, verify its one-time unlock and any separate XP, then retry, restore and downgrade a score. Confirm unrelated unlocks and legacy saves survive. Exercise games without achievements for unintended unlocks.
- [ ] Test long variable-frame sessions, large ledgers, pagination, expired attempts, second tabs and interruption. Exercise just below and above gateway limits. Confirm safe failure and playable saves. Verify lifetime receipts after clearing device storage, reinstall and a later UTC date.
- [ ] Retest Claws desktop map clicks and practice. Verify Revive's four finale bonuses once each. Recheck Survive death, idle runs, resizing, repeat starts and high refresh rates. Inspect Bugged Out spawn jitter and boss completion and Coastline close passes against the actual sprite boundary.
- [ ] Interrupt Ferret Life during an item run, deposit and chapter transition. Check that the save survives and resumed local progress cannot produce an unverified award. Complete an uninterrupted fresh challenge and confirm no duplicate chapter receipts.
- [ ] Compare Whack-a-Bug hit windows on normal, delayed and jittery networks. Include late, duplicate and out-of-order taps and a dropped response. Verify five accepted targets, 20 seconds and the 10 XP daily maximum. Record legitimate taps lost to latency.

## Isolated validation and physical Android

- [ ] Use a disposable local or free isolated staging database with synthetic users and no production credentials, integrations or analytics. Verify the real authenticated gateway, JWT rejection, RLS, service-only permissions, clock behavior, function bundle imports and CPU budget. Reconcile receipts to ledger, header and HQ.
- [ ] On physical Android Chrome record device model, OS, viewport and browser version. Repeat each game’s touch flow through completion and HQ. Test backgrounding, rotation, slow network, refresh, logout, offline recovery and relaunch. Distinguish hardware results from emulation.

## Migration and rollback rehearsal

- [ ] In isolation snapshot rules, function definitions, grants and per-user totals. Back up the disposable fixture and verify restoration. Apply repository migrations in timestamp order including 20261224 verified runs, 20261225 progress receipts, 20261226 objective review and 20261227 policies. Stop on schema drift or an unexpected enabled rule.
- [ ] Check that only the three approved objective rows changed from pending to enabled, with objective_v1, base 4, step 0 and cap 12. Confirm the two daily rows remain disabled and direct anonymous and authenticated settlement calls fail. Test browser and gateway versions together.
- [ ] Rehearse rollback by disabling affected rules first. Confirm in-flight claims cannot settle. Restore the previous browser and gateway revision, the prior objective function body and grants from 20261226, and the three previous rule snapshots. Preserve all ledger and player data. Never delete credited milestones to reset tests. Reconcile pre/post totals and retry the same receipts after reapplication.
- [ ] Attach evidence, review failures and obtain owner approval before any merge, deployment or production migration.
