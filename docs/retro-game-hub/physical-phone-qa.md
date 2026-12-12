# Retro Game Hub phone QA for Michelle

Use the approved candidate URL for the draft being reviewed. Record the candidate commit, phone model, OS, browser, portrait or landscape, and a screenshot or short recording if something differs. The desktop and emulated touch runs have separate evidence in the master tracker.

## Next production releases

These previews require workspace sign-in and use synthetic services. The #151 link serves the frozen game acceptance build. The GitHub draft has since acquired the shared layout candidate and a new version badge. Report the Android result separately from publication approval. Earlier evidence and checks for other drafts are below.

| Order and candidate | Android check | Expected result | Time and ticket |
| --- | --- | --- | --- |
| 1. #151 · `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f` | [Coastline Cruiser](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/minigame/coastline-cruiser/cruiser.html). Steer, score, crash, save initials, tap Replay and reload. | Road fits the phone. Replay centers the car at zero. The saved score and initials remain after reload. | 3 min · [GH-105](https://michellew-team.atlassian.net/browse/GH-105) |
| 2. #150 · `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde` | [Survive 2026](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/minigame/survive-2026/index.html). Scroll and close the tutorial in portrait, tap Start and drag. [Revive Nature](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/minigame/Revive-nature/revive-index.html). Open the tour and tap through its first steps. | Tutorial controls stay reachable. Survive starts and follows drag input. Revive's tour targets respond to taps. Automated checks already cover Cake victory reload and replay. | 3 min · [GH-102](https://michellew-team.atlassian.net/browse/GH-102), [GH-99](https://michellew-team.atlassian.net/browse/GH-99) |
| 3. #161 · `47d9a1459485b02e02b4b4f7b41a251376d84760` | [Brick Blitz](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-161/minigame/brick-blitz/index.html). Drag the paddle, switch apps mid-gesture, return and drag again. [Grass Snake](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-161/minigame/grass-snake/index.html). Read the guidance, swipe and cross an edge. | The paddle stops accepting the old drag and resumes on new input. The instructions stay legible, swipes steer, and the snake wraps. | 2 min · [GH-93](https://michellew-team.atlassian.net/browse/GH-93), [GH-95](https://michellew-team.atlassian.net/browse/GH-95) |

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

## Acceptance by draft

The [Coastline #151 Android preview](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/minigame/coastline-cruiser/cruiser.html) serves frozen Arcade v1.0.9 commit `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f`. It requires workspace sign-in, uses synthetic services, and is available while the workspace is running. The earlier #155 preview has been replaced. The separate [#150 Android hub preview](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/retro-game-hub.html) serves v1.0.10 at `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde`. Both links require workspace sign-in. Preview slots for #154 and #155 are pending.

| Draft and candidate | Android check | Expected | Time | Jira |
| --- | --- | --- | --- | --- |
| [#150](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) · `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde` | [Survive 2026](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/minigame/survive-2026/index.html). Scroll and close How to Play, start, drag around the field, lose, replay and reload. | Tutorial and Start stay reachable, drag stays in the playfield, replay resets the timer and the best survives reload. | 3–5 min | [GH-102](https://michellew-team.atlassian.net/browse/GH-102) |
| #150 · same SHA | [Lemon Pound Cake](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/minigame/pound_cake/index.html). Win, reload the result, then tap Play Again. | New bakery starts and the result clears. | One run | [GH-106](https://michellew-team.atlassian.net/browse/GH-106) |
| #150 · same SHA | [Revive Nature](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/minigame/Revive-nature/revive-index.html). Open the tour, buy a biome, care for a plot and reload. | Tour and controls remain reachable. Saved care and biome restore. | 3–5 min | [GH-99](https://michellew-team.atlassian.net/browse/GH-99) |
| [#151](https://github.com/pharmermichelle/Personal-Portfolio/pull/151) · `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f` | Coastline Cruiser. Steer, collide after scoring, enter initials, replay immediately, then reload. | Full road fits, replay centers at zero, prior score and initials remain. | 3 min | [GH-105](https://michellew-team.atlassian.net/browse/GH-105) |
| [#154](https://github.com/pharmermichelle/Personal-Portfolio/pull/154) · `9e07ae4f3ef9da21d8a42c037e8d4f48fa6c2edc` | Survive 2026. Compare pickup and hazard shapes in portrait. Move through a crowded screen until loss and replay twice. | Items are distinguishable, HUD remains legible, and repeat runs feel responsive. | 4 min | [GH-102](https://michellew-team.atlassian.net/browse/GH-102) |
| [#155](https://github.com/pharmermichelle/Personal-Portfolio/pull/155) · `851e72c8781d9581c73a3dca73c7542e180f06f8` | Rink Putt. Open Help, select Slapshot, drag and release, rotate to landscape, retry a hole as the goal animation plays, reload. | Controls remain reachable, retry stays on the selected hole, and the furthest completed hole persists. | 4 min | [GH-100](https://michellew-team.atlassian.net/browse/GH-100) |
| #155 · same gameplay commit | Fallen Grid. Open Help, rotate, drop and clear rows; deliberately top out, then retry. Whack-a-Bug. Tap a vacant well before a bug spawns, score, finish, replay and reload. | Grid retries the unlocked sector. Vacant wells score zero, a bug scores once, replay starts at zero, and the best survives reload. | 5 min | [GH-98](https://michellew-team.atlassian.net/browse/GH-98), [GH-108](https://michellew-team.atlassian.net/browse/GH-108) |


For the updated #155 candidate, add these checks when its exact-head preview is assigned. Use the URL assigned to the exact #155 acceptance head.

| Game | Phone check | Expected result | Time | Jira |
| --- | --- | --- | --- | --- |
| Backyard Cornhole | Step through How to Play. Tap the aim bar in the center and tap the power meter in the gold zone. Finish one four-bag end, reopen Help and refresh. | Throws score 3, 1 or 0 as shown. An end applies net points, Help returns to the game, and the guest checkpoint resumes. | 4–6 min | [GH-63](https://michellew-team.atlassian.net/browse/GH-63) |
| Brick Blitz | Tap and hold Left or Right, drag the paddle, switch to another app mid-play, return and resume without touching the controls. Lose the remaining balls and select Try Again. | App switching pauses. The paddle stays put after resuming until you steer again. Try Again resets the current level to three lives. | 3 min | [GH-93](https://michellew-team.atlassian.net/browse/GH-93) |

Historical Android evidence for Hangman, Cornhole and 2048 stays in the acceptance matrix. Those games are outside the changed gameplay in these two candidates. The #150 checklist is limited to the changed paths.
