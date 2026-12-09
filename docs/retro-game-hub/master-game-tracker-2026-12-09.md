# Retro Game Hub — master 33-game tracker, 2026-12-09 cutoff

Source: 33 unique canonical IDs extracted from `retro-game-hub.html` on main. **Status is evidence-limited, not a claim of release.** The #146 branch contains proposed device history across all 33 games with 7/7 CI green; production availability is not established. #147 contains isolated proof/XP integration with 6/6 CI green; no hosted SQL or live receipt validation. #148 contains offline Global Best verifier (Tic-Tac-Toe pilot only), 2/2 CI green; **no public verified global leaderboard**.

Legend: **draft/CI** means candidate code tested in GitHub, not published; **unknown** means no current title-specific verified evidence; **not live** means the feature has not been published from these PRs. Account history is not cloud game-state save. Device Best history is not the same as saving a resumable game.

| Game ID | Device Best history | Account history | XP live / rule type | Resumable save/cloud restore | OpenArt art | Tutorial | Sound | Desktop/mobile real QA | Global Best |
|---|---|---|---|---|---|---|---|---|---|
| `simon-says` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `2048` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `minesweeper` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `word-scramble` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `hangman` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `reaction-time` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `five-dice-challenge` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `memory-match` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `four-in-a-row` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `heads-or-tails` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `higher-or-lower` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `rock-paper-scissors` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `tic-tac-toe` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `backyard-cornhole` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `brick-blitz` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `neon-pong` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `grass-snake` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `claws-vs-paws` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `cut-the-cheese` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `fallen-grid` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `revive-nature` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `rink-putt` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `hockey-gear-rush` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `survive-2026` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `acorn-ascent` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `bugged-out` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `coastline-cruiser` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `lemon-pound-cake` | #146 draft/CI | #146 draft/CI | #147 proof draft; live unverified | unknown | unknown | unknown | unknown | unknown | not live |
| `wizards-mana` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `whack-a-bug` | #146 draft/CI | #146 draft/CI | #147 proof draft; live unverified | unknown | unknown | unknown | unknown | unknown | not live |
| `ferret-life` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |
| `inbox-hero` | #146 draft/CI | #146 draft/CI | #147 proof draft; live unverified | unknown | unknown | unknown | unknown | unknown | not live |
| `community-garden` | #146 draft/CI | #146 draft/CI | unknown | unknown | unknown | unknown | unknown | unknown | not live |

## Verification to collect tomorrow

For each game: exact production commit and URL; XP enabled/rule and verified ledger receipt or no-XP explanation; local Device Best top 10; account top 10 and account isolation; manual/automatic/no resumable save and cloud restore; OpenArt asset status; tutorial/first-play guidance; mute/effects controls; real desktop and 320/390 px mobile completion/replay; performance and accessibility; dated tester evidence. **Do not mark unknown cells complete from catalog presence, generic CI, or earlier unlinked claims.**

Prioritize #146 independent review, then #147 SQL/XP authorization and authenticated QA, then #148 server-owned scoring trust boundary. See [executive handoff](./codex-handoff-2026-12-10.md) and [historical game matrix](./game-matrix.md).


## December 9 evening interim checkpoint (not midnight cutoff)

The earlier 7/7 and 6/6 CI counts above belong to afternoon heads, not the latest evening commits. 
| Candidate | Exact head | Base / evidence as last observed |
|---|---|---|
| [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) | `e60347372990e6261364f9f7e6bf76cf7ffb4cd0` | main; latest account-score history workflow [48406797234](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406797234) success, 6 other workflows queued/running when checked; previous catalog test [48406386266](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406386266) passed at be863b4. |
| [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) | `7bdb33acd7fd85da3eb024c795b442ea3e35baf3` | base branch #146; PR metadata still reports older base dcbc5099, mergeability fluctuated during updates. 5/6 success, performance pending. Cake regression [48405834887](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834887) and disposable PostgreSQL [48405834975](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48405834975) passed. Reconcile against actual latest #146 before relying on integrated result. |
| [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) | `22c58bca065dafd479c49b4f185b8404a7c053ce` | main; documentation-only successor to code/test head c83a0cad2df700d8e029ac8a02480a71e2c539eb, verifier [48406261225](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406261225) passed on code/test head; new head has no returned workflows at check. Offline only. |
| [#126](https://github.com/pharmermichelle/Personal-Portfolio/pull/126) | `db9a8909b2541a25f8a37715a0c322ddc906a30f` | main; personal library, spotlight and analytics workflows passed; arcade browser [48406716995](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406716995) and performance pending. Overlaps #124/#125. |


All 33 catalog IDs passed synthetic persistence/reload, duplicate prevention and independent game/stage storage on #146 code/test head `be863b4b44c1203852f3220227be60cfaf1e837f` ([workflow](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406386266)). This improves the **device history API** evidence for all rows; it does not establish real terminal gameplay, current production deployment, signed-in account rows, resumable saves or cross-device cloud restore. Latest #146 head also rejects malformed account-score coercion; focused account CI passed. No game has been newly certified for live XP, art, tutorial, sound, physical mobile QA or Global Best. Keep per-title unknowns until direct evidence exists.

## December 9 evening — continuation checkpoint (not midnight)

- #146 `b0506e3dad28ac421e21391d32e9329248e8da40`: previous head e6034737 failed performance (Simon 175008 vs 175000 bytes; low-profile CLS >0.1 in Classics plus Claws/Cheese/Rink/Acorn). Reduced Classics startup overhead by deferring history and preserving original completion timestamps; CSS formatting compaction, no changed performance budgets. [History CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951529) passed; [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48416951609) and arcade regression running at observation. Do not mark CLS fixed until verified.
- #147 `0d48c2b8ca614ca9630c8a7425d94753cfa8c218`: Cake checks account after successful proof receipt, rejects stale or anonymous account before applying receipt. [Restart regression](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417059019) passed. No SQL changes. Exact-head other workflows pending. Compare current #146 vs #147: 9 base-only / 34 proof-only commits, common ancestor dcbc509980afa9d9fe4d9a8c088adfb7df3ef61b, no intersecting changed paths. Need current-base integrated testing; no merge or force-push performed.
- #148 `e94c04e382521f2b5acc0dd95fa9c242eec321e3`: added process-lifetime bounded nonce tombstones, rejects backward/invalid clock, invalid limits and entropy failures, tested mixed outcomes. [Verifier CI](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48417217902) queued at observation. In-memory only; durable nonce history and transactions still needed. No production service.
- #126 `db9a8909b2541a25f8a37715a0c322ddc906a30f`: 5/5 exact-head workflows passed including [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406717045); ready for review only, no release approval inferred.

Jira GH-154/155/156/157/158 updated. No merges, publication, production SQL, migrations edited or paid resources. No change to per-game live XP/save/art/tutorial evidence from these synthetic tests.
