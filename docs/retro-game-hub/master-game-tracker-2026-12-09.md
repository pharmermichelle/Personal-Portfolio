# Retro Game Hub — 33-game evidence tracker

> [December 11 release sprint](./december-11-infrastructure-release-sprint.md) contains current release sequencing and preview details. See the [release-readiness inventory](./release-readiness-2026-12-11.md) and [title verification grid](./score-save-verification-2026-12-11.md).

> [Evening infrastructure verification](./evening-infrastructure-sprint-2026-12-11.md) and the [platform completion matrix](./platform-completion-matrix-2026-12-11.md) record the latest shared work and release gates.

> See the [midday infrastructure sprint](./midday-infrastructure-sprint-2026-12-10.md) for the latest development heads, approval gates and phone checklist.

> See the [core infrastructure sprint](./core-infrastructure-sprint-2026-12-10.md) for owner acceptance, newer candidate heads and account/XP verification.

Updated December 10, 2026. The hub HTML served by michellew.io matched the public catalog in main at `fcb3cdde6785182481947c51b3705126d4b5dd26` byte for byte. This establishes the catalog and served Hub version v1.0.8. Every title still needs direct evidence for live rewards, accessibility, cross-device restore and physical-device performance.

Device metrics below describe draft #146 at `b0506e3dad28ac421e21391d32e9329248e8da40`. The synthetic persistence suite covered every ID. ↑ ranks higher scores first and ↓ ranks lower values first. The account selector lists all 33 titles and reads existing verified rows for the current owner. Coverage of score producers and populated account histories remains unknown per title. Global Best remains offline-only in #148, which pilots Tic-Tac-Toe.

XP, saves, onboarding and audio fields describe repository source or scoped test evidence. A cloud adapter indicates an integration whose cross-device restore still needs testing. Artwork tracks files or manifest evidence where available. OpenArt provenance and completeness remain unknown for every title. A scoped browser check may exercise visible UI, input and replay under mocked services. The [independent QA draft #150](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) confirms Survive 2026 help and input affordances in source. See the [executive handoff](./codex-handoff-2026-12-10.md) for the exact browser and performance results and [game matrix](./game-matrix.md) for historical evidence.

| Game ID | #146 device metric | XP rule in source or draft | Local save / cloud evidence | Onboarding | Sound / mute evidence | Art evidence | Browser evidence and gaps |
|---|---|---|---|---|---|---|---|
| `simon-says` | Rounds survived ↑ | Round 10 plus daily improvement | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Round failure and restart |
| `2048` | Merge points ↑ | Daily completion | Manual, account-scoped local checkpoint. Hosted restore not implemented | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Desktop keyboard and emulated touch. Checkpoint/resume, one terminal record, replay and reload passed on #146 |
| `minesweeper` | Board clear score ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | First reveal, flag and reset. Scripted win/loss |
| `word-scramble` | Correct words ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five words and replay |
| `hangman` | Correct words ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five puzzles and replay |
| `reaction-time` | Reaction points ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five trials with early-tap rejection |
| `five-dice-challenge` | Dice category points ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five categories and replay |
| `memory-match` | Pair score ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Eight pairs, dated record, profile and reload |
| `four-in-a-row` | Wins ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five-board loss series and reset |
| `heads-or-tails` | Correct guesses ↑ | Server daily completion and improvement | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Mock server complete flow |
| `higher-or-lower` | Correct guesses ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Ten guesses and replay |
| `rock-paper-scissors` | Round wins ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Ten rounds and replay |
| `tic-tac-toe` | Board wins ↑ | Daily completion | Device best. Resume and cloud unknown | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Five boards and replay |
| `backyard-cornhole` | Tournament score ↑ | Net points and 2/6/10 placement tiers | Guest recovery and account summary | Shared rules summary | Shared effects controls in source. Per-mode playback unknown | OpenArt unknown | Tournament suites exist |
| `brick-blitz` | Level-clear points ↑ | First clears | Device progress / cloud adapter | Unknown | Unknown | Unknown | Mock account restore on reload and explicit device-save sync. Full terminal play pending |
| `neon-pong` | Best completed rally ↑ | Per-match tiers | Device stats / cloud adapter | Controls and XP guide | Effects toggle state verified | Unknown | Guest terminal match, rally reload and rematch on desktop / 390px Chromium |
| `grass-snake` | Completed survival seconds ↑ | Records and time milestones | Device records and account-run code | Swipe and keyboard instructions | Shared effects toggle in source | Unknown | Deterministic bugs, real self-collision, survival record, replay and reload passed in desktop/mobile Chromium |
| `claws-vs-paws` | Battle seconds per level ↓ | Coins and unlocks | Device progress / cloud adapter | Replayable tutorial | Game audio code | Manifest artwork | Simulated battle result and visible tutorial steps |
| `cut-the-cheese` | Shots per level ↓ | Guarded clears and cosmetics | Progress and inventory / cloud adapter | First-level tutorial | Unknown | Manifest artwork | Seeded level table displays shot ordering and assistance |
| `fallen-grid` | Terminal campaign points ↑ | First clears | Local checkpoint. Cloud restore not established | Unknown | Unknown | Unknown | Injected sector and terminal transitions, checkpoint retry |
| `revive-nature` | Plots restored per biome ↑ | Unknown | Local ecosystem state | First-play tour | Unknown | Unknown | Simulated plot milestones and reload |
| `rink-putt` | Strokes per hole ↓ | First clears | Local checkpoint. Cloud restore not established | Unknown | Tracked puck sounds | Manifest artwork | Seeded hole ordering, checkpoint restore and next-hole state |
| `hockey-gear-rush` | Unassisted Rush seconds per room ↓ | Room clears and wearables | Device progress | First-play and replay tutorial | Unknown | Manifest artwork | Seeded room history and tenths-of-a-second display |
| `survive-2026` | Terminal score ↑ | Unknown | Device record. Resume unknown | Tutorial panel | Unknown | Catalog thumbnail missing in source audit | Title-specific completion, accessibility and performance pending |
| `acorn-ascent` | Hint-free placements per branch ↓ | Verified branch clears and cosmetic | Device progress / cloud adapter | Hints | Unknown | Manifest artwork | Title-specific completion, accessibility and performance pending |
| `bugged-out` | Terminal defense points ↑ | Unknown | Device checkpoint suite exists | Unknown | Unknown | Manifest artwork | Build clicks, checkpoint retry and injected terminal transitions. Desktop in catalog |
| `coastline-cruiser` | Terminal driving score ↑ | Unknown | Device records. Resume unknown | Unknown | Unknown | Tracked art | Title-specific completion, accessibility and performance pending |
| `lemon-pound-cake` | Uninterested passers at first full display ↓ | #147 draft. Daily proof, cap 12 | Resume and cloud unknown | Unknown | Unknown | Manifest artwork | Seeded final upgrade, terminal record and reload. Full timed browser run pending |
| `wizards-mana` | Mana at tenth golem ↓ | Unknown | Device checkpoint suite exists | Unknown | Unknown | Unknown | Actual purchase after seeded ninth golem, save and reload. Full forge run pending |
| `whack-a-bug` | Final 20-second score ↑ | #147 draft. At least five verified hits under configured daily rule | Guest best / optional account best. Resume unknown | Unknown | Unknown | Tracked art | Completed guest round, canceled round and record reload on #146. Guest replay on #147 |
| `ferret-life` | Banked items at room unlock ↑ | Unknown | Local banked progress | Unknown | Unknown | Manifest artwork | Seeded banked-item room transition and reload. Desktop in catalog |
| `inbox-hero` | Final three-life score ↑ | #147 draft. Ten turns, eight correct, lives remaining and minimum time. Cap 10 | Local checkpoint | Unknown | Unknown | Unknown | Seeded last-life transition and reload. Full browser session pending |
| `community-garden` | Positive growth milestone ↑ | Unknown | Checkpoint suite exists | Unknown | Unknown | Unknown | Ten approval clicks, growth record, negative-action exclusion and reload |

## Measured candidate startup

Local Chromium 156.0.8078.79 on the repository low profile (360px viewport, 6× CPU slowdown, 180 ms network latency). These are cold startup samples with external services blocked. The trace measures transfer and layout shift for this run. A separate Simon Says rerun on pinned Playwright Chromium 159 passed the 175,000-byte transfer budget at 174,769 bytes and matched main CLS at 0.322. Physical touch, accessibility and sustained gameplay performance remain open. The standalone browser suite distinguishes user-input tests from seeded checkpoints and simulated transitions.

| Game ID | Cold bytes | CLS | LCP (ms) |
|---|---:|---:|---:|
| `simon-says` | 183,868 | 0.322 | 1724 |
| `2048` | 160,471 | 0.697 | 4624 |
| `minesweeper` | 160,471 | 0.261 | 2016 |
| `word-scramble` | 160,471 | 0.261 | 2804 |
| `hangman` | 160,471 | 0.261 | 1812 |
| `reaction-time` | 160,471 | 0.261 | 2112 |
| `five-dice-challenge` | 160,471 | 0.347 | 2844 |
| `memory-match` | 165,154 | 0.261 | 2076 |
| `four-in-a-row` | 160,471 | 0.261 | 2436 |
| `heads-or-tails` | 161,917 | 0.261 | 3108 |
| `higher-or-lower` | 160,471 | 0.261 | 2920 |
| `rock-paper-scissors` | 160,471 | 0.261 | 3692 |
| `tic-tac-toe` | 160,471 | 0.261 | 3120 |
| `backyard-cornhole` | 161,917 | 0.531 | 1560 |
| `brick-blitz` | 125,846 | 0.000 | 3740 |
| `neon-pong` | 115,192 | 0.322 | 3600 |
| `grass-snake` | 98,418 | 0.322 | 3284 |
| `claws-vs-paws` | 606,407 | 0.322 | 13004 |
| `cut-the-cheese` | 1,145,176 | 0.252 | 4444 |
| `fallen-grid` | 102,183 | 0.261 | 3100 |
| `revive-nature` | 132,758 | 0.000 | 2312 |
| `rink-putt` | 2,181,170 | 0.343 | 1780 |
| `hockey-gear-rush` | 212,196 | 0.000 | 4080 |
| `survive-2026` | 136,521 | 0.000 | 1956 |
| `acorn-ascent` | 345,811 | 0.261 | 3748 |
| `bugged-out` | 88,741 | 0.251 | 1060 |
| `coastline-cruiser` | 467,400 | 0.000 | 1412 |
| `lemon-pound-cake` | 341,152 | 0.792 | 3792 |
| `wizards-mana` | 81,875 | 0.192 | 2128 |
| `whack-a-bug` | 99,389 | 0.000 | 1396 |
| `ferret-life` | 307,259 | 0.240 | 3156 |
| `inbox-hero` | 80,835 | 0.243 | 2124 |
| `community-garden` | 81,299 | 0.252 | 1700 |

## Evidence to collect

For each title, verify the terminal gameplay event and score order, device reload and replay, private account history with populated rows, save/restore where applicable, real XP ledger receipts, audio and mute controls, tutorial, art provenance, physical desktop and mobile, keyboard and assistive technology, and per-route performance. Keep unsupported or untested fields open.

## Afternoon cross-session reconciliation

This dated tracker is historical. Use the [Dec 10 per-title QA tracker](https://github.com/pharmermichelle/Personal-Portfolio/blob/19fb52fa1125d816edf5ffcd6c4dd71622e22e3b/docs/retro-game-hub/master-game-tracker-2026-12-10.md) for newer gameplay, replay and sound evidence, and the [afternoon reconciliation](./codex-evening-reconciliation-2026-12-10.md) for current exact heads, artwork and release gates. All 33 routes load on three Chromium profiles. Survive V9 isolated owner visual acceptance is recorded (GH-102); 39 item assets and alternate layered rig approved overall, not integrated or physically gameplay-tested. Candidate Garden, Inbox and 33 catalog icons prepared; no new paid OpenArt provenance or live art claims. #146 current device/account candidate head 732df397fcb8feda39e17e85cbb01aff9c62885f, 7/7 workflows. Keep live XP, hosted restore and physical QA separate.

[December 11 consolidation and verification](./december-11-infrastructure-release-sprint.md#december-11-consolidation) · [Mobile owner acceptance](./owner-acceptance-2026-12-11.md).

[Release and ticket completion evidence](./pre-codex-reset-handoff-2026-12-11.md#release-and-ticket-completion).


## December 12 single-Codex-thread reset addendum

**Current release coordination and exact PR heads:** [single-Codex reset handoff](./single-codex-reset-handoff-2026-12-12.md). This is the superseding operational handoff for the one-thread workflow. Historical inventory, scores and testing evidence above remain retained for traceability; do not treat them as fresh release approval. New draft candidates include Ferret #159, Coastline #166, Plinko #167/#169, Solitaire #171/#173, Rink #168, Grass Snake #170, Brick #172, Tic-Tac-Toe #174 and Cut the Cheese #175. Browser/emulated/seeded tests are distinct from physical Android and real hosted Auth acceptance. No gameplay PR or production SQL was merged or deployed as part of this documentation update.
