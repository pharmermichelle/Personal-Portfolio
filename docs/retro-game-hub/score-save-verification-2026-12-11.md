# #146 title verification — December 11

Target head `732df397fcb8feda39e17e85cbb01aff9c62885f`. All 33 routes opened in desktop and mobile Chromium. — means no documented evidence for that field at this candidate. A fixture may seed gameplay or records. Session 2 checks on other heads are not counted here.

| Game | Terminal / win-loss | Replay or restart | Device history | Account history | Local checkpoint | Cloud restore | Interruption / conflicting revisions |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `simon-says` | Wrong-input terminal | Restart | — | — | — | — | — |
| `2048` | Real terminal board | Passed | Terminal score reload | — | Manual save/resume | — | — |
| `minesweeper` | Board clear and mine loss | Passed | — | — | — | — | — |
| `word-scramble` | Five rounds | Passed | — | — | — | — | — |
| `hangman` | Solved/lost words and five-round finish | Passed | — | — | — | — | — |
| `reaction-time` | Five attempts and early rejection | — | — | — | — | — | — |
| `five-dice-challenge` | Five categories complete | — | — | — | — | — | — |
| `memory-match` | Completed match | Passed | Best persisted | Populated history switch fixture | — | — | — |
| `four-in-a-row` | Five-board loss series | Passed | — | — | — | — | — |
| `heads-or-tails` | Ten turns with mocked receipt | Passed | — | — | — | — | — |
| `higher-or-lower` | Ten guesses | Passed | Best retained | — | — | — | — |
| `rock-paper-scissors` | Terminal series with ties and wins | Checked lock | — | — | — | — | — |
| `tic-tac-toe` | Five-board series with a won board | Checked board lock | — | — | — | — | — |
| `backyard-cornhole` | Seeded confirmed account records | — | — | — | — | Separate account resume pending | — |
| `brick-blitz` | — | — | — | — | Mock level save | Clean Chromium context fixture | Lost-response/reopen fixture; import conflict choice |
| `neon-pong` | Completed guest match | Rematch | Persisted | — | — | Physical pending | — |
| `grass-snake` | Real self-collision with deterministic bugs | Passed | Terminal reload | — | — | — | — |
| `claws-vs-paws` | Simulated victory | — | Record fixture | — | — | Physical pending | — |
| `cut-the-cheese` | Level-history presentation | — | Seeded fixture | — | — | Physical pending | — |
| `fallen-grid` | Injected sector and terminal transitions | Checkpoint retry | Terminal fixture | — | Sector fixture | — | — |
| `revive-nature` | Simulated restoration milestones | — | Persisted | — | — | — | — |
| `rink-putt` | Injected completed-hole transitions | Checkpoint retry | Seeded history | — | Hole fixture | — | — |
| `hockey-gear-rush` | Room history rendering | — | Seeded fixture | — | — | — | — |
| `survive-2026` | — | — | — | — | — | — | — |
| `acorn-ascent` | — | — | — | — | — | Physical pending | — |
| `bugged-out` | Injected defeat and wave transitions | Checkpoint retry | Distinct terminal fixtures | — | Wave and build fixture | — | — |
| `coastline-cruiser` | — | — | — | — | — | — | — |
| `lemon-pound-cake` | Seeded final upgrade victory | — | No duplicate on restore | — | — | — | — |
| `wizards-mana` | Tenth golem from seeded progression | Play Again fixture | Persisted | — | Progression/boost fixture | — | — |
| `whack-a-bug` | Timed guest finish and aborted-run exclusion | Passed | Dated device record | — | Best only | Mock account best + guest isolation | Guest/account choice fixture |
| `ferret-life` | Seeded room transition | — | Banked fixture | — | Banked fixture | — | — |
| `inbox-hero` | Seeded last life and terminal replay | — | No duplicate on restore | — | Seeded last life | — | — |
| `community-garden` | Ten approvals milestone | — | Growth persisted | — | Growth fixture | — | — |

Shared SQL account isolation and save ownership do not prove game-specific hosted restore. The physical queue prioritizes two-device behavior for the six shared adapters and the separate Cornhole account path. Pure reducer, ordering and bounded transition cases can be repeatably automated. Real mobile gesture, accessibility and provider/cross-device behavior require physical or real hosted acceptance. See the [consolidated checklist](./december-11-infrastructure-release-sprint.md#owner-acceptance).

## XP integration continuation

At #147 `619c554f65e80d2750f939363171a224815f1970`, Cake completed a fresh real-clock guest run with deterministic randomness in desktop and emulated mobile Chromium. Victory survived reload, Start stayed hidden until Play Again, and the focused fixture confirmed the restored win did not record a duplicate. Inbox guest restore, terminal game over and replay passed on both emulated profiles. These are separate from #146 evidence and do not establish physical input, hosted Auth or production XP. See the [reset continuation](./pre-codex-reset-handoff-2026-12-11.md#continuation-after-reset).
