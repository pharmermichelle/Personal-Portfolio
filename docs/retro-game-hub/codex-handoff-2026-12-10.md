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


## December 9 evening interim checkpoint (not midnight cutoff)

Main directly resolved through GitHub commit lookup to `fcb3cdde6785182481947c51b3705126d4b5dd26` at evening start. Open PR search returned 38 entries: #149–#129, #128–#119, #117, #114, #85, #55, #43, #42, #39 (note #118 is not in the result). This is the search inventory; individual exact-head CI for all precursor drafts has not been fully reconciled. No merge, publication, production SQL, migration edits or paid resources.


| Candidate | Exact head | Base / evidence as last observed |
|---|---|---|
| [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) | `e60347372990e6261364f9f7e6bf76cf7ffb4cd0` | main; latest account-score history workflow [48406797234](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406797234) success, 6 other workflows queued/running when checked; previous catalog test [48406386266](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406386266) passed at be863b4. |
| [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) | `7bdb33acd7fd85da3eb024c795b442ea3e35baf3` | base branch #146; PR metadata still reports older base dcbc5099, mergeability fluctuated during updates. 5/6 success, performance pending. Cake regression [48405834887](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834887) and disposable PostgreSQL [48405834975](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834975) passed. Reconcile against actual latest #146 before relying on integrated result. |
| [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) | `22c58bca065dafd479c49b4f185b8404a7c053ce` | main; documentation-only successor to code/test head c83a0cad2df700d8e029ac8a02480a71e2c539eb, verifier [48406261225](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406261225) passed on code/test head; new head has no returned workflows at check. Offline only. |
| [#126](https://github.com/pharmermichelle/Personal-Portfolio/pull/126) | `db9a8909b2541a25f8a37715a0c322ddc906a30f` | main; personal library, spotlight and analytics workflows passed; arcade browser [48406716995](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406716995) and performance pending. Overlaps #124/#125. |


### Implemented in drafts
- #147 Cake: `minigame/pound_cake/main.js` guards abandoned run generation before/after auth and transport, rejects anonymous/switching sessions, and cannot retry after restart/fallback; five regression cases in `tests/pound-cake-restart.test.cjs`. Existing earned-point disposable SQL test remains unchanged.
- #146: `retro-device-score-history.js` and `retro-stage-history.js` no longer overwrite stored records when getItem fails; malformed JSON can recover on a later successful write. `retro-account-score-history.js` rejects coercion of invalid fields to verified zero. New all-33 storage and per-stage isolation regression in `tests/catalog-matrix.test.cjs`. No XP logic in this branch.
- #148: `tools/verified-scores/ttt-attempt.cjs` is a pure in-memory, server-owned attempt reference; tests cover nonce, ownership, expiry, replay, sequence, capacity, per-account start budget and score recomputation. No production adapter, persistence or public scores.
- #126: `retro-game-hub.html` associates the spotlight link with the actual displayed game ID and records that launch across delayed UTC refresh; new browser regression in `tests/browser/arcade.spec.js`.

### Next safe Codex tasks (recheck latest heads before editing)
1. #147 branch `integration/proof-history-20261209`: reconcile current #146 base without touching main; inspect exact changes and rerun `node --test tests/pound-cake-restart.test.cjs tests/inbox-hero-checkpoint.test.cjs` plus disposable PostgreSQL workflow `.github/workflows/inbox-cake-postgres.yml`. Extend delayed/lost receipt and authenticated/guest browser coverage; confirm no duplicate award or stale callback. Production backup/restore, SQL authorization, ledger proof and exact-head approval remain blocked.
2. #146 branch `integration/all-device-history-20261209`: run `node --test tests/device-score-history.test.cjs tests/account-score-history.test.cjs tests/catalog-matrix.test.cjs tests/leaderboard-deep-links.test.cjs`. Review actual gameplay across devices; verify score units, no cross-account leak and no data loss. Independently review no-SQL release; do not merge overlapping precursor PRs.
3. #148 branch `feature/ttt-verified-replay-pilot-20261209`: run `node --test tests/ttt-verified-replay.test.cjs`. Extend mixed-outcome/abuse fixtures and design durable server-owned attempt transactions, server session adapter and nonce tombstones; no migration or public endpoint without approval.
4. #126 branch `integration/hub-library-spotlight-20261209`: run `node --test tests/personal-library.test.cjs tests/daily-game-spotlight.test.cjs` and configured Playwright suite in `tests/browser/arcade.spec.js`; verify midnight delay case and mobile keyboard/focus behavior. Reconcile #124/#125 overlap. No new XP.
5. #55 Memory Match and #114 Cards/RPS remain draft, SQL-gated and need current base reconciliation, isolated tests, backup and explicit approvals; no production changes. #117 Whack proof SQL remains a review draft; #147 is the integrated candidate.
6. GH-156: maintain exact evidence per game for XP, save/cloud restore, art, tutorials, sound, accessibility, device performance and deployment. Do not turn unknowns into passes from synthetic tests.

Jira updates added to GH-154/155/156/157/158; all remain open. This is an interim checkpoint, not an assertion that work ran until midnight. Reconcile all current branches and CI again at the actual cutoff.


### Later evening CI refresh (interim)
- #147 `7bdb33acd7fd85da3eb024c795b442ea3e35baf3`: **6/6 success**, including [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834930), [Cake restart](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834887) and [PostgreSQL](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834975). PR still reports older #146 base SHA; current-base integration must be reverified.
- #146 `e60347372990e6261364f9f7e6bf76cf7ffb4cd0`: 4/7 success (device, account, leaderboard links, catalog), 3 pending (analytics, arcade, performance). [Latest catalog](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406797082) and [account](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406797234) jobs succeeded.
- #148 `22c58bca065dafd479c49b4f185b8404a7c053ce`: [verifier](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48407054088) success, arcade pending.
- #126 `db9a8909b2541a25f8a37715a0c322ddc906a30f`: 4/5 success including [browser regression](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406716995), performance pending.
- #121–125 individual exact heads each returned 4/4 success; they are overlapping precursor candidates, not separate release approvals. Full 38-PR exact-head enumeration was interrupted by connector call limits; complete remaining older PRs later without assuming green CI.

## December 9 evening — continuation checkpoint (not midnight)

- #146 `b0506e3dad28ac421e21391d32e9329248e8da40`: previous head e6034737 failed performance (Simon 175008 vs 175000 bytes; low-profile CLS >0.1 in Classics plus Claws/Cheese/Rink/Acorn). Reduced Classics startup overhead by deferring history and preserving original completion timestamps; CSS formatting compaction, no changed performance budgets. [History CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951529) passed; [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951609) and arcade regression running at observation. Do not mark CLS fixed until verified.
- #147 `0d48c2b8ca614ca9630c8a7425d94753cfa8c218`: Cake checks account after successful proof receipt, rejects stale or anonymous account before applying receipt. [Restart regression](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417059019) passed. No SQL changes. Exact-head other workflows pending. Compare current #146 vs #147: 9 base-only / 34 proof-only commits, common ancestor dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b, no intersecting changed paths. Need current-base integrated testing; no merge or force-push performed.
- #148 `e94c04e382521f2b5acc0dd95fa9c242eec321e3`: added process-lifetime bounded nonce tombstones, rejects backward/invalid clock, invalid limits and entropy failures, tested mixed outcomes. [Verifier CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417217902) queued at observation. In-memory only; durable nonce history and transactions still needed. No production service.
- #126 `db9a8909b2541a25f8a37715a0c322ddc906a30f`: 5/5 exact-head workflows passed including [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406717045); ready for review only, no release approval inferred.

Jira GH-154/155/156/157/158 updated. No merges, publication, production SQL, migrations edited or paid resources. No change to per-game live XP/save/art/tutorial evidence from these synthetic tests.

Next: inspect raw candidate/base performance JSON for remaining CLS sources and fix actual layout reservations; keep budgets intact. Reconcile #147 onto the verified current #146 base using a reviewed, non-production integration checkout and rerun both suites. Recheck all newest exact heads, then review #126 independently. #148: durable attempt/nonce transaction design and security review remain gated; no hosted changes. Continue 33-game real browser/physical-device evidence and save/XP/score provenance before publication.
