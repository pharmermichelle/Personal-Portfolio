# Retro Game Hub QA executive handoff — December 11, 2026

[Release readiness](./release-readiness-2026-12-11.md) pins the two independent drafts and their hosted checks. [The master tracker](./master-game-tracker-2026-12-10.md) and [game matrix](./game-matrix.md) record current coverage. Use the [phone checklist](./physical-phone-qa.md) for candidate acceptance.

| Measure | Evidence-backed count | Counting rule |
| --- | ---: | --- |
| Complete gameplay loop verified | 16/33 | Browser-terminal objective and replay/reset evidence for Minesweeper, Word Scramble, Hangman, Memory Match, Heads or Tails, Higher or Lower, Five Dice, Tic-Tac-Toe, Neon Pong, Grass Snake, Survive 2026, Lemon Pound Cake, Inbox Hero, Hockey Gear Rush, Community Garden and Wizard. Deterministic randomness and accelerated clocks count. This covers the documented loops, with other modes and physical inputs pending. |
| Live XP verified | 0/33 | A live receipt and ledger readback against the exact release pair are required. Mocks and source review remain separate. |
| Local persistence verified | At least 15/33 | Reload/checkpoint evidence for Simon, Memory Match, Heads or Tails, Neon Pong, Grass Snake, Fallen Grid, Rink Putt, Revive Nature, Gear Rush, Survive, Coastline, Cake, Wizard, Inbox and Garden. |
| Account persistence verified | 0/33 | Hosted QA identity and account-owned data restored in another session or device. |
| Complete tutorial verified | At least 1/33 | Gear Rush's four-step first-play tutorial reached its finish action. Help and partial-tour checks stay in the matrix. |
| Per-title performance budgets verified | At least 6/33 | Survive, Coastline, Garden, Gear Rush, Revive and Wizard passed both local first-action gameplay diagnostics. These are short samples. [Raw progression and art diagnostics](./qa-progression-runtime-2026-12-11.json) |
| Physical gameplay acceptance remaining | 33/33 | Exact candidate gameplay is the acceptance target; isolated art sign-off has its own scope. |
| Fully production-ready | 0/33 | Exact deployed bytes, applicable live integrations and owner acceptance are still pending. |

The continuation adds Garden's goal completion and confirmed replay, replay-safe Revive biome completion rewards, all fifteen Gear Rush rooms, and Wizard's earned victory from a fresh game. Revive's fixture sets crop maturity, then harvests all 100 plots and checks each biome's rewards in the real UI. Biome purchase requirements and natural care through all 100 plots still need a full run. Gear Rush first-play and later-room fixtures use separate starts and clear the rooms with real controls. Live first-clear receipt and duplicate prevention are Session 1 QA.

## Next work

1. Verify the latest stacked drafts' hosted checks, then run integrated Survive art and Coastline steering on an approved phone candidate.
2. Give Session 1 the pinned history conflict and Coastline replay checks from the release note. Test live reward, account sync and leaderboard receipts only with isolated credentials.
3. Continue with Rink Putt's remaining holes and Fallen Grid's remaining sectors, then add natural Revive biome purchases and care coverage.
