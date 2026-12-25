# Final XP acceptance · v1.11.0

Use [all 38 rows of the verification matrix](xp-integrity.md#matrix) as the per-game sign-off sheet. Record build SHA, environment, account aliases, UTC time, device and evidence for each row. These are open release checks. Local evidence alone does not close them.

## Owner pass · isolated staging and physical Android

1. Use a disposable free staging project and a schema-only export supplied by the owner. Compare its migration history and definitions with the 36-file main baseline. Stop on drift. Apply the five candidate migrations below in order. Verify all 38 routes against the matrix with synthetic accounts A and B. Never use production keys or personal records.
2. On Android Chrome open the isolated candidate URL in a fresh browser profile. Set Android Remove animations on, enlarge text and launch both games as guest. Tap tower spots and steer both ways. Expect usable controls without clipping, local play and no account XP. Restore normal motion and repeat.
3. Sign in as A and note HQ totals. In a fresh Bugged Out garden place all four unlocked towers. Start each wave, upgrade between waves and defeat the wave-five boss. Expect cumulative gains of 2, 4, 6, 8 and 10 XP. Losing or leaving mid-wave must not pay that wave.
4. Start Coastline with a ready challenge. Steer in each band, pass 10, 25 and 50 traffic hazards in one continuous drive and ignore tooth points. Expect cumulative gains of 2, 4 and 6. Crash and replay after a cold start to check challenge readiness. Report any missed eligible threshold with timestamps.
5. Reload HQ and check both rows and a combined increase of 16. Repeat on the same UTC date, including a fresh browser profile. Expect zero extra XP. Switch to B, confirm its independent totals, then return to A. After UTC midnight submit a stale attempt and start new play. Only fresh verified play may earn the daily tiers again.
6. Confirm the three permanent schedules each stop at 12 across a second date and cleared test storage. Verify badge, record and save changes against the matrix. Record failures with game, device, UTC time and expected versus observed totals. Prioritize the 13 Mobile and 11 Keep gaps before sign-off.

## Automated results

[Local evidence](xp-integrity.md#phase-3a-automated-acceptance) covers paths, ledger isolation, synthetic clock and browser cases, signed-in reloads, official badge boundaries and transactional migration rehearsal. All checkboxes below remain separate owner acceptance gates.

## Scope and player data

- [ ] Confirm all 38 enabled schedules in staging, including the three permanent 4/4/4 schedules and the two approved daily schedules.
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

- [ ] In isolation snapshot rules, function definitions, grants and per-user totals. Back up the disposable fixture and verify restoration. Apply repository migrations in timestamp order including 20261224 verified runs, 20261225 progress receipts, 20261226 objective review, 20261227 policies and 20261228 daily activation. Stop on schema drift or an unexpected enabled rule.
- [ ] Check the three lifetime rows use objective_v1, base 4, step 0 and cap 12. Confirm the final migration changes only the two daily rows, base 2, step 0 and caps 10 and 6. Confirm direct anonymous and authenticated settlement calls fail. Test browser and gateway versions together.
- [ ] Rehearse rollback by disabling affected rules first. Confirm in-flight claims cannot settle. For a Phase 2E reversal restore the 0519082 browser and gateway, keep the 20261227 function and restore the two pre-activation rule snapshots. For a full candidate rollback before commit use transaction rollback. After commit rehearse a reviewed forward repair using the captured baseline definitions and grants. Keep additive schema and player records intact. Preserve all ledger and player data. Never delete credited milestones to reset tests. Reconcile pre/post totals and retry the same receipts after reapplication.
- [ ] Attach evidence, review failures and obtain owner approval before any merge, deployment or production migration.
