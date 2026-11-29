# Shared arcade audio

The shared header exposes Arcade audio in every catalog game and the Arcade Floor. The Hub and player profile mount the same control directly. The professional portfolio does not load the engine. Settings are silent by default and stored under `retro-arcade-audio-v1` on the device. They follow the player as they navigate across arcade pages. Each page waits for a trusted tap, click, or key press before playback.

Pixel Rodeo, Neon Overdrive, Heavy Pixel and Arcade Origins use the original recordings in Audio v1. Selecting a soundtrack turns shuffle off. Switching or suspending disconnects the old music output before another starts.

Gameplay sounds use the shared effects output. Games can call `window.RetroArcadeAudio?.tone({ frequency, duration, level })` or `sample(path, { rate, level })`. Same-origin samples are decoded only when needed. Do not create separate background tracks or an additional Web Audio context for a game. Existing game effects controls update the shared preference. Music and effects have separate volume and enable controls.

The rewarded-ad adapter signals actual display and cleanup to the audio engine. Audio also yields when a page is hidden, leaves navigation, or shows a Google vignette hash. Inline display banners keep their normal placements and behavior.

Run `npm run test:browser` for desktop and mobile Chromium coverage. The test routes block external advertisements and use an inert fixture for rewarded-ad lifecycle. Before publishing, verify on a physical iOS and Android device that a first tap enables playback, the controls remain reachable, backgrounding pauses sound, and returning resumes according to settings.

## Original Audio v1 preview

The four approved recordings are the primary soundtrack choices. The engine decodes one track at a time with Ogg first, MP3 second, and the original synthesized score as an internal fallback. Fixed-track loops use the manifest's decoded buffer boundaries. Shuffle chooses a different recording at each normal track end. Preferences include a persistent quick mute that leaves the separate music and effects settings intact.

The feature flag defaults to off. For an unpublished preview, run `python3 tests/preview/serve.py --port 4189` from this worktree and open `http://127.0.0.1:4189/?audio-preview=1`. The opt-in follows navigation within the same local tab. The preview blocks hosted authentication and live ad requests. Open **Arcade audio** to select a soundtrack, change the volumes and audition any of the twelve WAV effects. Test mute and resume, ad interruptions with the fake ad flow, navigation, and loop boundaries on real iOS and Android devices before approving release.

Live cue hooks use the confirmed level award event, a same-account XP ledger level increase after a reward refresh, Simon’s confirmed daily record and XP response, and Cornhole’s confirmed XP and wearable response. Ordinary interaction cues cover shared button clicks, Brick Blitz start, clear and failure, the last five seconds of Cut the Cheese, and Simon's failed result confirmation. The achievement cue uses newly inserted badge flags from the Acorn Ascent and Cut the Cheese reward adapter. Restored claims, existing badges and zero-insert responses do not trigger it. First-place stays in the audition menu because rankings reads are snapshots and provide no newly-earned first-place event.

For an owner-only Codex HTTP preview, bind the test server to its configured portal with `python3 tests/preview/serve.py --port 3000 --bind 0.0.0.0 --audio-preview`. Use only the authenticated portal. The preview flag is injected by this server and is absent from the deployed files.
