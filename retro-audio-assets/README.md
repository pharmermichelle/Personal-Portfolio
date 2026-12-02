# Retro Game Hub — Original Audio Pack v1.0

Four original procedural instrumental soundtrack prototypes and twelve arcade effects, generated from scratch with deterministic synthesized instruments. No third-party samples, downloaded songs, or borrowed melodies were used. The music is meant as a first-pass listening/QA candidate, not a professionally mastered soundtrack. No changes to the repository, deployed site, menu, databases, or account settings are included.

## Tracks

| ID | Display name | Style | BPM | Loop length |
|---|---|---|---:|---:|
| `pixel-rodeo` | Pixel Rodeo | Swinging country chiptune, plucked banjo-like lead | 128 | 60 s |
| `neon-overdrive` | Neon Overdrive | Retro techno, pulsing bass and arpeggios | 150 | 64 s |
| `heavy-pixel` | Heavy Pixel | 8-bit metal, power-chord riffs and drums | 160 | 60 s |
| `arcade-origins` | Arcade Origins | Classic console-style chiptune | 132 | 65.45 s |

Each track has an Ogg Vorbis version and MP3 fallback. The compositions have no intentional intro/outro silence and note/echo events wrap at the PCM loop boundary. Encoders and browser playback may still introduce audible gaps. Use decoded buffer looping (Web Audio API) where feasible; test actual boundaries on supported phones and browsers. HTMLAudioElement looping is a simpler fallback but may not be gapless. Load only the selected track and avoid eagerly decoding all four (decoded audio uses considerably more memory than the compressed files).

## Effects

All WAV files are 16-bit PCM, stereo, 44.1 kHz. UI click, XP earned, level up, daily record, wearable unlocked, game over, achievement unlocked, leaderboard first place, game start, success, error and countdown tick. Identifiers and exact asset paths are in `audio-manifest.json`.

## Suggested integration (Codex)

1. Coordinate with the separate global audio engine PR; do not implement a duplicate engine. Inspect its asset layout and API before integrating. Copy music, sfx, and manifest into its agreed arcade-only asset directory. Keep this generator as optional development source, never ship it as a runtime dependency.
2. Register four track IDs exactly as listed; choose supported audio format (OGG preferred where supported, MP3 fallback), handle network/decoder failure silently, and use base-path-safe URLs for nested game routes. Prefer relative paths resolved against the manifest location or the shared asset base, not the current game URL.
3. Keep the settings feature hidden behind the existing feature flag or introduce a reversible arcade-scoped flag defaulting off until user approval. Do not change the professional portfolio, XP rules, authentication, ad markup, or database schema. Guests and signed-in users should both retain device-level preferences. Account sync is optional later; no backend changes required for this pack.
4. Require an explicit user interaction to start music. Default to quiet/opt-in music (proposed 30% volume), and separate effects (proposed 65% volume). Do not autoplay during page load, ad breaks, or while backgrounded. Respect mute/volume changes, cross-tab behavior where appropriate, and prevent double playback when routes change or ad callbacks repeat. Preserve playback position across routes where feasible; full document navigations may need a resume offset and fresh activation, not a guarantee of uninterrupted playback.
5. Trigger reward effects only on confirmed reward events, deduplicate by event ID, and prioritize level-up/record sounds over simultaneous ordinary XP sounds. Rate-limit frequent clicks/ticks. No sounds should be required to understand gameplay. Apply ad and background lifecycle rules; if ad end callbacks fail, remain silent rather than competing with ads. No new ads are part of this work.
6. Test the four tracks and all effects on desktop, Android and iOS (or report unavailable devices). Check loop transitions, volume persistence, autoplay restrictions, muted states, navigation, ad interruption/resumption, network failure and game performance. Confirm all assets resolve on nested game paths and no portfolio audio appears. Do not enable the feature, deploy, merge or execute hosted SQL until approved.

## Reproducibility and rights

`source/generate_audio.py` recreates the audio and manifest using Python, NumPy, SciPy and FFmpeg with libvorbis and libmp3lame. It is deterministic when run with the same software versions. The assets are supplied for the user's unrestricted use, modification and commercial use to the extent any rights exist; no exclusivity or guarantee against coincidental resemblance to existing music is made. No attribution is required by this pack. The user should retain the source and provenance note. Code is offered under MIT terms below. The source comment's CC0 reference means the supplied audio is intended for CC0-style unrestricted use, to the extent legally possible; see https://creativecommons.org/publicdomain/zero/1.0/.

## QA scope

Technical verification covers file presence, format, duration and successful decoding; subjective listening and device-level gapless playback have not been verified. Track names, tempos, exact compositions, sound effects and settings defaults are proposed creative choices and can be revised after listening. MP3/OGG files are compressed versions; keep the source generator if future lossless masters or edits are needed.
