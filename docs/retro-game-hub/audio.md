# Shared arcade audio

The shared header exposes Arcade audio in every catalog game and the Arcade Floor. The Hub and player profile mount the same control directly. The professional portfolio does not load the engine. Settings are silent by default and stored under `retro-arcade-audio-v1` on the device. They follow the player as they navigate across arcade pages. Each page waits for a trusted tap, click, or key press before playback.

Pixel Rodeo, Neon Overdrive, Heavy Pixel and Arcade Origins are original synthesized sketches. The engine fetches their score module when music is enabled and can play. Selecting a soundtrack turns shuffle off. Shuffle changes tracks at phrase boundaries and excludes the track that just ended. Switching or suspending disconnects the old music output before another starts.

Gameplay sounds use the shared effects output. Games can call `window.RetroArcadeAudio?.tone({ frequency, duration, level })` or `sample(path, { rate, level })`. Same-origin samples are decoded only when needed. Do not create separate background tracks or an additional Web Audio context for a game. Existing game effects controls update the shared preference. Music and effects have separate volume and enable controls.

The rewarded-ad adapter signals actual display and cleanup to the audio engine. Audio also yields when a page is hidden, leaves navigation, or shows a Google vignette hash. Inline display banners keep their normal placements and behavior.

Run `npm run test:browser` for desktop and mobile Chromium coverage. The test routes block external advertisements and use an inert fixture for rewarded-ad lifecycle. Before publishing, verify on a physical iOS and Android device that a first tap enables playback, the controls remain reachable, backgrounding pauses sound, and returning resumes according to settings.
