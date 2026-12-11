# December 11 infrastructure and release sprint

## Release queue

The [open PR inventory](./release-readiness-2026-12-11.md) classifies the 45 open PRs, records exact heads and compares the returned CI evidence. Check unique files and commits in the overlap groups before asking for permission to retire individual drafts.

1. **#126 v1.1.0** remains frozen at `6d5c83d1ce12a5f0375ded7cdff310196d1d0264`. Candidate for owner phone acceptance. Verify current main and Pages state immediately before publishing. Use this exact approval wording. “I completed #126 acceptance and approve release of `6d5c83d1ce12a5f0375ded7cdff310196d1d0264`.” After an authorized release, verify the deployment source SHA, served v1.1.0 badge, and Favorites, Recently Opened and Spotlight. Record the previous successful deployment. If a rollout fails, prepare a targeted revert that preserves unrelated releases and verify the restored served version after approval.
2. **#153** is an independently testable Classics header candidate at `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2`. Ready for owner acceptance. Can release independently of #126 with its own approval. Prefer #126 first to keep its familiar review sequence. A temporary combination of #126/#153 passed 60 browser cases including arcade features, header fit and gameplay/ad boundaries. No code change to either candidate was needed.
3. **#146** at `732df397fcb8feda39e17e85cbb01aff9c62885f` follows the independent candidates once save/score acceptance is complete. #126/#146 merged cleanly in a dry comparison. #146/#153 conflicts in `minigame/retro-classics/index.html`. Preserve the #153 reservation and the #146 history hooks when reconciling after the first authorized release. Rerun checks on the resulting head.
4. **#147** at `7892a034e4ccb491e15b627ec7eecc0311196a90` is stacked on that exact #146. Its production schema release is separately gated. If the parent lands via squash, reconcile the stack against the resulting main before any frontend publication.
5. Keep **#148** and **#152** private. The reducers, hosted-compatible proof infrastructure and referral contract require additional verification before public use.
6. Session 2 #151 Coastline and #146 merged cleanly in a dry comparison. #155 catalog/progression and #126 also compared cleanly. #147/#150 and #146/#154 both conflicted in `minigame/survive-2026/index.html`. Coordinate the Survive result history and art integration with Session 2. No Session 2 branch was changed.

## Owner acceptance

**Frozen #126**. Open from the Codex account that owns the session.

https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/retro-game-hub.html

Verify favorite add/remove and reload, launch order and clear persistence, Spotlight's destination and Recently Opened entry, and VoiceOver/TalkBack focus on clear. Rotate and enlarge the text. Navigation and controls should remain usable. The preview Hub matched the frozen commit byte for byte and blocked production services.

**#153**. Use the [guest layout preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/classics-layout-qa/minigame/retro-classics/index.html?game=simon&qa=guest) and the [synthetic signed-in preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/classics-layout-qa/minigame/retro-classics/index.html?game=simon&qa=account) from your phone. No real credentials are needed. Open Simon Says and another Classics mode. Repeat at increased system text, portrait and landscape, signed in and guest in controlled staging. Expect the account controls and game controls to stay visible, no horizontal scrolling or jump as the header appears, and standard game behavior and ad boundaries. The fixture used a real browser cache with nine to ten cache-served requests on repeated loads and a delayed synthetic 320×50 creative. All eight narrow/large-text/landscape guest/account cases had no observed CLS or overflow. Larger system text and real-provider ad delivery are separate acceptance checks.

**#146 synthetic two-device preview**. No production account setup or passwords. All devices in this owner preview share the same disposable A/B checkpoint store while this cloud session runs.

https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/history-qa/

- On phone A and another browser, choose **Use QA account A** and note the level. On phone A tap **Advance and save** and wait for **Saved to account**. Reload in the second browser. The next level should appear there.
- On the phone tap **Save and lose response**, wait for the pending status, then reload. The new level should recover without a duplicate conflict prompt. Open account B and confirm it has separate progress.
- For a genuine conflict, load the same account on both browsers first. Save in one. Save a different local level in the other without reloading. The latter should offer a choice and preserve the two copies until a decision.
- Repeat the relevant authenticated cases in real non-production staging when available. Acorn Ascent, Brick Blitz, Claws vs. Paws, Cut the Cheese, Neon Pong and Whack-a-Bug use shared save paths. Cornhole has separate account resume. The fixture verifies the exact #146 save client, synthetic identities and a limited in-memory server. It does not verify hosted Supabase Auth or any title-level state. See the [33-title verification grid](./score-save-verification-2026-12-11.md).

## Production XP schema-only approval and no-upgrade backup

Fresh authorized production metadata found 28 migration records, latest `20261129134904`, with none of the #147 proof versions. The required `xp_ledger` and `game_xp_rules` columns exist and both tables have RLS. The public REST read returned all three games with `false / pending_verifier / 0 / 0` for enabled, tier, base XP and cap. All three local package checksums match the [recorded order and SHA-256 values](./midday-infrastructure-sprint-2026-12-10.md#separate-production-sql-approval-packet). The disposable PostgreSQL 17 package passed again and its restored ledger and routine grants matched the original fixture.

1. In the **Retro Game Hub** production project open **Database → Backups**. Record a completed scheduled backup identifier plus UTC timestamp, or a specific UTC timestamp inside the displayed **Point in Time** range. Keep Restore untouched. The available authorized metadata did not prove either option exists on this project.
2. If neither is available, use a manual logical backup with the existing database connection. In **Connect**, choose the Direct connection or **Session pooler**, as appropriate for the owner's network. Use a private machine, keep credentials out of chat and command history, choose compatible PostgreSQL tools, and export roles, schema and data in separate files using the documented Supabase CLI backup procedure. Store them in an encrypted, owner-controlled location. Capture the UTC export time, checksums and captured scopes in GH-154. Export access is an owner operation. The documented CLI sequence below uses a connection string known only to the owner. Run from a private, encrypted directory and use a CLI version supporting the documented `--remote` option.

   ```bash
   umask 077
   read -rs ARCADE_BACKUP_DB_URL
   supabase db dump --remote="$ARCADE_BACKUP_DB_URL" -f roles.sql --role-only
   supabase db dump --remote="$ARCADE_BACKUP_DB_URL" -f schema.sql
   supabase db dump --remote="$ARCADE_BACKUP_DB_URL" -f data.sql --use-copy --data-only \
     -x "storage.buckets_vectors" -x "storage.vector_indexes"
   unset ARCADE_BACKUP_DB_URL
   sha256sum roles.sql schema.sql data.sql > checksums.sha256
   ```
3. Rehearse restoring the export into a disposable compatible Supabase/PostgreSQL environment. Compare representative public schema, ledger totals, RLS and role grants. Verify managed Auth and Storage coverage separately. A logical export cannot prove provider PITR or preserve storage object bytes on its own. For this schema-only change, verify recovery of the affected database objects and exact ledger rows, without restoring production.
4. Final preflight still needs the unique ledger grant key on `(user_id, source_key, source_ref)`, target Auth prerequisites, and current grants/schema-owner checks on the actual target. Then explicitly approve the **schema-only** three-file package at `7892a034e4ccb491e15b627ec7eecc0311196a90`, keeping reward rows disabled. Approve reward configuration and frontend publication separately. Compare live signed-in and guest receipts and ledger rows afterward.

[Supabase backups](https://supabase.com/docs/guides/platform/backups) · [Supabase backup and restore with CLI](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore) · [Proof preflight and rollback](https://github.com/pharmermichelle/Personal-Portfolio/blob/7892a034e4ccb491e15b627ec7eecc0311196a90/docs/retro-game-hub/inbox-cake-proof-backend-preflight.md)

## Platform development

- **#148** at `5e96916e84effc0f55bcec065a844ade6bd8e655`. Both hosted workflows and all 28 local Node checks passed. Heads or Tails, Higher or Lower and Rock Paper Scissors now have server-owned round reducers matching the audited ten-turn Classic rules. The card adapter deals from a private 52-card deck, uses ace high and scores a tie at zero. Coin flips and rival picks use injected server randomness and no client score. Exact last-turn retries replay receipts without a new draw. The TTT transaction stack still supplies the established auth/ownership, expiry, concurrency and interruption guarantees. Integrate each new reducer into that authenticated, revision-checked boundary before exposing any endpoint. This project has no listed Supabase development branch and no known authorized hosted non-production credentials. Keep the existing disabled HTTP path and public leaderboard gate. The disabled score view now prepares an owner-only Device Best deep link and a verified top-ten projection, with timestamp-based ties and no private identity fields. Use a future separately authorized staging Auth endpoint or the disposable HTTP/PostgreSQL harness in the interim.
- **#152** at `0fa48b2626f5a060e8531f5909dc3ff2c9fec1c9`. Both hosted workflows passed. Four local JS cases, isolated schema/role/lifecycle SQL and the fake ledger uniqueness check passed. Configurable private policy controls expiry, retention, issuance and signup qualification. Withdrawal unlinks attribution while keeping the claim spent. Account deletion removes its claim. The disabled profile contract loads only a private aggregate and an owner-issued invite link. The fake ledger verifies a unique grant key but no production writer exists. Suggested pilot defaults are seven-day links, thirty-day invite retention, five issues per day, confirmed new accounts and zero awards. Require a separately approved, independently verifiable milestone before nonzero rewards. Multiple accounts per person remain an abuse risk. Approval is also needed for retention and entitlement handling after withdrawal.
- **Reward ecosystem**. The platform already has earned-badge, wearable, event and presence paths. On `feature/reusable-reward-progress-20261211` at `f6a665db7ff94a4bc2db647d9841434802b1e2bf`, a tested pure projection uses account-scoped server receipts, UTC start/end, capped progress and a stable key compatible with the existing ledger. It grants nothing and does not credit idle/elapsed receipts toward an active-time metric by default. No PR was opened to avoid adding an integration candidate before policy review. Next, map a single pilot achievement and event to the existing catalog/ownership structures. Before using playtime financially or for eligibility, validate visibility, idle and abandoned-session handling against a trusted server contract.

See the [platform completion matrix](./platform-completion-matrix-2026-12-11.md) for remaining security, physical and production gates. No candidate was closed, published or merged. No production SQL, reward activation or paid upgrade was initiated.

## December 11 consolidation

The [closure packet](./closure-approval-2026-12-11.md) proposes retiring 25 PRs while retaining their source branches. Keep #117 and #120 open for fixture and migration parity. The [mobile owner checklist](./owner-acceptance-2026-12-11.md) groups checks by preview and marks hosted Auth and real ad delivery as separate gaps.

The isolated `integration/classics-history-layout-20261211` head `9502e12aff1a6e6fafe5abc13712c8a580f6a364` restores the reserved header slot and styles while retaining #146 history, Device Best navigation and checkpoint scripts. Local results were 56 Node checks and 58 browser cases including the header suite. #146 and #153 keep their existing heads. Session 2 retains #150 gameplay, #154 Survive item artwork and #155 progression evidence. The Survive HTML conflict still requires joint reconciliation.

The disabled achievement/event pilot on `feature/reusable-reward-progress-20261211` at `99fa1b21d26a3b6ec19d1861f2cb6a0797b150ea` passed four local tests. It can project distinct-title achievement and UTC active-time event progress, redeem once through an atomic repository contract and display earned state from ownership. The test repository is in memory. Production persistence, rewards catalog binding, wearable equip validation and hosted profile UI are pending. Active-time receipts must come from the server contract. Tab visibility and idle signals can inform low-stakes statistics, while XP and event eligibility need stronger evidence of an active qualified attempt.
