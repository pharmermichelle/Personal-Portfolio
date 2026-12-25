# Backend, XP, and security

See the [38-game XP integrity matrix](xp-integrity.md) for current fixture coverage and remaining release checks.

Baseline reviewed: `main` at `f804a0a6` (November 26, 2026). Status here is based on repository source and migration history. The November 22 [RLS audit](SPRINT_A_RLS_AUDIT_2026-11-22.md) and November 23 [release notes](RELEASE_2026-11-23_MOBILE_WARDROBE_THANKSGIVING_LEADERBOARDS.md) record earlier live checks. Treat those as dated evidence. Current live schema, account behavior, data, and deployment were outside this audit.

## Account data and feature status

| Area | Repository evidence | Status and next verification |
| --- | --- | --- |
| Authentication | The hub, game header, and profile use Supabase Auth. The GH-7 commits `98a6357a`, `7dec0275`, and `cf9b25e9` add persistent browser sessions and restoration handling. | Implemented. Test refresh, navigation, expired tokens, sign-out and account switching with disposable users. Provider flags, email delivery, and mobile OAuth redirects require environment-specific testing. |
| Profiles and account stats | Profile reads owner-filtered activity, saves, ledger XP, and verified score rows. It discards stale stats requests and renders partial results on query errors. | Partial. Score and rank coverage are incomplete. Browser-side ledger sums use unpaginated selects, which can undercount at the configured API row cap. Move aggregation behind an owner-scoped endpoint after verifying the backend baseline. |
| Game saves | [Save service](../../retro-save-service.js) has versioned payloads, separate guest and account storage, a pending offline copy, revision-conditional updates, and explicit import/conflict choices. Adapters are checked in for Acorn Ascent, Cut the Cheese, Claws vs. Paws, Neon Pong, and Brick Blitz. Cornhole has a separate guest save and account replay via `cornhole_resume`. | Partial. Test reload, offline recovery, cloud restore on another device, and account isolation. Review save operations that continue after a fetch for an earlier account. A failed cloud read during conflict recovery currently falls back to the same value as an absent row. Preserve both versions until a successful read confirms the cloud state. |
| Time and visits | Shared game header sends focus/visibility-aware presence. The latest checked-in presence migration bounds heartbeat credit and resets the cursor on resume. Its 20-game allowlist predates the 14 Classic IDs now in the client allowlist. | Estimated focused-page time. Classics presence has a source/schema mismatch. Verify the current RPC before relying on Classic time or enabling related standings. |
| Leaderboards | [Leaderboard UI](../../retro-leaderboards.js) reads the opt-in preferences and calls `arcade_leaderboard`. Checked-in SQL returns an alias and bounded metrics for overall/per-game XP and time, per-game eligible level, and Snake survival. It labels timing-based proof. | Partial. Treat standings as metric-specific. Full verified score competition and game-specific coverage are unverified. Test opt-out and anonymous visibility, and check the query plan on representative staging data. |
| Avatars and cosmetics | Avatar UI, inventory and equipped cosmetics, owner-scoped equip policies, and server-triggered wardrobe grants are checked in. | Implemented for listed rewards. Test ownership, slot compatibility, reload, and rendering on another device. |

The checked-in migrations are incremental and reference existing tables such as `profiles`, `game_saves`, and `earned_badges` without a reproducible base schema. The [isolated SQL tests](../../tests/xp-integrity.cjs) exercise selected reward functions on synthetic supporting tables. Validate migration replay on a disposable database once the baseline is recovered. Recover the authoritative schema and function definitions into a reviewed, sanitized development baseline before running local integration tests or proposing reward migrations.

The onboarding branch adds account-epoch guards to the five pilot games and makes Sync Options preserve pending saves when the cloud read fails. Local regression checks cover those cases. Cross-device staging checks remain pending.

## XP and reward rules

The server ledger is the source for account XP. Client storage, cloud-save payloads, elapsed browser time, and displayed scores grant no account XP. The checked-in ledger enforces positive bounded amounts and uniqueness on `(user_id, source_key, source_ref)`. Existing claim SQL locks attempt or record rows where appropriate and uses conflict-safe ledger inserts. Preserve source identifiers and rule versions when fixing old grants or adding new game modes.

| Game or group | Current rule visible in source | Evidence |
| --- | --- | --- |
| Acorn Ascent | First clear of levels 1–10 grants twice the level number. All ten unlock the completion badge and shirt. | Edge Function replay verifier and dedicated claim SQL. |
| Cut the Cheese | First clear grants `min(25, 4 + 2 × level)` after a 3-second server gate. | Dedicated claim SQL. |
| Fallen Grid | First clear through level 30. Starts at 4 XP, increases by 1 per level, caps at 18 XP, with an 8-second minimum. | Catalog and timed claim SQL. |
| Rink Putt | First clear through level 10. Starts at 5 XP, increases by 1 per level, caps at 15 XP, with a 6-second minimum. | Catalog and timed claim SQL. |
| Hockey Gear Rush | First clear through room 15. Starts at 5 XP, increases by 2 per room, caps at 15 XP, with a 6-second minimum. Cosmetics are gated to rooms 5, 10, and 15. | Catalog migrations and wardrobe trigger. |
| Brick Blitz | First clear through level 12. Starts at 3 XP, increases by 1 per level, caps at 12 XP, with a 12-second minimum. | Catalog and timed claim SQL. |
| Grass Snake | First attempt can earn milestones from 10 seconds. Later attempts must reach at least 60 seconds and exceed the account best in 10-second steps. Each new eligible step grants 1 XP. | Checkpoint SQL, row locks, unique lifetime milestones. This rule uses the lifetime record. |
| Neon Pong | Completed matches grant +1 at three points, +1 at five points, +3 for a win, and +1 for improving the lifetime rally best. One grant per eligible event per attempt. | Match claim SQL (timed). |
| Heads or Tails | 2 XP for ten flips once daily, then 1 per point above the prior daily best. | `retro_coin_daily_xp`, migration 20261126141935. |
| Backyard Cornhole | Net points on eligible daily matches and incremental placement bonuses. | `cornhole_xp_throw`, migration 20261126021925. |
| Simon Says | 2 at round ten, then 1 for each new daily round through 40. | `retro_simon_progress`, migration 20261129034809. |
| Other 11 Classics | 2 XP on first completion each UTC day after ten seconds. | `retro_classic_daily_xp`, migration 20261129034809. |
| Five Phase 2B games | Verified deal wins, completed drop boards and shifts use the existing daily policy. Snowbound uses survival milestones. | [Candidate contract](#phase-2b-verified-runs), isolated fixtures only. |
| Inbox Hero and Lemon Pound Cake | Daily completion replay | 10 and 12 XP respectively, once per UTC day. |
| Four Phase 2D games | [Progress receipts](#phase-2d-progress-receipts) | One daily round policy and three lifetime milestone schedules. |
| Remaining five games | Disabled | Only daily ceilings are approved. |

Overall account level is `floor(sqrt(total_xp / 50)) + 1`. Inventory shirts are granted from ledger-derived levels 2–50. The seasonal presence path has its own event rules and should remain independent of XP.

For daily personal-best rewards, compute the award in a transaction from the server-attested result and the previously rewarded milestone for the authenticated player, game, and server-defined UTC day. Use a locked daily record (or an equivalent atomic operation) and stable unique ledger keys. Update the recorded milestone and ledger together. A tied or lower result awards zero improvement XP. A separate first-completion grant applies only where the game already defines it. Stage tests should cover first, tied, lower, and higher results, duplicate submissions, simultaneous completions in either order, retry after a lost response, refresh, wrong account, and midnight rollover.

## Security standards and release checks

- Use a publishable or legacy anonymous key in the browser, and keep privileged keys only in managed server secrets. Never log tokens, credentials, or personal data.
- Enforce ownership with RLS and explicit role grants on every private browser-facing table. Verify anonymous access and two-account isolation on a disposable backend. Include both read checks and mutation checks.
- Derive identity server-side from authenticated context. Keep reward writes in narrow server-controlled operations. Review RPC privileges, fixed search paths, input bounds, and transaction behavior. Use explicitly scoped caller permissions and minimal output for public metrics.
- Preserve player data, ledger entries, saves, and existing configuration. Test additive schema changes against representative sanitized staging data. Production data changes and migrations require explicit owner approval.
- Recover the missing baseline first. Then verify auth redirects and recovery, save revision conflicts, reward dedupe, public opt-in behavior, and query plans. Use [historical cloud-save QA notes](SPRINT_B_CLOUD_SAVES_SHARING_2026-11-22.md) for the original pilot scenarios.

## Phase 2B verified runs

The owner approved the five integration approaches proposed in Phase 2A. These are draft changes. The server functions, migration and clients have not been deployed. No verifier for the other eleven games was enabled.

[Client](../../retro-verified-run.js) → authenticated [retro-rewards gateway](../../supabase/functions/retro-rewards/index.ts) → [replay](../../supabase/functions/retro-rewards/replay.mjs) → [service-only transaction](../../supabase/migrations/20261224000000_verified_arcade_runs.sql) → account ledger. The gateway resolves the owner from the session. Browser-supplied XP, local records and elapsed wall time are never accepted as awards.

| Game | Evidence required for settlement | Existing policy reused |
|---|---|---|
| Solitaire | Server-issued deal. Replay draws, waste recycling and legal moves through all four complete foundations. Undo removes the reverted action. Restart clears proof and retains the opening. | Classics daily completion |
| FreeCell | Server-issued deal. Replay legal reserve, tableau and foundation transfers with actual capacity and sequence rules. Require all 52 cards on foundations. | Classics daily completion |
| Snowbound Sprint | Replay the issued slope at 60 steps per active second with recorded steering changes through an actual collision. Pause adds no steps. | Grass Snake survival milestones |
| Plinko | Server locks each of five sequential aim positions before releasing its individual seed. Recompute every fixed-step landing and require the corresponding bins. | Classics daily completion |
| Neon Dispatch | Replay server-seeded symbols, deadlines, station choices, timeouts and exit durations until all three lives are spent. Require a successful delivery to exclude idle shifts. | Classics daily completion |

Daily completion uses the existing ten-second server gate, 2 XP once per game per UTC date and the same `classic_daily_play_v1` ledger reference. Attempts spanning UTC midnight do not carry over. These games were not added to the older timing-only RPC. Snowbound credits 1 XP per new ten-second milestone on the first completed run. Subsequent completions must reach at least 60 seconds and exceed the previous record in ten-second steps. Only completed descents settle. Unlike a local best, an abandoned attempt cannot grant milestones.

The Edge handler stores the authoritative challenge in `reward_attempts`. Service-only SQL binds user, game, version, expiry and attempt. Starts are limited to twelve per game and owner per minute. A transaction serializes settlement per owner and game, locks the attempt and uses the existing ledger uniqueness constraint. Repeated completion returns zero new XP. The client reuses its attempt on transient retry and refreshes the shared header from the ledger. The same rows feed Player HQ.

### Operational limits

- Guest play, local scoring and existing account saves remain independent. A game already underway before account setup cannot be retroactively credited. Bounded setup and drop waits fall back to local play. An interrupted or expired run may have no account receipt. The existing 30-minute attempt expiry, 160,000-character request limit and 12,000-action replay cap apply.
- A valid replay demonstrates rule-consistent play, not a human operator. Timing and award ceilings limit farming. No competitive leaderboard trust is implied.
- Before any separate release approval, validate the actual hosted schema, service permissions, browser authentication, CORS and packaging of the shared game rule modules in an isolated staging environment. The additive migration must precede gateway and client activation. No production rollout is part of this audit.

## Phase 2C daily endings

The [candidate migration](../../supabase/migrations/20261224000000_verified_arcade_runs.sql) extends the unapplied Phase 2B gateway. Only the two pending zero-value ending rules become `daily_replay_v1`. Settlement checks the enabled rule and its cap under a shared row lock. Inbox retains `inbox_proof_daily_v1` and Cake retains `cake_proof_daily_v1`. The reference is the game ID followed by a colon and the UTC date. The existing ledger uniqueness constraint prevents overlapping attempts from stacking rewards.

[Eligibility and source policies](xp-integrity.md#phase-2c-batch-1) come from the earlier candidate proofs. Do not install the earlier RPCs alongside this gateway. A fresh authenticated start is required. Existing partial saves remain playable locally. Expiry after 30 minutes, crossing UTC midnight, switching accounts or losing the challenge can leave a local completion without XP. Server replay verifies rule consistency and limits daily awards. It cannot establish human input. GH-154 backup, hosted integration and release approval gates remain open.

## Phase 2D progress receipts

The [client](../../retro-progress.js) uses the signed-in session and the existing authenticated `retro-rewards` gateway. [Game validation](../../supabase/functions/retro-rewards/progress.mjs) runs before the [service-only settlement function](../../supabase/migrations/20261225000000_progress_receipts.sql). The gateway supplies the owner and derives milestone eligibility. Client-supplied XP, scores, chapter flags and device records confer no entitlement.

- The migration depends on the Phase 2B challenge column. It converts only untouched pending rules. Settlement reads the enabled policy under a shared lock and serializes changes per owner and game. Only one attempt stays open, including across tabs. Starts are limited to 12 per minute. A new start revokes the previous attempt. The ledger combines `progress_v1:<game>` with a date and attempt for Whack or a permanent milestone number for the other games. A valid second-tier replay can recover a missing first receipt once.
- Whack issues a randomized six-lane schedule. A server timestamp must fall inside each target's window. Only five distinct valid hits are written. Claims require the full 20 seconds, the same UTC date and an unexpired one-minute attempt. High latency can miss narrow windows. Guest rounds and local high scores remain independent.
- Wizard and Garden replay ordered inputs from zero with a 12-action burst and 12 inputs per second refill. Wizard validates one-second passive ticks separately. The browser caches account-scoped action histories on page exit. The server replays any restored history and rejects impossible resources and elapsed durations.
- [Ferret replay](../../supabase/functions/retro-rewards/house.mjs) uses room geometry, shared seed-driven item placement, bounded movement, bag and equipment costs, observation windows and loss of carried items. Opening Equipment can deposit away from the cage under the game's existing rules. A fresh uninterrupted run is required. Device chapters still load but a restored stash cannot seed a verified chapter. Reloading before the second chapter can interrupt eligibility without removing the first receipt.
- Permanent runs expire after two hours. The gateway retains its 160,000-character body limit. Very long histories, unavailable authentication, unsupported saved starts and network failures can leave progress local. No per-frame or per-click database writes are needed for permanent games. Validation establishes a rule-consistent history within server time. It cannot certify human input. The daily and lifetime caps also apply to automated replays.

## Phase 2D objective review

[Browser recording](../../retro-objectives.js) and the [candidate migration](../../supabase/migrations/20261227000000_objective_policies.sql) enable only the approved Claws, Revive and Survive rules. Apply after the [service-only function](../../supabase/migrations/20261226000000_objective_review.sql). A migration guard requires untouched disabled rows. Verify each updated rule explicitly. No per-frame writes. Unauthenticated play stays local.

[Gateway validation](../../supabase/functions/retro-rewards/objectives.mjs) derives the tier and minimum elapsed time from a fresh history. Regenerate static rules with `node tests/objective-sources.cjs` and `node tests/daily-sources.cjs` when the game sources change. Survive shares the browser engine. Settlement locks the account and game, checks the enabled rule and server clock, and inserts only missing ledger keys. Six starts per minute, one active hour-long attempt per account and game. A replacement closes the prior attempt.

The [Phase 2E migration](../../supabase/migrations/20261228000000_daily_objective_activation.sql) activates Bugged Out and Coastline after the three permanent schedules. Browser tests use these rules without activation overrides. [Daily validation](../../supabase/functions/retro-rewards/daily-objectives.mjs) checks tower placement, token spending, projectile damage, scheduled bugs and the fifth-wave boss, or seeded traffic, lane changes, pickups and obstacle clearance. Daily source references store UTC date, tier and a fingerprint of the verified history. Identical submitted histories cannot earn again on another day. Resubmitting a changed history requires full replay. Prior-day attempts cannot settle. Conservative car rectangles may reject close sprite passes. The wave verifier allows 100 ms spawn jitter. Devices outside those limits require acceptance review.

Session limits

- Start after authentication and challenge delivery. A reload, interruption or identity switch requires fresh verification. No backfill from local records. Retry after loss on a new challenge. Claws covers the opening campaign with ordinary roster purchases and battle boosts. Revive covers the starting biome with at least 80 ms between actions. Replanting, hydro and travel end eligibility. Survive resizing ends eligibility.
- Replay proves feasible play under a seed and time floor. It cannot prove human input or trusted screen dimensions. Check real variable frame timings, fast taps, long histories and edge CPU before rollout. Repeated events use a lossless dictionary. The gateway still bounds requests at 160,000 characters, 12,000 dictionary entries and 60,000 decoded events. Large or highly variable histories can exceed those limits. A failed claim never rewrites a save.
- Final acceptance retains the Ferret Life uninterrupted fresh challenge check and Whack-a-Bug high-latency hit-window check.

## Phase 3A database readiness

Local PGlite with pgcrypto applied all 41 migrations in timestamp order. Auth identities, the platform RLS helper, Realtime and scheduling are local stand-ins. The upgrade baseline is the 36 migrations at main 8d67c5b3aa838d47a6b71543fa4bd2f8dcbc6adc. No current production export was available. Verify actual drift in isolated staging before authorization. Clean and populated paths produced identical rule configurations. Transaction rollback and reapplication preserved synthetic profiles, saves, scores, inventory, badges and XP. Disabling a rule blocked in-flight settlement. Restore the captured enabled flag only after validating the policy. Rerunning the guarded activation against a deliberately disabled configured row fails closed.

The two daily paths use one authenticated challenge request per eligible page start or fresh driving retry. A start inserts one attempt and may close one older attempt. Normal full runs submit five or three claims at most. Settlement inserts at most five or three daily ledger rows per account and closes the final attempt. There are no per-frame requests. The ledger stores a 64-character history fingerprint per daily award. Input histories stay out of the database. Every verified claim requires an attempt lookup and settlement RPC. Duplicate checks, uncapped page reloads, long histories and traffic simulation consume resources even when no award is inserted. Starts are rate-limited to six per minute per account/game. Whack sends individual hits and may record five accepted hits per round. No new tables, jobs or paid services. Review existing retention, row growth, indexes, Edge CPU and invocation counts with staging traffic before asserting free-tier capacity.

A drive that begins before authentication and seed delivery remains local. The next replay can use the unused challenge. A completed or crashed recorded drive requests a fresh challenge unless all three tiers were submitted. Test startup on a cold cache. No device record can authorize a backfill.
