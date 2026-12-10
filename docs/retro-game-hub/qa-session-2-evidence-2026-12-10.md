# Retro Game Hub gameplay QA — December 10, 2026

QA started from main `fcb3cdde6785182481947c51b3705126d4b5dd26`. The December 10 morning audit, handoff, previous master tracker and historical game matrix were reviewed on the handoff branch. Current per-title coverage is in the [33-game tracker](./master-game-tracker-2026-12-10.md). The startup sweep includes 14 Retro Classics modes and 19 standalone games.

## Verified checks

| Scope | Result | Evidence |
| --- | --- | --- |
| All 33 routes | 99 successful route loads in Chromium 156 at 1280×800 desktop and 320×640 / 390×844 touch emulation. Zero recorded uncaught JavaScript errors or first-party HTTP errors during startup. Desktop Coastline overflow was 247 px on the main-based QA candidate. | `tests/browser/catalog-qa.spec.js` attaches per-route measurements and image metadata to each Playwright result. |
| Survive 2026 | At 320×600 and 390×600, the start control is visible without scrolling, help accepts touch scroll, dismissal works and the run time advances. | `tests/browser/survive-2026.spec.js`, two passes. |
| Revive Nature | Starter purchase, initial tour, forward/back, skip, watering, manual save, reload and help reopen. | `tests/browser/revive-nature.spec.js`, desktop and 320×720 touch passes. |
| Coastline Cruiser | Full canvas and steering at 1280, 320 and 390 px. A seeded collision triggers the real score prompt, replay works with Enter or touch, and the local score survives reload. | `tests/browser/coastline-{canvas,score}.spec.js`, five passes on [draft #151](https://github.com/pharmermichelle/Personal-Portfolio/pull/151). |
| Lemon Pound Cake | Deterministic timed scoring, all nine upgrades, checkpoint restore, earned victory, victory reload and scoring after replay. | `tests/browser/pound-cake-gameplay.spec.js`, two passes. |
| Inbox Hero | Correct and wrong decisions, guest save/reload, terminal loss, reload at game over and fresh replay. | `tests/browser/inbox-hero-gameplay.spec.js`, two passes. |
| Simon guest and account progression | Earlier full run exposed a transient-cue assertion. Retesting the test-only correction passed four desktop and emulated mobile cases. Account receipts were mocked. | `tests/browser/simon-progression.spec.js`. |
| Wider regression | The local full run before the Simon assertion correction returned 238 passes, 7 skips, and the one Simon timing failure. Save-auth unit checks (8) and Inbox checkpoint checks (5) passed. The artwork validator verified 68 WebPs and standalone originals plus 14 loader files. | `npm run test:browser -- --workers=4`, `tests/retro-save-auth.test.cjs`, `tests/inbox-hero-checkpoint.test.cjs`, `tests/release/verify-arcade-artwork.cjs`. |
| Sound controls | Shared effects settings, persistence, mute and effects-only behavior passed the existing mocked-audio regression on desktop and emulated mobile. Playback quality, individual cue coverage and physical-device autoplay/audio behavior still need listening checks. | `tests/browser/shared-game-effects.spec.js`. |

Tests used blocked live ads and a local Supabase fixture. Physical-device, production XP and live cloud restore remain unverified. Existing catalog support and local-viewport tests are tracked separately for Bugged Out and Ferret Life.

## Mobile gameplay probes

Both profiles completed the scripted first action for Revive Nature, Survive 2026 and Community Garden. The final Survive sample started in 2.72 s on low and 1.85 s on mid. Its p95 frame interval still exceeded the configured thresholds at 116.7 ms on low and 66.6 ms on mid. The budget checker reported those two warnings. These are throttled Chromium measurements. See the [raw profiler results](./qa-session-2-runtime-2026-12-10.json).

## Fixes and issue evidence

| Finding | Reproduction / root cause | Verified change |
| --- | --- | --- |
| Survive help could not scroll at narrow sizes | At 320×600 and 390×600, open help and swipe up. The viewport-sized card was taller than the game wrapper and body-level gesture suppression blocked the swipe. | Scope gesture suppression to the canvas and constrain the card to its wrapper in `783496ce`. Both widths scroll and dismiss. [GH-102](https://michellew-team.atlassian.net/browse/GH-102) |
| Survive start buried below introductory copy | At 390×844 the start button began at y=801 while the card clipped at y=661. The initial mid-profile gameplay probe timed out on the start action. | Move start/help actions directly below the title and check that Start is fully visible without scrolling in `bafce2c8`. [GH-102](https://michellew-team.atlassian.net/browse/GH-102) |
| Coastline canvas was transformed twice | At 1280 px the canvas right edge reached x=1526.6. At 320 px the transform shrank an already responsive canvas. | Use responsive CSS and map replay to the content rectangle in `0829e182`. [GH-105](https://michellew-team.atlassian.net/browse/GH-105) |
| Coastline score submission threw after saving | Complete a qualifying run, submit initials and observe `initialsInput is not defined`. The old form input no longer exists. | Remove the stale reference in `1b190878`. The regression tests the real prompt, replay and local reload with fixture state. [GH-105](https://michellew-team.atlassian.net/browse/GH-105) |
| Cake welcome overlay blocked restored victory | Reload after earning 100% display chance at 390×844. The welcome backdrop intercepted taps on “Beat Your Score,” even though keyboard activation could reach it. | Hide the welcome overlay when the victory modal is visible in `1463451e`. Desktop and touch both restore the victory and replay. [GH-106](https://michellew-team.atlassian.net/browse/GH-106) |
| Simon CI asserted transient text | A busy browser advanced directly to the next cue or input before the assertion observed “Watch carefully.” | Keep the playback, enabled input, score and reload checks in `d4f0459f`. [GH-75](https://michellew-team.atlassian.net/browse/GH-75) |

## Follow-up by severity

- **High for release:** authenticated XP receipts, cross-device cloud restore and account/device score provenance still need verification on the relevant integration candidates. [GH-154](https://michellew-team.atlassian.net/browse/GH-154) · [GH-155](https://michellew-team.atlassian.net/browse/GH-155)
- **Medium:** check Survive 2026 frame pacing, input latency, game-over/replay, keyboard movement and focus. Finish goal loops for Community Garden and Revive Nature, full matches for Neon Pong and Grass Snake, and physical-device steering/replay for Coastline Cruiser. The tracker lists each game's open scenarios. [GH-156](https://michellew-team.atlassian.net/browse/GH-156)
- **Low:** confirm OpenArt provenance, assess gameplay artwork and sound cues title by title, and confirm the disposition of the unused Survive thumbnail path. [GH-156](https://michellew-team.atlassian.net/browse/GH-156)

[Draft #150](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) contains the Survive and Cake fixes, plus catalog and game-specific QA. [Draft #151](https://github.com/pharmermichelle/Personal-Portfolio/pull/151) isolates Coastline so its game-script overlap with #146 can be reviewed independently.
