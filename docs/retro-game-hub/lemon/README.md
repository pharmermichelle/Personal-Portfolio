# Hope & Hop Fixes · Featured game 01

## Lemon Pound Cake Double Take

**Can you turn a single slice into a showstopper?** Watch the crowd, catch the sheriff’s eye and upgrade the bakery. The score to beat is the number of people who walked on by. Lower is better.

[Desktop gameplay](desktop.png) · [Mobile gameplay](mobile.png) · [Guest finish](finish.png)

![Bakery at 82 percent with the three upgrade rows](desktop.png)

## Campaign facts

- **Format.** A browser-based arcade clicker for desktop and touch screens. Guest play works. The four-step tutorial can be skipped or replayed from Help. Use Pause and Resume to take a break in the same tab.
- **How it works.** Begin at 20% display chance. An ordinary double take earns one point. The sheriff is worth two. Tap the sheriff before the reaction to guarantee those two points. A missed look adds one uninterested passer.
- **Strategy.** Buy tiers left to right within each row. All rows cost 5, 15 and 30 points, for 150 points in total. At equal first-tier cost, Cake adds 10 percentage points, Display Case 7 and Table 5. Replacing a tier replaces its bonus. The finished rows contribute 36, 24 and 20 points of chance, bringing the display to 100%. Passer-specific variation still applies during play. Avoid promising that every passer always turns.
- **The Double Take.** Sign in before starting a fresh display. Complete all nine upgrades twice in separate verified runs. Use Beat Your Score after the first. Both can count on the same UTC date. The first eligible daily completion pays 12 XP. The second adds no extra XP that day. The achievement grants the exclusive Lemon Glaze Beret once, with no bonus XP. Look under Player HQ → Trophy Room and Gear → Game-Specific Rewards.
- **Progress.** The display meter shows current chance. The existing checkpoint retains points, reactions, misses and upgrades locally. Refreshing restores the display but cannot restore an in-flight verification proof. Guests see device totals. Account totals reflect verified finishes, fewest misses and active time across newly verified runs. Earlier redeemed replays count toward completion totals without inventing historical times or scores. Device records do not transfer into verified totals. A verification attempt must finish before expiry (30 minutes) and within the same UTC day.
- **Development.** The [browser game](../../../minigame/pound_cake/main.js) uses HTML, CSS and JavaScript. The client and [gateway](../../../supabase/functions/retro-rewards/replay.mjs) share seeded passer generation. The gateway replays taps and purchases in 16 ms steps. The [database](../../../supabase/migrations/20261229000000_lemon_double_take.sql) settles account records, the official badge and inventory in one transaction. The [beret](../../../retro-gear-wearables.js) is original SVG art. No paid analytics or new tracking service.
- **Inspiration.** Inspired by Afroman’s song *Lemon Pound Cake*. This is an independent game. No artist affiliation or endorsement. Use original gameplay imagery and silent clips. Exclude recordings, lyrics, cover art and artist likenesses.

## Short demonstrations to record

These are shot instructions. No video has been published. Use a synthetic account on an isolated candidate with ad requests blocked. Frame the game area only. Keep usernames, browser chrome, tokens and test addresses out of frame. Add plain captions and indicate time cuts.

| Clip | Timing | Capture | Caption |
|---|---|---|---|
| The sheriff | 0–3 s, 3–6 s, 6–9 s | Follow the hat and star into frame, tap before the reaction, hold on the +2 and score. | Can you spot the sheriff? |
| From slice to centerpiece | 0–3 s, 3–8 s, 8–12 s | Show the first slice. Cut between upgrades, then show the final purchase and 100% result. | Nine upgrades. How many walked past? |
| A second helping | 0–4 s, 4–9 s, 9–15 s | Show 1/2 verified. Cut to a separate second finish. Show the unlock notice, then wear the beret in Gear. | Two perfect displays. One Lemon Glaze Beret. |
| Beat my score | 0–5 s, 5–10 s | Hold on the uninterested count, then choose Beat Your Score. | Fewer misses wins. Can you beat mine? |

**Capture provenance.** Chromium with blocked external traffic, deterministic guest rolls and accelerated timing. Desktop and portrait game-area captures show the same 82% build. The finish crop shows a guest result, not a verified reward. Mobile is emulated. No filmed device footage or live player data.

## Review evidence

- 16 passing Chromium checks in the final targeted run (eight desktop, eight mobile). Two different server seeds, a rejected copied proof, one daily credit, notification, records after refresh and reauthentication, Trophy Room, beret ownership, keyboard, tutorial, pause, reduced motion, legacy checkpoint and unavailable storage. Ad boundaries, prior identity count assertions and HQ attribution also passed targeted runs.
- Three Node suites passed with isolated PGlite, including the complete migration chain, a populated upgrade, rollback, earlier redeemed display, duplicate requests, RLS, blocked client writes, inventory and equipment persistence after a database reopen. Concurrent promises on a single PGlite connection exercise serialized retries. Multi-connection contention on real PostgreSQL remains untested.
- Eight save/auth tests passed. Existing artwork verification passed. External services were mocked. Physical Android, live Edge routing and production are outside this evidence.

```sh
node --test --test-concurrency=1 tests/lemon-double-take.test.cjs tests/batch-one.test.cjs tests/xp-acceptance.test.cjs
node tests/retro-save-auth.test.cjs
node tests/release/verify-arcade-artwork.cjs
npm run test:browser -- --workers=2 pound-cake.spec player-identity.spec --grep 'official Double Take|pause, replay|two seeded|legacy checkpoint|help freezes|guide, keyboard|storage still'
```

**Before release.** This feature is stacked on the v1.11.0 candidate. The existing Windows handoff is pinned to the earlier candidate and cannot test this branch. Use a separate isolated checkout with the new migration before the matching gateway and frontend. Validate a real same-day second run and next-day payout, signed-in hat equip, refresh, sign-out and an unrelated account. Keep the feature off production until explicitly approved.
