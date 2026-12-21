# Lemon Pound Cake Double Take v1.1

The bakery starts at 20%. A normal double take earns one point. A sheriff double take earns two, guaranteed by tapping before the reaction. Each category contributes only its highest purchased bonus. Buying all nine tiers reaches 100%. Fewer uninterested passers wins the tie.

## Review images

Local Chromium with deterministic sheriff spawns and external requests blocked. Empty banner space represents the reserved ad slot. The baseline is main at `ffc9dad`.

| View | Before | After | Welcome | First upgrade |
| --- | --- | --- | --- | --- |
| 390 × 844 | [Before](before390.webp) | [After](after390.webp) | [Welcome](tutorial390.webp) | [Upgrade](upgrade390.webp) |
| 1366 × 900 | [Before](before1366.webp) | [After](after1366.webp) | [Welcome](tutorial1366.webp) | [Upgrade](upgrade1366.webp) |

## State and tests

The v1 checkpoint at `retro-pound-cake-checkpoint-v1` stores scores, tiers, purchases and completion. Like the original, reloading starts a fresh lane. Within a session, Help and the upgrade dialog preserve walkers, unfinished reactions and the spawn countdown. The separate `retro-pound-cake-guide-v1` array tracks Skip or Finish, the offer, the first purchase and crossing 50%. Storage failures limit persistence to the current page.

Run `npx playwright test pound-cake.spec.js` with the repository fixtures. Run the [mobile checks](../mobile-performance.md) with `RETRO_PERF_FILTER=pound` on both profiles. Use a local test origin with external services blocked.

## Android owner check

- In a fresh Chrome profile, check portrait and landscape with TalkBack and reduced motion. Read each tutorial step, go Back, then Skip. Reopen Help and Finish.
- Confirm the cake, counters and tier costs fit without sideways scrolling. Tap the sheriff before he reacts for exactly two points.
- Leave Help and the first offer open for ten seconds each. Verify the lane and scores freeze, taps behind the dialog do nothing and play resumes without a burst.
- Follow the highlighted tier, buy it and reload. Check the balance, tier and one-time guidance. Reach 100%, reload the result and restart. Confirm zero scores and 20% chance.
- Follow Arcade Hub and verify the return destination.

## Local results

All 12 targeted Chromium checks passed on desktop and emulated Pixel 7, including the existing ad-boundary checks. The [mid profile](runtime-mid.json) completed its first action in 3.59 s. The [low profile](runtime-low.json) took 4.85 s against a 4.50 s budget. Layout shift stayed below 0.01 on both. These are individual synthetic samples. Check startup and walking smoothness on a physical Android phone before approval.
