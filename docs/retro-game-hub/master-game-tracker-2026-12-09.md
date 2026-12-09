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
