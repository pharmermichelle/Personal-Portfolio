# Evening infrastructure sprint — December 11 continuation

## Private preview and owner acceptance

https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/retro-game-hub.html

Open from this Codex conversation using the account that owns the cloud session. The local preview response is byte-identical to #126 at `6d5c83d1ce12a5f0375ded7cdff310196d1d0264`. Production services remain isolated. See the [phone checklist](./midday-infrastructure-sprint-2026-12-10.md#owner-acceptance) for Favorites, recent history, Spotlight, screen reader, rotation and larger text. Release requires your exact-head decision.

## Infrastructure changes and verification

- **#146 `732df397fcb8feda39e17e85cbb01aff9c62885f`.** Two new browser cases passed. They committed a Brick Blitz save into a shared isolated fixture, dropped its response, closed the browser context, restored the original profile and restored on a second clean context. Progress remained at level 7 and the fixture saw one write. Earlier account-isolation, 2048, Snake, terminal/replay and 33-route coverage still apply. For physical acceptance, repeat interruption, competing revisions and clean-device restore on Acorn Ascent, Brick Blitz, Claws vs. Paws, Cut the Cheese, Neon Pong and Whack-a-Bug wherever the game exposes the corresponding account/save action. Cornhole has separate account resume. Progress is partial per the title tracker.
- **#147 `7892a034e4ccb491e15b627ec7eecc0311196a90`.** All seven hosted checks passed, and GitHub reports the latest #146 base. Production metadata confirms the required game_xp_rules and xp_ledger columns and enabled RLS. The three rules were separately verified disabled, pending_verifier and at zero. Isolated package and restore pass. The hosted uniqueness constraint, function grants/owner resolution and named recoverable backup still need final production evidence.
- **#148 `5589d118912ec3197d999270ebd1962b3c319478`.** A disabled-by-default HTTP handler rejects scores and caller-supplied identity in request bodies. A loopback end-to-end check passed against real disposable PostgreSQL with synthetic Auth. It covered conflicting submissions, response loss after commit, restart, duplicate terminal receipt, other-account denial, expiry and replay. Supabase reported no development branches. A hosted Supabase Auth proof and public UI remain gated. Evaluate Heads or Tails, Higher or Lower, then Rock Paper Scissors for subsequent server-authoritative verification.
- **#152 `b48f8900e90ce161ab3e8aa01001c9e4e98ddf1c`.** Passed isolated PostgreSQL and three local attribution tests. The private backend generates unique opaque identifiers, hashes them at rest, limits issuance, validates consent and expiry, rejects self-referral and preexisting/unconfirmed/anonymous accounts, limits attribution to one per account, and returns only the caller's aggregate. The proposed seven-day expiry, five-per-day limit, qualification event, recipient, reward size, duplicate-person handling and retention require owner decisions. Profile wiring and reward ledger integration remain gated.
- **#153 `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2`.** 24 browser cases and 48 startup/reload observations passed at 320, 360, 390, 768, 844-landscape and 1280px. Guest and signed-in fixtures delayed auth, header, avatar and synthetic ad-script delivery. Maximum observed CLS 0.003745. Intercepted reloads do not prove cache-warm behavior. The exact-head earlier pinned startup benchmark and target evidence remain in the midday handoff. Populated ads, asset-heavy games and physical reflow remain open.

## Production backup and separate XP approvals

In Supabase Dashboard open the **Retro Game Hub** production project, then **Database → Backups**. For scheduled backups, record the latest completed backup's identifier and UTC timestamp. If **Point in Time** recovery is enabled, record the displayed earliest/latest recoverable times and choose a specific UTC timestamp inside that window. Attach the project reference, timestamp and status in GH-154 without credentials or a data dump. Do not click Restore. Current authorized metadata does not expose the backup listing. [Supabase backup documentation](https://supabase.com/docs/guides/platform/backups)

1. **Schema installation.** After the restore point and final schema prerequisites are verified, approve only the three versioned migration files at the exact #147 head. Keep rules disabled. Use the [midday checksums and order](./midday-infrastructure-sprint-2026-12-10.md#separate-production-sql-approval-packet) and [verification/rollback packet](https://github.com/pharmermichelle/Personal-Portfolio/blob/7892a034e4ccb491e15b627ec7eecc0311196a90/docs/retro-game-hub/inbox-cake-proof-backend-preflight.md).
2. **Reward configuration.** Review staged receipt evidence and separately approve the exact intended rule rows, amounts, caps and eligibility before activation.
3. **Frontend publication.** After backend compatibility is confirmed, approve the exact frontend head and rollout timing separately.
4. **Live verification.** Use two controlled signed-in accounts and a guest. Compare receipts to ledger changes, replay a terminal request, cross UTC midnight and confirm no extra award. Keep evidence free of tokens and personal data.

## Exact-head workflow verification

GitHub returned successful runs at the recorded heads: #126 5/5, #146 7/7, #147 7/7, #148 2/2, #152 2/2 and #153 3/3. The #148 hosted storage-contract job and #152 isolated attribution job both passed. Session 2's #150, #151, #154 and #155 returned 3/3, 2/2, 3/3 and 3/3 respectively. Those runs belong to their separate branches and do not establish owner acceptance of the shared candidates.

## Coordination

Session 2's #154 Survive item-art and #155 QA progression drafts are stacked on #150, distinct from #146 and #147. Keep their title QA and artwork branches separate and use [the platform matrix](./platform-completion-matrix-2026-12-11.md) for shared infrastructure milestones. No production migration, paid staging resource, public scoring, merge or frontend release was initiated.
