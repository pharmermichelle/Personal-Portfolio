# Retro Game Hub phone QA for Michelle

Use the approved candidate URL for the draft being reviewed. Record the candidate commit, phone model, OS, browser, portrait or landscape, and a screenshot or short recording if something differs. The desktop and emulated touch runs have separate evidence in the master tracker.

| Game | Quick phone check | Expected result |
| --- | --- | --- |
| Survive 2026 | In portrait, open and scroll How to Play, close it, then start. Drag to different corners, collide with hazards until the game ends, tap Play Again, and refresh after a finished run. | The card scrolls, the playfield tracks your finger, hits change hearts, results show survival time, replay starts near zero, and the device best remains available. Note visible stutter or delayed movement during a crowded run. |
| Neon Pong | Drag the blue paddle high and low. Play to seven points, tap Rematch, and finish the opposite outcome when practical. Toggle sound, then refresh. | The page stays in place while dragging on the court, terminal scores are correct, rematch starts 0–0, and the rally best persists. Report whether sound and mute behave as expected. |
| Grass Snake | Swipe up, down, left and right in separate legal turns. Try a short swipe and the direction buttons. Eat a bug, wrap an edge, hit your tail, replay, and refresh. | Legal swipes turn the snake, short swipes avoid accidental turns, edge wrap continues play, tail contact ends the run, replay resets the current bug count, and best time survives reload. |
| Coastline Cruiser | Steer with both buttons and the canvas gesture, collide after scoring, enter initials, and replay. Refresh and rotate once. | The whole road stays visible, replay starts in the center at zero, and the prior score appears under the initials you entered. |
| Hockey Gear Rush | Open the four-step guide, complete Room 1 using the checklist, tap Next Room, and refresh. Repeat while turning the phone sideways. | Tutorial text and controls remain reachable, targets accept taps, and Room 2 stays unlocked after reload. |

For authorized account testing, record the XP total and leaderboard or best value before completing a run. Check the receipt after completion, then refresh and verify the same completion appears once. Use a second approved device to verify cloud restore where the game supports it. Record the observed values, game mode, and time. Keep account credentials out of the evidence.

Mark each check **pass**, **fail**, or **blocked** in the linked game ticket. Game art feedback can go to the separate OpenArt session with the game, scene, and screenshot. Candidate approval and release status are tracked separately.

## Additional candidate checks

| Game | Phone check | Expected result |
| --- | --- | --- |
| Community Garden | Use a candidate checkpoint near the final goal. Complete the last upgrade, refresh, cancel restart once, then confirm it. | Completion stays visible after reload. Cancel preserves the garden. Confirm starts nine empty plots at zero points. |
| Revive Nature | Restore the final plot in a candidate biome, reload and harvest a replanted crop. | The first finale awards its bonus. The later harvest earns its normal sale value. |
| Wizard's Mana Forge | Summon the tenth golem from a ready candidate checkpoint and tap Play Again. | Victory appears. Confirmed replay starts a new forge with zero mana and golems. |
