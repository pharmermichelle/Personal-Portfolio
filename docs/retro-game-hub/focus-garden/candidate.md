# Phase 5 · Owner decision sheet

**Hold publication.** The standalone game is playable locally. Registration, shared rewards and deployment are separate decisions. [Android card](phone.md#windows-quick-acceptance-card) · [Seven paired posts](launch/week.md) · [40-bed audit](puzzles.md) · [Player guide](guide.md)

## Approved reward definitions · isolated only

The owner approved the five achievements and the chapter schedule. Live rewards remain disabled. Existing local garden progress remains independent.

| Distinct campaign beds completed in any order | XP once | Stamp and visitor |
|---|---:|---|
| 1–10 | 2 | 1 · bees |
| 11–17 | 2 | 2 · wren |
| 18–24 | 2 | 3 · frog |
| 25–30 | 2 | 4 · moth |
| 31–40 | 2 | 5 · owl |

Award only on the first verified completion of the entire range. Cap at 10 XP per account per UTC day and 10 lifetime across all seasons and releases. Moves, hints, undo, time, daily play, replays, achievements, cosmetics and finale give 0 XP. Hints and undo allowed. Count the final legal path. No streaks or paid boosts.

| One-time badge | Exact trigger |
|---|---|
| First Roots | First distinct campaign bed finished at any length |
| Golden Hand | Five distinct campaign beds finished at par |
| Full Pockets (hidden) | Finish a run that held at least two compost simultaneously |
| Moonwalker (hidden) | Finish at par having used paired mushrooms |
| Homecoming | Finish all 40 distinct campaign beds, any order or length |

Hidden badges accept verified campaign or daily runs. A daily par earns one star per UTC date, never a campaign flower. For campaign par counts 1 / 5 / 10 / 20 / 40 grant Fireflies / Wishing well / Windmill / Lantern arch / Northern lights respectively. Improve a regular flower to gold in place. Tangerine, Bluebell, Berry, Pond, Orchard, all four seasons, both lighting choices and weather are free from the start. The approved crown remains isolated.

### Before any future account enablement

- Issue a short-lived signed challenge bound to authenticated player, game, bed or server UTC date, layout version and attempt ID. Use server replay to derive legal moves, par, holdings, passage use and completion. Reject mismatches, extra moves, expiry and stale sessions. Never import device flags, histories or offline claims.
- Lock the player's game progress in one transaction. Persist unique attempt receipts, best per stable bed, unique daily date, unique chapter ledger entries and unique badge/cosmetic IDs scoped by account and game. Keep layout version out of lifetime keys. Enforce both caps in the transaction and return the same receipt on identical retry. Roll back all writes on failure. Refresh Hub totals from the receipt only for the same signed-in player.
- In isolation test simultaneous last beds, two devices, replay after timeout, reordered responses, duplicate challenges, sign-out/account switch, UTC rollover, old layouts, invalid input, partial failure and restart. Require one grant, matching ledger/Header/HQ totals, zero cross-account effects and unchanged payouts for all 38 games. Keep the feature off until separately approved.

## Publication order and stop conditions

1. **#220 first.** Leave its branch untouched. Owner completes Android and isolated staging acceptance, reviews reward evidence and approves the exact v1.11.0 head. After authorized merge verify the Pages run, visible and accessible version, existing 38 titles, account switching and XP receipts. Record the good deployed SHA. Stop if a check fails.
2. **Reconcile #223 only after that release.** Bring current main into feature/focus-garden, retaining #220's reward guards, migrations, tests, cache versions and portfolio metadata. Review the complete diff against that main. No separate #221 merge. Repeat CI and device acceptance on any changed head. Do not merge the isolated draft merely to stage it because Pages can serve a directly accessible URL.
3. **Owner-approved discovery change.** Use catalog.json as the single proposed listing in retro-game-catalog.js. Verify the unique ID, title, puzzle genre, both platforms, thumbnail, canonical route, OG/X preview and Hub return. Audit retro-game-hub.html, arcade-directory.js, library/favorites, search, device filters, route metadata, cache invalidation in arcade-sw.js and installable shell behavior. Exclude unsupported account saves, XP, ads, leaderboards, daily spotlight and presence. Do not overwrite the shared save namespace. Retain the per-route performance budget. Reconcile counts and batching to 39 only after registration, checking all 38 previous IDs and links. Set #arcade-release-version and its accessible label together to v1.12.0 if still next unused minor.
4. **Release gate.** Require solver, catalog, isolated legacy reward regression, accessibility, artwork, startup and runtime budgets, all applicable hosted checks, Windows USB Android and TalkBack sign-off on the final integrated SHA. Validate fresh and returning browsers, interruption, service worker upgrade and cached navigation. Recheck pricing and approvals before any external work. Obtain exact-head owner approval for publication with account grants off.
5. **After authorized publication.** Record Pages run and SHA. Smoke-test Hub, direct route, return, device save, first move and silent account ledger. Only then review the social previews and authorize posts separately. Stop promotion on regression. Revert only the Focus Garden integration through a reviewed revert PR against current main, refresh affected caches, verify the prior 38 routes and #220 behavior. Preserve local progress, database history and ledger. Never bulk-reset rewards.

## Acceptance boundary

Loaded play works without a network. A first load or reload with no server is not guaranteed. Reconnect before refreshing. A stale tab switches to Session only if it detects another save. Reload the most recent garden before continuing. Browser storage has no atomic multi-tab lock. Use one active tab. Physical screen-reader speech, Android navigation gestures, heat, real device latency and final hosted integration remain owner gates.

## Golden Sunflower Crown · approved for isolated testing

[Avatar proof sheet](launch/crown-fit.png) · A honey-gold band, green leaves and a dark sunflower seed center sit above the eyes. Complete all 40 distinct campaign beds to earn Homecoming and this hat together. Hints and Undo are allowed. Any season and any legal move count qualify. No additional XP. Ownership is permanent in the fixture and equipping is optional. There is no active Hub catalog entry. Run `node tools/focus-garden/check-crown.mjs crown-check.png` with Playwright installed to check 13 viewport sizes for nine avatars.

## Reproduce isolated settlement

Run Node 24 from the repository root with `node --test --test-isolation=none tests/garden-settlement.test.mjs tests/focus-garden.test.mjs`. The fixture imports the same campaign ranges and puzzle engine as the browser. Bed numbers in the API start at zero and −1 selects the UTC daily. A synthetic identity stands in for a verified session. The receipt ID identifies an immutable result, so a replayed receipt must never be added to totals twice. The SQLite fixture has no service route, real user identity, browser save import or Hub writes. Before any account integration, apply the separate service checks above.

## Difficulty review

The first three pars rise from two to four to six. The first level offers seven solutions, so keep its detour coaching. Nutcracker (17) has nine losing choices along the example path. Mist garden (31), Fern maze (38) and The last lantern (40) have eight each. Ask a phone tester to report the first unclear decision and whether the first clue helps before using the second hint. Retain the verified layouts until playtesting identifies a specific obstruction.
