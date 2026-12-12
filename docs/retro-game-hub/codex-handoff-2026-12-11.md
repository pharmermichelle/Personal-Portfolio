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

## Continuation evidence

The gameplay changes are pinned at `851e72c8781d9581c73a3dca73c7542e180f06f8` in [#155](https://github.com/pharmermichelle/Personal-Portfolio/pull/155). All six hosted jobs passed on that gameplay commit. Fourteen focused local browser checks passed using Desktop Chrome (1280×720) and Pixel 7 emulation (412×839), with additional viewport overrides in the Rink rotation test. Rink Putt's test exercises the real goal detector for all ten seeded entries, then verifies the best total and retry timing. Fallen Grid's test uses the real hard-drop control on 30 seeded boards and checks retry, persistence, replay and the mocked client award sequence. Whack-a-Bug's full timed round exercises real start, tapping, completion, replay and reload against controlled spawn randomness.

The database smoke test runs the actual catalog-level reward function and ledger migrations in disposable PostgreSQL 17. Rink Putt's final hole awarded 14 XP, Fallen Grid's final sector 18 XP, and Gear Rush's final room 15 XP. Each rejected an attempt from the wrong account and reuse of a redeemed attempt. A fresh repeat returned zero XP. Hosted auth and edge issuance remain outside this evidence.

| Measure | Reconciled count | New scope |
| --- | ---: | --- |
| Complete gameplay loops | 31/33 | Add Fallen Grid, Ferret Life, Claws vs. Paws, Bugged Out, 2048, Brick Blitz, Coastline Cruiser, Acorn Ascent, Backyard Cornhole, Whack-a-Bug, Revive Nature and previously verified terminal/reset evidence for Simon Says, Reaction Time, Four in a Row and Rock Paper Scissors. Rink Putt retains separate seeded campaign evidence. |
| Local persistence | At least 20/33 | Add Backyard Cornhole, Brick Blitz, Acorn Ascent, Whack-a-Bug and 2048 with earned local records after reload. |
| Complete guided tutorials | At least 2/33 | Gear Rush and Backyard Cornhole have complete verified guided flows. Rink Putt, Fallen Grid and Whack-a-Bug add complete reopenable help checks. |
| Short per-title performance budget passes | At least 8/33 | Add Whack-a-Bug and Brick Blitz on low and mid. Four in a Row passed an initial pair but warned on the settled repeat, so it is excluded. |
| Physical-device acceptance | 0/33 | Owner runs remain pending. See the phone checklist. |
| Live XP | 0/33 | Exact hosted receipt and ledger readback remain pending. |
| Account persistence | 0/33 | Isolated authenticated account sync and restore remain pending. |
| Full production readiness | 0/33 | Owner acceptance, applicable live integrations and approved deployment verification remain pending. |

Use the [Android checklist](./physical-phone-qa.md) and [release readiness](./release-readiness-2026-12-11.md) for dependency and acceptance details. The next gameplay work is to close unseeded Rink Putt and Fallen Grid, exercise natural Revive Nature biome purchases and care, then work through the remaining open titles in the tracker.

[The eight-route performance sample](./qa-campaign-performance-2026-12-11.json) used Chromium 156.0.8078.79, eight-second settled samples and the existing suite budgets. Rink Putt now records a real touch entry into Play mode. Its first-action diagnostic warned on both profiles, and its low sample warned on layout shift. Fallen Grid's mid heap-growth diagnostic needs a repeat and allocation profile. Five classic modes show low layout shifts and need layout attribution before changing their shared shell.

The 2048 follow-up passed four desktop and emulated-touch tests. Boards seeded one move before the result verify a 2048 merge, no-move loss, disabled terminal controls, reset and local best after reload. The full fresh-board victory remains open and the seeded win is outside the complete-loop count.

A follow-up Revive Nature run restored Pasture, Lakeside and Desert from a fresh desktop save through quick care, harvest and real World Map purchases. Scripted button activations accelerated repeated care and never wrote the save directly. After Desert, the balance was $3,784 against a $4,500 Mountain purchase. The next run used 18 extra cactus-fruit harvests in each profile to afford Mountain while retaining cash for supplies. Desktop and emulated touch each restored all 100 plots, reached the region finale, reloaded all four restored biomes and reset to biome selection. The run used scripted repeated care button activation and regular purchase and reset controls. A confirmed reset now clears the in-memory save before the unload handler runs. During the first run, quick-harvesting within the farmer's movement delay replaced the finale dialog. Cancelling the stale callback fixed that path. Four focused browser checks passed on desktop and emulated touch, including the existing 100-plot finale fixture and the new fast-harvest regression.

Two additional settled low-profile Survive pairs measured 16.8/16.7 ms p95 for #154 and 16.8/33.3 ms for the combined history candidate. Empty-cache Rink Putt first action fell below 4 seconds on both profiles when the runner stopped waiting for all assets first. The low layout shift persisted at 0.3435 around Play entry. Retain the performance budget and investigate that transition independently of network loading.


## Backyard Cornhole follow-up

The previous #155 head `07be4df5bfdbc14386af7ba50345b967962b8bbe` passed all six hosted checks. New Cornhole local runs use Chromium Desktop Chrome (1280×720) and Pixel 7 emulation (412×839). The fixture drives aim and power through the normal controls with a deterministic clock and CPU throws. It wins all five matches, follows the lower route after a first loss, verifies elimination after a second loss, reloads either outcome, and resets to a new guest tournament while retaining device best. All four tutorial screens are reachable. The tutorial now explains keyboard controls and returns focus when dismissed. The signed-in summary test uses synthetic responses. Physical timing, authenticated persistence and live rewards remain pending. [GH-63](https://michellew-team.atlassian.net/browse/GH-63)


Brick Blitz coverage uses a test-only fixture to place the ball at the last collision of each level. Real physics and scoring trigger the twelve clears. Desktop and emulated touch also verify three-life defeat, replay and the restored device unlock and accumulated score. The desktop regression reproduces stale movement by holding Right, dispatching blur before keyup, and resuming. Pause now clears both held keys and any retained pointer position. Physical input acceptance, live XP and authenticated restore remain open. [GH-93](https://michellew-team.atlassian.net/browse/GH-93)


In the [settled performance samples](./qa-cornhole-brick-performance-2026-12-11.json), Brick Blitz passed both profiles at 16.8 ms low and 16.7 ms mid p95. Cornhole measured 16.8 ms p95 on both profiles. Its low layout shift was 0.701, above the existing 0.1 threshold. Combining the separate #153 header draft in a local comparison tree measured 0.208 in one low sample, so the layout check remains open. The port-3000 owner preview for the new cases could not be verified. The local listener returned an empty response and a second process could not bind the port.


## Individual game sprint

Draft #155 baseline `bbce5a7dd099a5db05b23616a5947e50badda5cc` passed all six hosted jobs. The six remaining loops are Claws vs. Paws, Cut the Cheese, Fallen Grid, Rink Putt, Bugged Out and Ferret Life. Ferret Life has two implemented rooms. The last next-room action has no destination, and #142 overlaps its room transitions. The first two advanced campaign tests below use real generated game states and accelerated automated input. Neither establishes human difficulty or physical touch acceptance.

- 2048 started with two normal tiles and unmodified random tile generation. A solver chose legal key moves through the game input handler. Desktop reached 2048 in 1,042 moves with score 21,068. Pixel 7 emulation reached it in 1,027 moves with score 21,088. Replay and best-score reload worked. The mobile run also made a normal touch move after reset. [GH-78](https://michellew-team.atlassian.net/browse/GH-78)
- Brick Blitz used all generated bricks and normal random serves. A pointer driver read trajectories to aim and advanced the same fixed-step physics used by the game. A desktop run and an emulated-touch run each cleared all 12 levels with 6,315 accumulated points. The touch run confirmed Level 12 after reload. Existing browser regressions cover game-over and keyboard focus loss separately. Hosted reward deduplication stays pending. [GH-93](https://michellew-team.atlassian.net/browse/GH-93)
- Coastline #151 at `ad454c939b6cf46d8196c598f82294fd06f49ab5` added a deterministic spawn test that steers away from normal traffic, earns a real point, then returns to traffic for a loss. It saves initials, replays at zero and restores the record after reload. Five focused checks passed with one keyboard-only skip on mobile. [GH-105](https://michellew-team.atlassian.net/browse/GH-105)
- Cornhole's existing Session 1 integration head `0fa37a2885c82d8b000b1822e78bb57c660707fe` passed a short settled 360×800 low probe at 0.0619 layout shift and 50 ms p95. The exact earlier #155 measurement was 0.7013 and 16.8 ms. The integration probe includes other changes, so it cannot attribute the improvement to #153 alone. Repeat on the final paired candidate before counting a performance pass. [GH-63](https://michellew-team.atlassian.net/browse/GH-63)
- The [V9 art handoff](https://github.com/pharmermichelle/Personal-Portfolio/blob/ff8ffeda55396cb1ec8719161c9aef83296912c8/docs/retro-game-hub/art-sprint-2026-12-10/CODEX-HANDOFF.md) and #154 at `9e07ae4f3ef9da21d8a42c037e8d4f48fa6c2edc` match byte-for-byte for all 39 Survive item WebPs, 77,088 bytes total. Rig and HUD acceptance and the Garden, Inbox and catalog integration paths remain open. No additional archive was produced.

- Acorn Ascent completed all ten branches on Desktop Chrome and Pixel 7 emulation. The tests read each generated solution, then used normal selection, rotate and canvas placement controls, without placing pieces or clearing stages through a state fixture. Both restored the checkpoint after Branch 5 and the finale after Branch 10, then replayed at Branch 1 with zero acorns. Two checks passed. [GH-103](https://michellew-team.atlassian.net/browse/GH-103)


## Coastline release wait

The pinned v1.0.9 candidate `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f` passed all six hosted checks. The Android link in the phone checklist is active while the workspace runs. The independently releasable #150 group follows it. Historical owner observations were reconciled separately from current candidate acceptance.

Bugged Out reached an unseeded defeat in the endless mode, retried the original checkpoint, then defeated the first generated wave with four towers. Desktop and mobile-emulated Chromium using mouse input verified Wave 2 and earned score after reload. This takes the loop count to 28/33. The catalog still declares desktop support for Bugged Out. [GH-104](https://michellew-team.atlassian.net/browse/GH-104)

On Session 1's exact `c0a011e2ef8643835b3d1472c1854038ae78275b` integration head, Cornhole passed the existing short gameplay budget on both profiles. Chromium 156 settled low measured 0.0648 layout shift and 16.8 ms p95, while mid measured 0.0094 and 16.7 ms. Keep this evidence attached to the integration head and retain the shared layout changes with Session 1. [GH-63](https://michellew-team.atlassian.net/browse/GH-63)


## Next acceptance candidate and continued audit

Coastline #151 remains frozen at `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f` with six successful hosted checks. The second [sign-in-only owner preview](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/retro-game-hub.html) serves #150 at `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde`, v1.0.10. All three changed games loaded on the Pixel 7 browser profile, and the playable files matched the candidate. The [phone checklist](./physical-phone-qa.md) limits retesting to changed paths. After v1.0.9 ships, reconcile the version line before checking the final #150 publication SHA.

Claws vs. Paws now offers Replay in the trail navigation when a prior level exists. Desktop replay previously depended on a map node that could be clipped behind navigation. Both browser profiles won the first real siege, restored the save, repeated a prior level without new rewards, reached a natural later defeat and retried its level. The test accelerates unmodified combat updates. It does not seed combat, change units, or call win/loss handlers. Two expanded campaign checks passed, and both shared effects checks passed in the previous focused run. This brings the gameplay count to 29 of 33. Later bosses and live account checks remain pending.

Remaining loops are Cut the Cheese, Fallen Grid, Rink Putt and Ferret Life. Standalone promotion options from #155 are in [release readiness](./release-readiness-2026-12-11.md).


## December 12 audit continuation

- Fallen Grid cleared all 30 generated sectors in the desktop and Pixel 7 Chromium profiles. The solver evaluated copies of generated boards and sent keyboard events or pointer events to the original controls. Normal board generation, collision, scoring and final checks remained active. Desktop scored 146,800 over 94 rows, and touch scored 143,000 over 92. Emulated touch also restored the finale and reset the campaign to Sector 1 at zero. [Results](./qa-fallen-generated-campaign-2026-12-12.json)
- Ferret [#159](https://github.com/pharmermichelle/Personal-Portfolio/pull/159) at `91ae9e9e89bdc4701bf0fbc3bfddd70d47cabb42` passed ten focused local tests and all six hosted checks. The follow-up touches tests only. It updates stale expectations and uses the real spawner with deterministic spawn inputs for two room goals, each earned through normal pickup and deposit handlers. The finale survives reload and replay resets the chapter. Separate movement tests cover keyboard and emulated touch; physical testing remains open.
- Cut the Cheese cleared its actual opening board through normal aiming and fire on both browser profiles. It restored Level 2, timed out on accelerated normal timer steps and retried Level 2. Two checks passed. Evidence covers the opening loop. Later progression and the terminal boundary stay open.
- Rink Putt remains open for an unseeded course run. Its all-hole seeded regression, mobile drag and checkpoint evidence remain valid.
- Claws layout probe used only a local combination with Session 1's existing header-slot support at `8edde4ce`. Low CLS measured 0.0016 versus approximately 0.386 in the standalone sample; frame p95 was still 33.4 ms. Shared integration and repeat exact-head performance remain pending.
- [Coastline v1.0.9 Android preview](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/minigame/coastline-cruiser/cruiser.html) and [v1.0.10 Android preview](https://ab35f9f45bdc8191b2b0b68f5e041de0--3000--preview.chatgpt.site/pr-150/retro-game-hub.html) serve the exact frozen candidates. Both have all six checks green. Their approval and publication sequencing stays in [release readiness](./release-readiness-2026-12-11.md).

## December 12 release-first handoff

The remote release sequence moved while the game candidates were being prepared. Main now labels the Hub v1.1.0 at `fd35cebf`. [Layout #153](https://github.com/pharmermichelle/Personal-Portfolio/pull/153) carries v1.1.1. [Coastline #151](https://github.com/pharmermichelle/Personal-Portfolio/pull/151) moved remotely to `79e663f4a5def68e29cb41d209289f9bb2cb0184`, with badge v1.1.2 and #153 as an ancestor. Its Coastline game files match the original acceptance candidate `55c8fbb5c6a99e5103c73bd1ad5baecb838db61f`, still served by the frozen Android preview with six passing exact-head checks. Coordinate branch ownership, release order and final-head approval with Session 1 before publication. [#150](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) has six green checks at `5398d45b82a4ebc8a48a1edb697ae90c2e5f0fde` and requires version reconciliation and final CI after Coastline. [Brick Blitz and Grass Snake #161](https://github.com/pharmermichelle/Personal-Portfolio/pull/161) isolates the two gameplay fixes at `47d9a1459485b02e02b4b4f7b41a251376d84760`. See the [prioritized Android checks](./physical-phone-qa.md#next-production-releases).

**32/33 gameplay loops.** Rink Putt completed all ten holes from an empty browser profile at `3e7f2d386e512a384be7af150f6483a459bff8ff` in desktop Chromium. An automated aim planner used normal aim and release handling and accelerated physics with deterministic goalie randomness. The per-hole results were 3, 3, 3, 3, 6, 4, 6, 4, 3 and 4. The finale and 39-stroke device best restored after reload. Separate touch coverage uses seeded progression. Cut the Cheese remains open for a continuous campaign. Its previous Level 201 overflow now saves a Level 200 finale. A seeded last-match fixture passed desktop and emulated-touch completion, reload and replay. Physical and authenticated candidate acceptance remain pending.
