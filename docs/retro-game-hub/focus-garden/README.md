# Focus Garden · Phase 5 release candidate

[Owner decisions and publication sequence](candidate.md) · [Android USB checklist](phone.md#windows-quick-acceptance-card) · [Facebook and X drafts](launch/week.md)

### Candidate verification

Starting SHA efbddcddbcc2aee1a468f1f61554017087cdaa1e passed Portfolio analytics checks, Retro arcade regression and Arcade performance. See draft #223 for the resulting head and hosted checks.

- Four solver tests passed. The regenerated 40-row audit matched puzzles.md, including the two-step tutorial, double harvest, acorn, pool and mushroom introductions. All eight orientations per bed and the full 245-day cycle solved. The browser audit requested both hint levels for every move on a shortest path through all 40 beds. Both profiles reached 40 gold, five stamps, Northern lights and both hidden entries. The first-bed vertical detour now explains how to continue in four steps.
- Local Chromium, mocked services, desktop and Pixel 7 emulation. The initial targeted run passed 38 repository cases and skipped the two desktop touch cases. Four additional temporary mouse variants passed. The full-campaign hint check added two passes. The save-format and tutorial/season follow-up passed four including two reruns. No tests disabled. The Plinko cases in catalog.spec.js require tap input at 320 and 390 CSS pixels with 125% text. Both passed with touch and independently with click, including overflow, 44-pixel targets, navigation and search. No defect observed in either skipped combination.
- Covered blocked paths, undo, tap/swipe, replay, UTC rotation and same-day deduplication, revision 3 upgrades, broken and missing primary slots, future formats, stale writers, unavailable storage, offline input followed by reconnect and reload, habitat, shell, lighting, rain through all seasons, reduced motion, accessible labels and last missing bed out of order. A missing primary now uses recovery. A changed primary stops stale saves. Artwork verification passed. Existing shots still show the same screens. Late scenes use prepared local progress.
- No installed offline shell or guaranteed cold offline start. Chrome emulation cannot certify TalkBack, touch edges or real phone performance. Record those separately before approval.

[Private Android setup](phone.md) · [40-bed audit](puzzles.md) · [Day garden](glade.png) · [Dusk garden](dusk.png)

Phase 4 continues a613d57a on feature/focus-garden. A second search of fetched branches, tracked paths, commit messages and history containing the game title found only this lineage. The available baseline was built from main f1b7890f. No earlier Focus Garden engine, layouts, branch or PR were available in the fetched repository. These are new designs. Before replacing any external prototype, compare its rules, 20 layouts, level IDs and save format. Keep this build out of the public catalog during review.

## Playtest locally

From the branch root run `python3 -m http.server 4173 --bind 127.0.0.1` and open [the puzzle](http://127.0.0.1:4173/minigame/focus-garden/index.html). The game uses no ad slot, analytics, authentication, network services, multiplayer or reward writes. The back link leaves the game for the existing Hub.

1. In First light, tap the purple weed beside Pip. Reload before stepping onto the pot. Compost and position should return. Finish the bed and check the gold bloom. Guide → Try tutorial replays this bed.
2. Use arrows, Z, taps, swipes and mouse. In Daisy bend block a path, ask for a hint, undo, then dismiss and accept Restart. Only that bed's trail should clear. Turn sound on and check persistence. Sound starts off. Test portrait 320/390/430, short landscape, large fonts, reduced motion, TalkBack and VoiceOver on real devices.
3. Use Garden journal to sample 6 (multiple pots), 11 (roll an acorn), 18 (drain water), 25 (paired mushrooms) and 40 (combine all three). Check whether a new rule is understandable before consulting Guide. Log puzzle number, attempted path, hint use and time. Pay particular attention to transitions after beds 1, 10, 17, 24 and 30.
4. Match par after passing through mushrooms for the hidden Moonwalker entry. Complete all beds in one chapter for its stamp. Revisit a longer solution and improve it. Check best, total clears and stamps after a reload.
5. Play the daily garden. It uses one of beds 6–40 with a nonidentity rotation or reflection, cycling over 245 UTC dates. Reload after midnight UTC for the next board. Only the daily trail changes. No streak penalty or time limit.

## Gameplay and data

The first two moves teach pulling a weed and spending compost. Pip leaves a permanent trail on each departed square. Each first finish plants a flower in Pip’s glade. Matching par gives it a gold star. Local garden scenery appears at 1, 5, 10, 20 and 40 different gold beds. The player can switch between daylight and dusk and cycle three local shell palettes. Daily stars count distinct perfect days. There is no streak. Screenshots of the glade use 19 solver-completed beds and two sample daily stars.

A bud consumes exactly one compost. Stones stop movement. An acorn needs empty soil behind it. Dew opens every water square. Mushroom gates disappear together. Undo reverses the entire move. Every bed is open for practice so a hard puzzle cannot block later chapters.

The engine in `minigame/focus-garden/engine.mjs` is deterministic and independent of rendering. Every move consumes at least one tile, so a route is at most 24 moves. Breadth-first search finds a shortest route from the current state. Hints give a concept first and one move on a second request. If stuck, the search finds how far to rewind. Layout punctuation separates rows. Symbols are S start, W weed, B bud, # stone, A acorn, D dew, ~ water, M mushroom and . soil.

Device key `focus-garden:device:v1` stores per-bed input histories and shortest finishes, settings and local counts. Histories must replay legally to load. This is shared browser data, not a private account save. Use separate profiles for independent players. No cloud sync or competitive claims. Journal marks are local only. Legacy bed choices and glade settings persist under the same key. The staged discovery record is `minigame/focus-garden/catalog.json`. Public registration, shared navigation, presence, account-bound saves and Hub badges remain gated on integration review.

## Account proposals requiring owner approval

Give 2 XP once for each full campaign chapter (beds 1–10, 11–17, 18–24, 25–30, 31–40). Daily ceiling 10 XP, lifetime ceiling 10 XP. A perfect daily garden earns a star and zero XP. Hints and undo are allowed. Stars, skin choices and glade scenery on this branch are device-local, with no account or inventory calls.

| Proposal | Eligibility | XP |
| --- | --- | --- |
| Chapter progress | First verified completion of all distinct beds in a chapter | 2 per chapter, 10 lifetime maximum |
| Homecoming | Finish all 40 distinct campaign beds at any length | 0 |
| First roots | First verified finish | 0 |
| Golden hand | Five distinct verified par finishes | 0 |
| Full pockets (hidden) | Finish a verified run after holding two compost | 0 |
| Golden bloom milestones | 1, 5, 10, 20 and 40 distinct verified pars mirror the local fireflies, well, windmill, lantern arch and northern lights in synced gardens | 0 |
| Starlight shell (Pip skin) | Ten verified golden blooms | 0 |
| Marigold shell (Pip skin) | Twenty verified golden blooms | 0 |
| Moonwalker (hidden) | Finish at par using a mushroom passage | 0 |
| Dewdrop hood (avatar) | All 40 distinct campaign beds verified | 0 |
| Lantern border (garden) | Seven distinct verified UTC daily gardens | 0 |

Keys should be unique by account plus canonical bed for first finish and par, account plus UTC date for daily stars, and account plus chapter or unlock ID for each award. Use server-issued UTC dates. Treat alternate layout revisions as the same bed for rewards. Validate a compact surviving trail, recompute inventory and count milestones in the same locked transaction. Return the original receipt on retry and keep the best only if shorter. Test replay, simultaneous devices and account changes before activation.

No proposal is active in the Hub. No repeat, daily, move, hint, speed or cosmetic XP. For later approval, issue a versioned, account-bound challenge, replay legal inputs on the server against its pinned layout and compute par there. Reject mismatched, expired or redeemed attempts. Serialize chapter settlement by player and chapter with a unique lifetime ledger key and atomic badge/inventory updates. Use trusted UTC dates. Never accept device records as evidence or let guest saves grant account rewards. Static solutions can be shared, so do not claim proof of human play or publish competitive standings.

## Evidence

[320 px](first-320.png) · [390 px](first-390.png) · [430 px](first-430.png) · [Desktop](first-1200.png) · [Late game](lantern.png) · [Active trail](trail.png) · [Bloom](bloom.png)

Run `node --test tests/focus-garden.test.mjs` and `npm run test:browser -- focus-garden.spec.js catalog.spec.js` after installing the locked test dependencies and Chromium. Set GARDEN_SHOTS=1 for captures. The solver tests compare optimal length across every square symmetry and replay all 320 paths.

The raw low and mid JSON samples use the repository performance runners. Because the public catalog is unchanged, set RETRO_PERF_ROOT to a temporary local directory containing a link to this checkout's minigame/focus-garden at the same relative path and a retro-game-hub.html with this discovery fixture. Only route discovery is simulated.

```html
<main id="gallery"><a class="game-tile-link" aria-label="Play Focus Garden" href="/minigame/focus-garden/index.html">Focus Garden</a></main>
```

For each RETRO_PERF_PROFILE (low and mid), run `node tools/performance/arcade.cjs startup.json` and `node tools/performance/runtime.cjs gameplay.json`. Check each report with `node tools/performance/check-budgets.cjs`. These are Chromium samples with external services blocked, not physical phone results.

## Phase 4 review

[How to play and accessibility](guide.md) · [Winter](winter.png) · [Homecoming](homecoming.png) · [Launch kit and badge designs](launch/README.md)

Each chapter brings a visitor to the glade. The last missing bed triggers Homecoming in any order. Par remains optional. The audit table reproduced unchanged across 40 unique turn signatures, with shortest paths of 2–16 steps and a maximum increase of two. Keep the layouts stable pending human feedback on branching choices in 17, 31, 38 and 40. Solution length alone cannot measure enjoyment.

Revision 4 adds habitat, season and precipitation. Older trails retain their compatibility rules. Each successful primary write also attempts a same-origin recovery copy under the device key with suffix `:recovery`. An unreadable primary can load that copy. An absent primary starts fresh. Individual invalid trails are filtered during replay. Unrecoverable parse errors and recognized newer revisions leave storage alone. Clearing site data deletes both copies.

Phase 4 local verification covered 320 orientations, 245 daily puzzles and 34 passing browser cases including revision 3 migration, damaged JSON, future writes blocked, scenery after reload and an out-of-order finish. The two desktop skips in tests/browser/catalog.spec.js deliberately restrict the 320 and 390 enlarged-text Plinko navigation checks to mobile. Both ran successfully there. Physical Android and TalkBack remain required. Review listing URLs, badge eligibility and safe artwork crops before authorizing integration.
