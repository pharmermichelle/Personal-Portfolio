# Arcade audio compatibility gate — 2026-12-08

## Decision
Do **not** merge PR #39 directly. Its head is 182 commits behind current main and GitHub reports it non-mergeable. Preserve the current effects-only audio engine and its game-specific capability gating.

## Verified source comparison
- Current `retro-arcade-audio.js` exposes sound effects, effects volume, mute, tone, sample and an effects output bus; it intentionally does not enable background music or generic fanfares.
- PR #39 adds a full soundtrack engine, soundtrack catalog, licensed original audio assets, music settings, and browser tests. It also changes many game files and the shared header; copying these files wholesale would overwrite newer behavior.
- Current audio preferences already include dormant music keys; these must remain **off by default**, and no audio may autoplay before user gesture.

## Implementation slices (separate PRs)
1. **Soundtrack assets and manifest**: verify original asset provenance, asset sizes, relative URLs and MIME handling; stage assets without changing playback.
2. **Opt-in engine**: port soundtrack playback into current engine without removing `game-effects`, `external-effects`, or `simon-effects` gates. Enable only after explicit user gesture and maintain existing settings.
3. **Settings and regression**: show music controls only when music is supported; test mute, effects/music volume independently, persistence, reduced-motion, tab visibility, ad interruption, audio-context cleanup and mobile touch.
4. **Game cues**: migrate per-game hooks selectively after sound effects pass regression; never replace current Simon Says tones or Rink Putt behavior without comparison.

## Release gate
Require passing browser regression and arcade performance workflows, inspect changed files for unrelated game edits, verify production deployment and smoke-test Simon Says, Rink Putt and at least two other classics on mobile and desktop. No database migration required for audio. Original PR #39 stays open until replacement functionality is validated.
