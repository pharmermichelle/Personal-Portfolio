# Codex handoff — Retro Game Hub, December 10, 2026

Prepared December 9, 2026, 15:00 ET. **Preliminary; final 16:00 reconciliation pending.** This is a development handoff, not permission to publish, merge, enable XP or run hosted SQL.

## Current release graph and known exact-head evidence

- Main baseline observed: `fcb3cdde6785182481947c51b3705126d4b5dd26` (reconfirm tomorrow).
- [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) device/account history integration at `dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b`, based on main baseline: 7/7 hosted workflows passed. Independently reviewable from XP.
- [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) XP proof/history integration at `1ee7083049372ed134a5c2ff45433ecb481efc3e`, based on #146 head: 6/6 hosted workflows passed. Contains unapplied Inbox/Cake SQL, reward-rule safeguards, and bounded Cake retry/device fallback.
- [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) Global Best offline verifier at `8bea83add5b167ac63ef9a3e01313b7b92cabdbb` (verify full SHA and CI at cutoff), main-based: seven synthetic fixture tests locally, hosted CI on previous head was green; latest head requires recheck.
- [#128](https://github.com/pharmermichelle/Personal-Portfolio/pull/128) is design-only verified-score contract. Its design is incorporated into #148; reconcile before merging.
- [GH-154](https://michellew-team.atlassian.net/browse/GH-154): XP backend release gate. [GH-155](https://michellew-team.atlassian.net/browse/GH-155): Global Best. [GH-156](https://michellew-team.atlassian.net/browse/GH-156): 33-game matrix.

## Verified versus unverified

Verified in CI: device-history/account readout regressions at #146 head, isolated Inbox/Cake PostgreSQL smoke and Cake restart regressions at #147 head, seven pure Tic-Tac-Toe verifier fixtures in direct JS execution. These are **not** full 33-game real playthroughs, live authenticated account XP receipts, cross-device cloud restore, or public deployment verification. The 33 catalog IDs match the proposed verifier classification exactly. Choose Your Adventure is excluded from the Game Hub and remains a Projects item.

Unverified: hosted SQL functions and rule rows, production XP ledger, signed-in account/guest browser behavior, real game completion/reload on desktop and mobile for every title, per-game OpenArt assets, sound, tutorials, performance, score privacy, and actual server-verified global rankings.

## Safe execution order

1. Read this handoff, game-matrix.md and PR descriptions; re-fetch current main, exact PR heads, CI and mergeability. Do not rely on old CI after new commits.
2. Keep #146 independent. Review its real device-history metric for each game, privacy/identity isolation, mobile 320/390 px and replay/reload behavior. Request exact-head merge/publication authorization separately.
3. Review #147 SQL and security, including `game_xp_rules` enabled/pending/absent/zero/capped logic, private run ownership, no anonymous XP, UTC dedup, idempotent terminal receipts, Cake timeout recovery and device-only fallback. Test disposable PostgreSQL and JS contract together.
4. Confirm an actual recoverable backup/restore plan, production schema compatibility and security advisors; request **separate explicit user approval** before running any hosted SQL. Do not use paid Supabase branches.
5. After approved backend deployment, verify real signed-in/guest browser and mobile XP receipts and ledger against UI, then request separate exact-head publication approval. No threshold loosening, no invented XP.
6. For Global Best, treat #148 as offline scoring only. Build server-owned opponent random transcript and authenticated, nonce-bound, rate-limited private attempts in disposable tests before proposing any backend or public ranking. XP ledger and localStorage scores cannot be substituted for verified competitive outcomes.
7. Fill missing GH-156 evidence per game: actual XP enablement and ledger, device/account/cloud save and restore, art, tutorials, sound, desktop/mobile gameplay, performance, production SHA, blockers. Explicitly mark unknown instead of assuming completed.

## Safety and decision log

No production SQL, no merges, no publication, no paid resource, no secrets or private account exports. No user approval for these operations is implied by a green workflow or this handoff. Keep draft PRs reviewable and Jira comments current. The 16:00 ET final pass should reconcile open PRs and tickets and replace this preliminary evidence with latest exact heads.

## Final December 9 cutoff reconciliation — 16:00 ET

The four relevant PRs remain **open drafts**, unmerged. Exact-head pull-request CI was rechecked immediately before cutoff:

| PR | Exact head | Base SHA | CI | Release gate |
|---|---|---|---|---|
| [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) | `dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b` | main `fcb3cdde6785182481947c51b3705126d4b5dd26` | 7/7 success | Independent no-SQL device-history candidate; requires exact-head approval and real browser checks |
| [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) | `1ee7083049372ed134a5c2ff45433ecb481efc3e` | #146 head `dcbc5099...` | 6/6 success | Stacked XP proof; no production SQL approval, live proof or release authorization |
| [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) | `8bea83add5b167ac63ef9a3e01313b7b92cabdbb` | main `fcb3cdde...` | 2/2 success | Offline scoring pilot only, no leaderboard backend |
| [#149](https://github.com/pharmermichelle/Personal-Portfolio/pull/149) | `64a61126ff17b10681cc47cfe9ba65ff1e328223` (before this update) | main `fcb3cdde...` | No pull_request workflows returned | Documentation only; after this update its new head needs recheck |

**Main baseline:** the PR base metadata for main reports `fcb3cdde6785182481947c51b3705126d4b5dd26`; reading `retro-game-hub.html` at `main` succeeded. A separate direct branch-ref commit read was not performed; recheck tomorrow. The GitHub issue search unexpectedly returned an empty list for open PRs despite successful direct reads of #146–149; therefore this is a reconciliation of the known relevant PRs, **not** a certified exhaustive open-PR inventory. Check #128 and other active workstreams separately tomorrow.

**No code release happened.** No production SQL, publication, merge, paid resource, secret exposure, or threshold change. CI success does not verify live authenticated XP, actual production score persistence, restore, mobile gameplay, OpenArt art, sound, tutorials, or global rankings. #146 and #147 have separate approval gates. #147 must not be reviewed as though its older `b91580a6` head were current.

The dated [master game tracker](./master-game-tracker-2026-12-09.md) lists all 33 catalog IDs and explicitly marks evidence gaps; [game matrix](./game-matrix.md) retains historical QA evidence. Jira GH-154/155/156 should remain open for approval and verification, not be transitioned to Done.

**Codex first steps Dec 10:** re-read PR heads and all CI, resolve any conflicts; inspect #146 independent metrics and mobile/account isolation; audit #147 backend security and Cake retry behavior, confirm backup and get separate SQL approval before hosted action; verify signed-in/guest receipts; keep #148 isolated and build server-owned nonce/transcript before public scores; update per-game tracker from actual playthroughs and hosted evidence. Do not claim that green CI equals production deployment.
