# Hangman v1.1

Open `/minigame/retro-classics/index.html?game=hangman`. The Retro Classics menu expands to show the original game links. The keyboard accepts A–Z and marks hits with a check and misses with a cross. A guess reveals every matching tile. Each miss draws one of six SVG parts.

After a solve or six misses, the full answer remains visible until **Next word**. The shared scoring function records the result immediately. The fifth word completes the session and triggers the existing reward path. **New game** resets the session while retaining the device best.

The native Help dialog blocks gameplay. Play, Skip and Escape dismiss it. Only the string `seen` at `retro-hangman-guide-v1` suppresses automatic guidance on later visits. When storage is blocked, a page reload can show the guide again. Replaying in the same page does not reopen it.

## Visual comparison

Local Chromium, fixed word PLANET, guesses P, A, J, Q and V. The baseline is main at `9d0e123`. External requests were blocked, so reserved advertising space is empty.

| Viewport | Original | Refreshed | Tutorial |
| --- | --- | --- | --- |
| 390 × 844 | [Before](before390.webp) | [After](after390.webp) | [Guide](guide390.webp) |
| 1366 × 900 | [Before](before1366.webp) | [After](after1366.webp) | [Guide](guide1366.webp) |

## Verification

Run `npx playwright test hangman.spec additional-gameplay -g Hangman` for the focused desktop and mobile cases. The shared template checks are in `classics-ad-boundaries`, `classics-functional`, `classics-header-layout` and `classics-share`. The Hangman performance scenario dismisses the guide and taps a letter. Use `RETRO_PERF_FILTER=hangman` with the [mobile performance procedure](../mobile-performance.md).

Check real-device text scaling, TalkBack announcements and focus after Next word before release. The refresh uses no motion effects. Automated coverage uses Chromium with reduced motion and isolated services. Live ad delivery and production XP writes are outside these tests.

| Synthetic profile | First letter including tutorial dismissal | Layout shift | Input to callback p95 |
| --- | ---: | ---: | ---: |
| [Mid](runtime-mid.json) | 2.25 s | 0 | 23.1 ms |
| [Low](runtime-low.json) | 3.78 s | 0 | 30.3 ms |

Both samples met the existing 4 s first-action budget. The low profile had about 0.22 s of headroom. These are single local runs, so device and network differences may affect results.
