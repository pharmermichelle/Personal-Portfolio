# Android Chrome · v1.11.0 owner acceptance

**Physical status pending on all 38 games.** Start with the high-risk checks below. Minutes are hands-on estimates per pass, excluding retries, setup, extra accounts and waiting for UTC midnight. Use [isolated staging](phase-3b-staging.md) only. The password-protected Cloudflare Worker supports guest actions only. Never enter player credentials there. Run all account steps on the separate approved authenticated test origin.

## Mandatory · highest risk first

1. **Setup (5 min).** Log SHA, URL, device, Android and Chrome versions, viewport, network, UTC time and synthetic account alias. Use a clean test profile. Enlarge text and enable Remove animations. Open Bugged Out! and Coastline Cruiser as guest, tap tower locations and steer both ways. Rotate, background, resume and restore default settings. Require readable text, reachable controls, reduced motion where supported and no account credit.
2. **Ferret Life (20–40 min).** On A collect and bank 10 apples, 5 yarn and 5 coins in the Living Room. In separate attempts force-stop Chrome mid-collection, after a confirmed deposit and on entering the Dining Room. Reopen from the hub. Compare last saved room and deposits, allowing unsaved carried items to be lost. Interrupted unverified play earns zero. On a fresh isolated account finish chapters one and two uninterrupted. Expect +5 then +10, lifetime 15. Replay after clearing only test-site storage and signing back in. No second award.
3. **Whack-a-Bug (6–10 min).** On Wi-Fi hit at least five distinct timely targets in 20 seconds. Check +2 once. Repeat on cellular and during a Wi-Fi handoff. Log tap times and isolated server receipt times without tokens. Compare late taps, double taps and a lost response followed by reload. Only accepted hits count. Require five qualifying rounds to total 10 and a sixth to add zero that UTC day. Investigate lost timely hits or duplicated settlements before sign-off.
4. **Bugged Out! (8–15 min).** Use a fresh garden, place the four unlocked towers, upgrade between waves and defeat the wave-five boss. Expect cumulative +2/4/6/8/10. Leave mid-wave on a separate attempt and check no credit for that wave.
5. **Coastline Cruiser (5–10 min).** Start from cold, steer in each band and count safely passed traffic hazards, excluding teeth. Expect +2/4/6 at 10/25/50 in a continuous drive. Record close passes and challenge readiness. Crash and retry if starting before challenge arrival. Flag any missed eligible threshold.
6. **Daily isolation (10–20 min plus rollover).** For the two daily games above expect a combined +16 in HQ. Replay in a fresh profile on A that day for zero extra. Sign out, check guest, sign in as B and confirm independent rows. Return to A. After UTC midnight retry an old attempt for zero and confirm new verified runs can pay again.
7. **Permanent tiers (20–45 min).** Win Claws vs. Paws campaign levels 1–3, excluding practice. In Revive Nature restore 5/10/15 original plots and check finale bonuses never repeat. In Survive 2026 play actively for 30/60/90 seconds, comparing idle time. Require +4/8/12 cumulative per game. Repeat after a date change and a test-profile reset. No new lifetime credit.

## Mandatory · original gaps

M means missing mobile gameplay with account reporting. K means missing record preservation. All rows passed the new isolated browser tests. On hardware use fresh eligible A, note each best and HQ row before play, then reload the game and HQ after each result. Compare best, unlocks, header and per-game delta. For the ten Classics from 2048 through Tic-Tac-Toe, spend at least ten seconds playing each. Expect +2 each (+20 total), no second daily payout and no regression of a better record.

| Game | Gap | Action and expected result | Min |
|---|---|---|---:|
| Cut the Cheese | M | Drag through level 1 in at least 3 seconds. First clear +6, next level opens. | 2 |
| Grass Snake: Bug Hunt | M | Steer through the first 10 seconds of a fresh hunt. Check +1 at that checkpoint. | 1 |
| Neon Pong | M K | Drag paddle, play at least 20 seconds, win at 7 with a new rally best. Check +6, wins and rally after restart. | 4 |
| 2048 | M | Swipe to merge until no moves or 2048. Check score. | 8 |
| Minesweeper | M K | Reveal safe cells then hit a mine or clear the field. Check retained best. | 2 |
| Word Scramble | M K | Submit five words and check final result. | 4 |
| Hangman | M K | Solve or exhaust guesses on five puzzles. Check solved count. | 5 |
| Reaction Time | M K | Wait for green and tap five times. Check timing record. | 2 |
| Five Dice Challenge | M K | Roll, hold dice and score five categories. Check points. | 3 |
| Four in a Row | M K | Tap columns through five boards. Check prior better win count survives. | 6 |
| Higher or Lower | M | Choose higher or lower ten times. Check correct count. | 2 |
| Rock Paper Scissors | M K | Choose ten throws and check wins. | 2 |
| Tic-Tac-Toe | M K | Finish five boards including a draw if possible. Check wins. | 3 |
| Hockey Gear Rush | K | Clear Rush room 1 unassisted in at least 6 seconds. Check +5, room 2, stars, collection and time after reload. | 3 |
| Backyard Cornhole | K | As guest throw once and wait for CPU reply. Reload and compare bags, score and tournament state. Test signed play separately. | 2 |

## Mandatory · records and remaining games

- **Cut the Cheese (15–30 min).** Compare nine and ten distinct clears. Check Big Cheese and hat in Trophy Room or inventory, repeat a clear and reauthenticate. Expect one unlock and no duplicate. Verify B cannot see A's private progress.
- **Player HQ (10 min).** Use a dedicated isolated history account with 260 synthetic two-XP rows and no other XP. Confirm 520 before and after reload and sign-in. Check first and last page contributions, legacy saves, equipped items and leaderboard privacy. On Coastline Cruiser capture a long uninterrupted drive and compare with a backgrounded attempt. Confirm failed or over-limit submissions leave earlier progress intact and never double-pay.
- **Full sign-off.** Complete any remaining physical rows using the [38-game matrix](xp-integrity.md#matrix) and [release gates](xp-final-acceptance.md#scope-and-player-data). Budget 5–15 minutes per remaining game, longer for full card deals and progression. Record expected and observed values, redacted screenshots and reproducible failures. Leave unavailable checks open. Stop release for data loss, cross-account leakage, missing or extra verified credit, broken controls or unresolved mandatory checks.

## Optional extended coverage

After the mandatory pass, repeat on a second Android model and browser (30 min), play an hour on a low-memory phone, and repeat weak-signal tests across additional carriers (15 min). Keep synthetic accounts and free-tier limits throughout.

## Phase 3C · 15–30 minute owner sessions

Use this schedule to split the mandatory steps above. Complete [isolation checks](phase-3b-staging.md#phase-3c--owner-setup-and-stop-conditions) first. Only guest actions work on the guest Worker. For every session record the build, device, Chrome version, network, account alias, UTC interval, before/after HQ game row and total, and reload result. Save redacted screenshots or a short clip of the specific evidence below. Never capture passwords, tokens or raw network headers. Start eligible games with unused test milestones. Separate badge XP from game XP. If a game needs longer, repeat a 15–30 minute slot. Preserve the session when proof requires continuous play. Mark unfinished objectives pending.

| Order | Minutes | Games and actions | Expected result and evidence |
|---|---:|---|---|
| 1 | 20 | Bugged Out! and Coastline Cruiser as guest with enlarged text, reduced motion, rotation and backgrounding. Then play Bugged Out! as A through wave five. | Record usable controls, no guest credit, abandoned wave unpaid and boss clear at +10. |
| 2 | 20 | Coastline Cruiser cold start, pass 10/25/50 hazards, crash, retry. Switch to B and back to A. | Capture hazard counts and +2/4/6, combined daily +16 across session 1 and 2, B isolated. |
| 3 | 20 | Whack-a-Bug on Wi-Fi then cellular. Repeat five-hit rounds, switch networks, retry a dropped response. | Match tap and server arrival times to accepted hits. Five successful rounds +10, sixth +0. Keep cellular open without private routing. |
| 4 | 20 | Ferret Life force-stop during collection, after banking and at Dining Room transition. | Photograph deposits and room before and after relaunch. No unverified payout. |
| 5 | 25 | Ferret Life on fresh account, finish chapters one and two without interruption, replay. | Capture +5 then +10 and lifetime 15 after sign-in. |
| 6 | 20 | Across UTC midnight retry an old Bugged Out! wave and Coastline Cruiser drive. Start fresh and repeat the first milestones. | Record server date, stale +0 and new wave one and ten hazards +2 each. |
| 7 | 25 | Claws vs. Paws practice then campaign 1–3. Survive 2026 compare idle with active 30/60/90 seconds. | Practice/idle +0. Capture +4/8/12 per game and a repeated win. |
| 8 | 25 | Revive Nature restore 5/10/15 original plots and replay finale. | +4/8/12. Record cash before/after each finale bonus and replay, no double cash. |
| 9 | 20 | Later date, clean test profile. Repeat first paid tier of Claws vs. Paws, Revive Nature, Survive 2026 and Ferret Life on their original accounts. | All +0. Capture unchanged lifetime rows after reauthentication. |
| 10 | 25 | Cut the Cheese clear ten distinct levels and retry. Open Trophy Room, change accounts. | Capture level 1 +6, nine vs ten clears, one Big Cheese unlock and hat, B isolated. |
| 11 | 20 | Player HQ load 260-row fixture, check leaderboard privacy and saved equipment. Coastline Cruiser run a long drive and background a second drive. | Capture 520 on fixture before/after reload, last page, saved equipment, uninterrupted vs interrupted receipts and no duplicate. |
| 12 | 20 | Grass Snake: Bug Hunt, Neon Pong, Hockey Gear Rush and Backyard Cornhole. Follow original gap rows above. Finish a signed Cornhole end as well. | Capture +1, +6, +5 respectively, and Cornhole restored bags plus signed eligible net points. |
| 13 | 20 | 2048, Minesweeper, Word Scramble and Hangman. Complete the four gap rows above. | +8 combined. Capture retained bests and daily flags. |
| 14 | 20 | Reaction Time, Five Dice Challenge, Four in a Row and Higher or Lower. Finish specified rounds above. | +8 combined. Capture prior best surviving a poorer result. |
| 15 | 20 | Rock Paper Scissors and Tic-Tac-Toe as above. Memory Match find eight pairs. Heads or Tails flip ten times. Play each for at least ten seconds. | +2 each once daily. Capture final boards, counts and reload. |
| 16 | 20 | Simon Says repeat ten rounds. Brick Blitz clear level 1. Fallen Grid clear sector 1. | Capture first eligible +2, +3 and +4 respectively and saved progress. |
| 17 | 20 | Rink Putt complete first goal. Acorn Ascent clear first level. Snowbound Sprint steer for 10–19 active seconds then collide on first run. | Capture +5, +2 and +1 respectively, including final collision. |
| 18 | 25 | Wizard's Mana Forge earn five then ten golems. Community Garden reach 50 growth then 100 with all structure goals. | Capture growth, structures and golem counts. Each earns +4 then +8 once. |
| 19 | 25 | Inbox Hero answer at least eight of ten correctly with a life left. Lemon Pound Cake purchase all nine upgrades and reach full display. | Record final answers and display, daily ceilings 10 and 12 respectively. |
| 20 | 25 | Solitaire finish issued deal to all four foundations, repeat on same UTC day. | Capture all 52 cards, first +2 and no repeat. |
| 21 | 25 | FreeCell use legal reserve and tableau moves to finish all foundations. Reload. | Capture 52 cards, +2 once that day and saved best. |
| 22 | 15 | Plinko lock and release five drops. Neon Dispatch deliver successfully then finish the shift with all lives spent. Play each at least ten seconds. | Capture five bins, delivery count, +2 each once daily. |

**Optional after mandatory evidence** · Repeat sessions 1 and 3 on another handset or carrier for 20 minutes each. For memory pressure use three consecutive 20-minute Coastline Cruiser blocks, recording responsiveness, reload recovery and unchanged daily cap.
