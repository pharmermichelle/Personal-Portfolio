# New game template and acceptance checklist

Copy [the template](../../minigame/_template/index.html) to `minigame/<game-id>/`. Replace the practice state machine and the header's `data-game-id`. Keep one canonical ID across the catalog, header, saves, reward RPC and leaderboard filters. The template includes a playable round, shared account navigation, a replayable tutorial, accessible controls, profile and leaderboard links, and a hidden ad slot. Complete the applicable integrations below before registering the game.

## Integrations

| Surface | Implementation |
| --- | --- |
| Authentication and navigation | Use the shared header and its `retro-arcade-auth-ready` event. Play as a guest when services are unavailable. Reset active private state when the authenticated identity changes. |
| Time | Add the canonical ID to the shared header and the server presence allowlist. Preserve visible, focused time accounting and exclude background time. |
| Saves | Load [RetroSaveService](../../retro-save-service.js). Supply a validator, version, empty state, legacy device reader, meaningful-progress check, restore callback and confirmation summary. Save only durable game progress. Exercise failed reads and revision conflicts before release. |
| XP and completion | Select an appropriate existing reward contract or scope a server-validated rule. Call it only at the game’s legitimate completion or milestone. Keep XP writes in the backend, preserve retry keys, and use authoritative totals. |
| Daily bests | Keep the first completion award separate where the game supports it. Use UTC and reward only newly reached server-verified milestones. Test ties, worse scores, improved scores and concurrent requests. |
| Standings | Reuse the opt-in leaderboard. Document the verification tier, metric and game ID before enabling competitive display. |
| Wearables and badges | Add validated catalog entries and server-owned eligibility. Verify each unlock, duplicate claim, equipment slot and account switch. |
| Ads | Reserve space away from controls. Use approved inventory only after review, keep rewarded actions optional, and test with fixtures that block live ads and analytics. |

## Acceptance checklist

- [ ] Guest can learn the controls, start, finish and restart the game.
- [ ] Difficulty and progression match the game design. Tutorial can be skipped and replayed.
- [ ] Keyboard and touch support match the advertised devices. Focus is visible and restored. Narrow screens, landscape, zoom and reduced motion are checked.
- [ ] Login, logout and account switching preserve guest and account boundaries. Existing local data has an explicit migration path.
- [ ] Save reload, second-device restore, offline recovery, and conflict behavior pass where supported.
- [ ] Server reward, daily record, duplicate and concurrent claims pass where supported. Profile totals match committed awards.
- [ ] Standings opt-in, eligible wearables, achievements and badges pass where supported. Inapplicable features have an explicit matrix entry.
- [ ] Preview works with live ads and analytics blocked. Layout stays usable on failed or unavailable services.
- [ ] Catalog, game matrix, test fixtures and relevant Jira acceptance evidence are updated.

## Mobile performance

- [ ] Mark `retro-game-playable` after the first playable view is rendered, its critical assets are decoded, and input handlers are ready. An optional sign-in, ad, or progress request must never delay guest readiness.
- [ ] On the low-end profile, target at most 1 MB of first-party startup transfer, LCP within 2.5 s, and a playable state within 4 s. Fix regressions or document and review an exception with the affected route and measurements.
- [ ] Verify a responsive layout at 360 and 390 CSS pixels and both orientations. Check touch input during real play, including the first visible response.
- [ ] Register the new route in the performance budget file. Add `data-retro-perf-action` to its initial supported gameplay control so the catalog probe has a safe target.
- [ ] Record cold and warm transfer, image and audio bytes, script time, and JS heap in the same browser build. Use a representative active-play trace to check frame pacing. For animated games, aim for 60 FPS and avoid sustained periods below 30 FPS on the low-end profile.
- [ ] Size images to the maximum drawn area at the required pixel density. Preserve source artwork, alpha and animation. Optional art and audio can load after play becomes available. Keep a verified fallback before changing an existing asset URL.

See [mobile performance procedures](mobile-performance.md) for profiles and commands.

## Publishing a stable game address

Keep scripts and artwork with the original entry page. Use the same permanent lowercase hyphenated ID in the catalog and shared header. Set href to the original file, with its exact case. The catalog derives publicHref. Supply game-specific Open Graph and X artwork using absolute HTTPS URLs. Use https://michellew.io/gamehub/ followed by the ID and a trailing slash for canonical and share URLs.

Run `node tools/gamehub/build.cjs` and commit the generated entries and CSV after any entry HTML or catalog change. Run `node tools/gamehub/build.cjs --check` and the gamehub route tests. Check direct load, reload, duplicate query keys, SVG fragments and a saved session through both paths. Never rename a published slug or remove a legacy route. Keep unapproved game releases separate.
