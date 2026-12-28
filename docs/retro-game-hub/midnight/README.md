# Survive 2026 · December 28–January 3

## Campaign materials

[Game](https://michellew.io/minigame/survive-2026/index.html) · [1200 × 630 social card](../../../images/survive-2026.jpg) · [Catalog thumbnail](../../../images/survive-thumb.png) · [Later Lemon campaign](../lemon/README.md)

The artwork shows a blocky player between two robot hazards, framed by a clock and a blue crown with gold stars. Text reads “Hope & Hotfixes. Survive 2026. Can you last two minutes?”

**15-second gameplay demo** — Open on the player weaving through red diamonds. “Drag to move. Grab fruit to heal and savings to block a hit.” Show the real robot beside its faded double. “Which bot is chasing you?” End on the score and time. “Can you survive two minutes?”

**20-second unlock demo** — Show the tutorial slider and a shirt pickup. “Upgrade your shirt to score faster. Keep moving as the chaos builds.” Cut from a signed-in run to its verified unlock and Player HQ. “Last 120 active seconds in one verified run for Midnight Survivor. Wear the Midnight Spark Crown all year.” Show the equipped hat. Use an accepted account capture for publication.

## Local screenshots

Chromium at 360 × 640 CSS pixels with external services blocked. The play loop was accelerated for captures. Trophy Room uses synthetic ownership.

| Capture | Image description |
| --- | --- |
| [Before](before.png) | The header and ad cut off the instructions and actions. |
| [After](after.png) | Start and How to Play sit below a short survival challenge. |
| [Guide](tutorial.png) | A practice slider and labeled item rings explain healing, protection and focus. |
| [Game](gameplay.png) | The player moves through the arena below the score, hearts and timer. |
| [Results](results.png) | Score, survival time and run details appear above Play Again and How to Play. |
| [Trophy Room](achievement.png) | Midnight Survivor shows a gold-trimmed blue crown and a wardrobe link. |

## Verification and owner checks

- Use a disposable staging database with synthetic users. Apply migrations in filename order through 20261230000000, then run the matching rewards gateway and frontend. Also upgrade a populated candidate snapshot. Compare prior ledger, equipment, completed displays and saves. Never copy production credentials.
- In Android Chrome test gesture and button navigation, browser bars expanded and collapsed, portrait and landscape, large text and TalkBack. Scroll every guide and result, drag in both directions, collect gear, check shield consumption and temporary inversions, background and resume, then restart. Verify fixed ad space with mock ads. Compare the owner reference of 2,774 points in 105.6 seconds without seeding a record.
- As guest, reload to check device bests. Device bests remain browser-wide and never grant account rewards. In separate sessions as A and B verify account isolation. Run after sign-in and challenge issuance. Pause time must not advance gameplay. An inactive ten-second interval invalidates verification. Check failed, expired, altered and cross-account claims.
- As A, check 4 XP at each of 30, 60 and 90 seconds once per lifetime. Reach 120 seconds in a fresh run after capping XP. Expect one badge and crown, no XP at 120. The requirement is permanent. Repeat the final request simultaneously from two independent connections. Check one inventory row, one badge and only three lifetime ledger entries.
- Finish two distinct 100% Lemon displays on the same UTC day. Race duplicate claims on separate connections. Expect 12 XP total, one Double Take and one Lemon Glaze Beret. Check next-day eligibility, legacy saves and the Afroman credit. Verify both hats in Player HQ, equip and remove, reload on a second device, then sign in as B and check neither reward leaks. Compare existing XP leaderboard totals.
- Only after approved deployment, check HTTPS 200 for the game, both images and hub. Verify the thumbnail loads from the catalog. Inspect canonical, Open Graph and X tags in the returned HTML and dimensions on image responses. Keep the hub artwork separate.

The seeded simulation used seeds 1–30 at 60 Hz for up to 7,201 frames per run, alternating the target between (26,26) and (50,26) every 180 frames. At 360 × 384, 390 × 550 and 800 × 600 arena sizes, 12, 15 and 22 runs respectively reached two minutes. This measures feasibility with scripted movement. It cannot establish human difficulty or prove that a valid replay came from a human.

## Local performance

The low and mid JSON files are offline Chromium startup samples. Both loaded 143,400 cold bytes with zero horizontal overflow. Separate eight-second runtime samples measured first action at 2.66 s and 1.48 s respectively. Mid passed its frame budget at 33.4 ms p95. Low measured 50.1 ms against 50 ms and remains a release review item. Repeat on a quiet runner and check Android under sustained movement. These samples are unsuitable for predicting real-world network or ad behavior.

The gateway replays the seeded arena and validates motion in ten-second windows, survival and elapsed server time. Claims contain no trusted client score. The fourth checkpoint can recover missed earlier credits under the same lifetime keys. It has no XP key of its own. Large traces use gzip within the existing request limit. Unsupported compression, excessive payloads, early starts before account challenge issuance and connectivity failures can leave a run local. Test a continuous two-minute drag on the target hardware.
