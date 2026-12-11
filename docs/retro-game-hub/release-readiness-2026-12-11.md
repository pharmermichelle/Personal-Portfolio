# Arcade release readiness — December 11, 2026

| Draft | Exact reviewed head | Main compatibility | Hosted baseline |
| --- | --- | --- | --- |
| [#150](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) | `19fb52fa1125d816edf5ffcd6c4dd71622e22e3b` | Clean against main `fcb3cdde6785182481947c51b3705126d4b5dd26`; no platform, account or artwork prerequisite | All six jobs passed, including browser, analytics and both startup/gameplay profiles. [Performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48599201680) |
| [#151](https://github.com/pharmermichelle/Personal-Portfolio/pull/151) | `083ddbe97289ff2c424ca05de5ff21094dafdb47` | Clean against main; independently reviewable canvas/replay/device-score patch | All five jobs passed. [Performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48598341172) |

The reviewed heads have no outstanding development check failures. Their release gates are owner acceptance on those heads, the release-version and exact-head review required by the repository, and a production byte/version check after an approved deployment. The [phone checklist](./physical-phone-qa.md) covers candidate-device acceptance. Existing local and hosted evidence is sufficient to continue development.

## Session 1 integration

A read-only merge-tree comparison with [history #146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) at `732df397fcb8feda39e17e85cbb01aff9c62885f` found a content conflict with #150 in `minigame/survive-2026/index.html`. Preserve the current start/help markup and canvas script version while adding Session 1's history script and controls. Coastline #151 combines textually with #146. The combined candidate still needs steering, early-replay score capture, history write-once and reload checks. Keep guest device-best, account best, private history and public leaderboard evidence distinct.

The linked Arcade Supabase project has no listed preview branches. Live rewards, hosted duplicate handling and cross-device sync require a confirmed isolated environment, provisioned QA identities and Session 1's pinned backend/frontend pair. The repository Gear Rush reward route calls `claim_catalog_level`, whose first-clear ledger insert skips conflicts on user/source/reference. That is source evidence. Any live award, repeat claim or account isolation check stays pending until backed by a receipt and readback from the authorized environment. [GH-154](https://michellew-team.atlassian.net/browse/GH-154)

## Working drafts above #150

Keep progression and item-art changes independently reviewable. [Survive item art #154](https://github.com/pharmermichelle/Personal-Portfolio/pull/154) contains the 39 item WebPs from the owner-reviewed OpenArt V9 source. The matched settled low sample measured 16.8 ms p95 on both base and art; earlier art samples ranged from 50 to 83.3 ms on low. Tight-margin evidence calls for repeat measurements on the exact artwork candidate and an integrated phone check before release. Rig, HUD and thumbnail have separate acceptance paths. Garden, Inbox and catalog art candidates await owner/runtime acceptance and their respective integration boundaries. [Source artwork handoff](https://github.com/pharmermichelle/Personal-Portfolio/blob/ff8ffeda55396cb1ec8719161c9aef83296912c8/docs/retro-game-hub/art-sprint-2026-12-10/CODEX-HANDOFF.md)
