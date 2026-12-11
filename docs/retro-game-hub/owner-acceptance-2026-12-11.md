# Mobile owner acceptance — December 11

Use the Codex account that owns this cloud session. Only phone and two-device results reported by the owner count as physical acceptance. The previews use isolated services.

## Arcade Hub

https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/retro-game-hub.html

**Requires** one phone, guest play. **Blocks** #126 publication at `6d5c83d1ce12a5f0375ded7cdff310196d1d0264`. [GH-157](https://michellew-team.atlassian.net/browse/GH-157) · [GH-158](https://michellew-team.atlassian.net/browse/GH-158)

1. Favorite a game, reload, then remove it and reload. Expect the Favorites view to reflect both changes.
2. Open a game from Spotlight. Expect the game displayed in Spotlight to launch and appear first in Recently Opened. Clear history, reload, and expect it to remain empty.
3. Use VoiceOver or TalkBack to reach and activate the clear button. Rotate and increase system text. Expect usable controls, clear labels and visible focus. UTC midnight rotation already has clock-controlled automation.

## Classics header

Guest: <https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/classics-layout-qa/minigame/retro-classics/index.html?game=simon&qa=guest>

Synthetic signed-in: <https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/classics-layout-qa/minigame/retro-classics/index.html?game=simon&qa=account>

**Requires** one phone with both links and no game account. **Blocks** #153 publication at `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2`. [GH-159](https://michellew-team.atlassian.net/browse/GH-159)

1. Load guest and synthetic signed-in. Play Simon and open a second game. Expect header controls, navigation and game actions to stay reachable.
2. Increase system text and rotate once in each mode. Expect no horizontal overflow or jump when the account controls render.
3. Advertisement behavior on these pages uses a safe fixture. Real provider delivery remains separately unverified. No repeated live-ad reloads or ad clicks are part of this checklist.

## Checkpoint recovery

https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/history-qa/

**Requires** two devices or isolated browsers and the synthetic account buttons, with no passwords. **Supports** #146 acceptance at `732df397fcb8feda39e17e85cbb01aff9c62885f`. A real hosted Auth restore and remaining title cases still block publication. [GH-155](https://michellew-team.atlassian.net/browse/GH-155) · [Title-level evidence](./score-save-verification-2026-12-11.md)

1. Open account A on both devices. Advance and save on one device. Reload the second device. Expect the saved level to appear.
2. Choose **Save and lose response** and reload. Expect recovery of the acknowledged save without duplicate conflict. Switch to B. Expect separate progress.
3. Open the same A revision on both devices. Save one change on the first and a different change on the second without refreshing first. Expect an explicit choice with both copies intact.

Report the phone/browser, signed-in or guest mode, any failed step and the exact candidate accepted. #126 and #153 require separate exact-head release approvals.
