# UI, accessibility, performance, and monetization

## Implemented in source

- [Hub](../../retro-game-hub.html) includes search, genre and device filters, responsive styles, reduced-motion styles, a live results count, and account controls. Game tiles open a new tab with an accessible “Play” label. The shared [player header](../../retro-arcade-header.js) connects player navigation, account state and activity on game pages.
- Hockey Gear Rush has a named, replayable dialog with focus handling. Backyard Cornhole, Claws vs. Paws and Revive Nature have their own onboarding. The [game matrix](game-matrix.md) records where these patterns have been located.
- The hub and standalone games include existing AdSense placements. The hub's labeled, reserved-space placement follows the main content. Actual fill, viewability, consent behavior, and revenue were not measured.
- [Rewarded inventory configuration](../../retro-monetization-config.js) contains a Google Ad Manager path for Acorn Ascent and empty entries for Claws vs. Paws and Cut the Cheese. [The GPT adapter](../../retro-rewarded-ads.js) resolves a grant only after the matching slot emits `rewardedSlotGranted`. The checked-in inventory path establishes configuration. Publisher approval, delivery and consent remain unverified. See [Rewarded Hints Setup](../REWARDED_HINTS_SETUP.md) for the original handoff.

## Acceptance standards

- Keep text legible and the next action obvious. At 320, 390 and 768 CSS px and at 200% zoom, check the hub, shared header, modals, results and controls for horizontal overflow, overlap, and clipped text. Also check desktop keyboard play and narrow landscape.
- Use labeled controls and visible focus. Provide equivalent keyboard and touch controls where the game declares both devices. Aim for 44 CSS px touch controls where practical. Avoid conveying state only with color, icons or sound. Respect reduced motion and use text status for significant events rather than announcing every animation frame.
- Dialogs need a programmatic name, keyboard dismissal where appropriate, focus containment and focus restoration. Tutorials should explain one useful action at a time, allow skipping and replay, and stay outside active gameplay timers.
- Reserve space for imagery and ads. Keep game controls stable when ad scripts load, fail or return no fill. For canvas games test resize, touch input, device pixel ratio, page visibility, and time or pause behavior.
- Baseline the hub and representative lightweight, canvas and asset-heavy games with ad requests intercepted. Track transferred bytes, long tasks, LCP, CLS, INP and time to playable on a throttled mobile profile. Compare before and after on the same profile. Production performance remains unmeasured in this audit.
- Profile assets before changing them. `minigame/` occupies about 99 MiB in this checkout, including 33 MiB for Coastline Cruiser and 15 MiB for Hockey Gear Rush. Large tracked examples include `minigame/images/scribe-golem.png` (3.3 MiB), Coastline Cruiser's `speaker.png` (3.1 MiB), and Cut the Cheese's `parm-wheel.png` (2.9 MiB). Confirm references and visual quality before any resizing or alternate format rollout. Keep source artwork and leave unrelated portfolios out of scope.

## Monetization strategy

1. Preserve existing AdSense integration and instrument page performance before changing placements. Keep ads labeled, outside game controls and close actions, with clear space against accidental taps.
2. Keep rewarded actions opt-in. Offer a meaningful optional convenience, such as a hint after the free hint. Base gameplay, completion XP and competitive standing should remain available without watching. Use separate approved GAM rewarded inventory per game.
3. In automated tests intercept publisher and analytics requests and use fake GPT events. Exercise grant, early close, duplicate events, no fill, unsupported devices, blocked scripts and timeout. Check that the matching grant delivers one in-game reward and the controls recover after all terminal states.
4. Measure real aggregate retention, opt-in rate, fill, viewability and revenue per session only through approved publisher and analytics setup. Establish a baseline before changing display density or opening new inventory. Keep monetization experiments off production pending operational approval.


## Gameplay boundaries and AdSense Auto ads

Owner Android screenshots of v1.0.2 showed Auto ads inside the 2048 directional-control grid. Mock-ad CI did not reproduce actual publisher placements. The Classics template now has a stable `#arcade-gameplay` region (score, board, controls, save/resume and XP) and a separate `#arcade-display-ad` section. Its existing manual ad unit, client, slot and size are unchanged. The region is an exclusion-preview anchor, **not** a Google-recognized opt-out attribute.

Use [Google's Excluded areas instructions](https://support.google.com/adsense/answer/12626543): Ads > edit michellew.io > Excluded areas > navigate to the game in the preview > select the proposed in-page ad locations within the gameplay area > Apply to site. Keep permitted noninteractive placements and existing manual units. Verify selectors in the actual preview; do not assume selecting one region protects every layout or descendant. AdSense controls the effective exclusion; allow up to one hour after application. Do not hide, move, crop or remove a served ad with CSS or JavaScript. Overlay ads (anchor, vignette and side rail) are separate settings and not covered by excluded areas.

### Source audit and exclusion-preview map

All 34 catalog games share 21 HTML routes. The following selectors are existing source anchors (not confirmed AdSense rules). One manual display unit per template except Lemon Pound Cake (two). No ad inventory or account settings were changed by this audit.

| Game/template | Gameplay/control anchors to review in preview | Existing manual ad area |
| --- | --- | --- |
| Retro Classics (14 games) | `#arcade-gameplay`, `#arena`, `#tile-save-panel` (2048) | `#arcade-display-ad` |
| Brick Blitz | `#game-stage`, `.steering`, `.actions`, `.cloud-progress` | `.ad` |
| Neon Pong | `#field`, `.actions`, `.scoreboard` | `.adarea` |
| Grass Snake | `#play-field`, `.controls` | `.ad-area` |
| Claws vs. Paws | `.arena`, `.claws-save`, `#drawerBackdrop`, `#overlay` | `.game-ad-footer` |
| Cut the Cheese | `main.game-shell`, `.board-wrap`, `.tool-tray` | `.ad-section` outside main |
| Fallen Grid | `main.game-shell`, `.game-stage`, `.touch-controls` | `.below-game .ad-banner` |
| Revive Nature | `#game-shell`, `#modal-backdrop` | Separate body-level ad section |
| Rink Putt | `.wrap`, `.toolbar`, `#game`; staged redesign uses `#rink-stage` | Separate body-level ad section |
| Hockey Gear Rush | `.game-grid`, `.scoreboard`, `#tutorial` | `.ad-slot` |
| Survive 2026 | `#gameWrap` | Separate body-level ad section |
| Acorn Ascent | `.game-stage`, `#game-wrapper`, `#final-screen` | `.ad-section` |
| Bugged Out | `#ui`, `#gameCanvas` | `.ad-section` |
| Coastline Cruiser | `.scoreboard`, `#gameCanvas`, `.controls` | `.ad-section` |
| Lemon Pound Cake | `.scene-panel`, `.build-card`, `.upgrade-panel`, `.win-actions`, `#startModal` | `.ad-container`, `.win-ad`; review win modal separation before any monetization change |
| Wizard's Mana Forge | `#game-container`, `#stats`, `#golem-container` | Separate body-level ad section |
| Whack-a-Bug | `#game`, `.controls`, `#whack-result` | Separate body-level ad section |
| Choose Your Adventure | `#game-grid` | `.ad-section` |
| Ferret Life | `#upgradeTopBar`, `#gameWrapper`, `.ferret-touch-controls` | `.ad-section` |
| Inbox Hero | `#game-container` | Separate body-level ad section |
| Community Garden | `#garden-container`, `#kpi-container` | Separate body-level ad section |

The Classics route covers Simon Says, 2048, Minesweeper, Word Scramble, Hangman, Reaction Time, Five Dice Challenge, Memory Match, Four in a Row, Heads or Tails, Higher or Lower, Rock Paper Scissors, Tic-Tac-Toe and Backyard Cornhole. Check preview with the actual dynamic game controls visible; URL query variations may change the layout.

### Release gate

- Browser automation must verify manual ad units are outside gameplay boundaries and test control geometry without contacting live ads. Test load/no-fill with inert fixtures; a mock pass is not live ad acceptance.
- Owner must apply and verify the supported publisher exclusions. If the preview cannot select the problematic dynamic control region, use [page exclusions](https://support.google.com/adsense/answer/9262311) narrowly for the affected template as the reliable fallback, preserving manual units. No whole-site change without approval.
- Physically retest Android Chrome and installed PWA with normal real ad delivery: 2048 board and direction buttons, save/resume, and other representative games. Do not click ads for testing. Review anchor/overlay settings separately if they obstruct controls.
- Maintain aggregate revenue and retention baselines through the publisher dashboard; there is no guaranteed revenue outcome. Recheck exclusions after DOM changes, particularly the pending Rink Putt redesign. Keep unrelated portfolio routes and rewarded inventory unchanged.

### Consistent source markers

Every one of the 21 HTML templates now identifies existing interactive regions with `data-arcade-gameplay` and the existing manual display-ad containers with `data-arcade-display-ad`. These are internal source/test and inspection markers only, not recognized AdSense directives. The standalone pages already position their manual ads outside the marked gameplay areas; their layout, existing slot markup, scripts, and inventory remain unchanged. Classics retains its new separated region. Lemon Pound Cake retains both manual slots. In the pending Rink Putt redesign, preserve the markers on the new play-stage/control regions and the dedicated ad section during integration.

The browser suite now covers every catalog route for the presence of these markers, preserved slot counts, and separation of manual ads from marked gameplay. Live publisher exclusions remain necessary; these tests intentionally do not request live ads, prove Auto ads placements, or establish native acceptance.

### Effects-only shared controls (v1.0.6 candidate)

Source audit of all 34 catalog routes and their directly loaded game scripts identifies seven with existing audio: Simon Says, Brick Blitz, Neon Pong, Grass Snake, Cut the Cheese, Rink Putt and Claws vs. Paws. The other 27 do not receive inert sound controls. Shared device-local mute/effects/volume settings use the existing preference key. Claws retains its original procedural soundtrack, battle audio graph, local music switch and game volume; shared mute and effects are synchronized without a second Web Audio context. No new background music is enabled. Rink retains its existing synthesized hit and on-demand horn sample. No paid ad slots or reward rules changed. Browser and physical listening acceptance remain required. Full soundtrack PR #39 is separate.
