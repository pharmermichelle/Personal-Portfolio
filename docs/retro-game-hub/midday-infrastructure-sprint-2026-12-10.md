# December 10 midday infrastructure sprint

## Owner acceptance

[Open the private Arcade v1.1.0 preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/retro-game-hub.html) from the session owner's Codex account. The preview HTML matches PR #126 head `6d5c83d1ce12a5f0375ded7cdff310196d1d0264` byte for byte. Its fixture blocks live backend and advertising requests. The release remains frozen.

| Where | Action | Expected result |
| --- | --- | --- |
| #126 on phone | Star Brick Blitz, open Favorites, reload, then remove it | The star survives reload and removal returns the view to its empty state. |
| #126 on phone | Open Brick Blitz, then Heads or Tails. Open Recently Opened, clear it and reload | Newest game first. History remains empty after clearing and reload. |
| #126 on phone | Use VoiceOver or TalkBack to open Spotlight, toggle a favorite and clear history | The launch matches the Spotlight title, the favorite state is announced and focus returns to Recently Opened after clear. |
| #126 on phone | Rotate and increase device text size | Text stays readable and controls stay tappable without horizontal scrolling. |
| #146 isolated staging on two devices | Use controlled accounts A and B. Sync A, reopen in another clean browser, then switch to B | A restores its own progress. B sees only its profile and scores. Unrelated local device history stays available. |
| #146 isolated staging on a phone | Disconnect before a save, and separately disconnect just after the server receives one. Reconnect and reload | An unsynced checkpoint survives and retries. A committed copy recovers without presenting a duplicate as a conflict. Truly competing copies require an explicit choice. |
| #146 isolated staging on a phone | Finish, replay and inspect the relevant profile history | The terminal metric and timestamp appear once. Replay starts cleanly and earlier records persist. |

Repeat physical cloud checks where source has established integration: Acorn Ascent branch progress, Brick Blitz unlocked levels, Claws vs. Paws campaign progression, Cut the Cheese levels and inventory, Neon Pong stats, and Whack-a-Bug's separate guest and account bests. Backyard Cornhole uses its own account resume path. Verify same-account recovery, guest import where offered, and account switch with a pending write. Rink Putt and Fallen Grid have local checkpoint evidence. This checkout does not establish active cloud restore for those two titles.

## Candidate changes

- [#146](https://github.com/pharmermichelle/Personal-Portfolio/pull/146) at `732df397fcb8feda39e17e85cbb01aff9c62885f` recovers a lost acknowledgement by recognizing the same confirmed save ID. Newer pending progress is preserved for the next sync. Ten local save/auth tests passed, including restored progress in a fresh simulated device. Thirty-two desktop/mobile Playwright cases passed, including the 33-title catalog, selected visible gameplay, Brick Blitz sync/reload, and Whack account and guest records. Four additional Chromium cases passed for Grass Snake and 2048. Snake reached a real self-collision with deterministic bug placement and retained a positive survival score. 2048 resumed a manual local checkpoint and recorded exactly one terminal score. Both replayed and retained history on reload. Full terminal runs for every title and physical restore remain open.
- [#147](https://github.com/pharmermichelle/Personal-Portfolio/pull/147) at `7892a034e4ccb491e15b627ec7eecc0311196a90` incorporates current #146 and promotes reviewed Whack SQL into the ordered package. The combined PostgreSQL 17 test and full-package dump/restore preserve ledger and RPC grant fingerprints. The terminal retry, UTC boundary and duplicate tests ran with disposable data. Thirty-four local proof JavaScript tests passed.
- [#148](https://github.com/pharmermichelle/Personal-Portfolio/pull/148) at `446261fa139728d4c3e66d4ff8e9b514670ac867` adds Supabase Auth identity checking and private PostgreSQL storage RPCs with revision-controlled commits. The isolated DB checked browser-role denial, service-only access and stale commit rejection. Twenty-four JavaScript tests cover account isolation, token expiry, interrupted response recovery and conflicting or duplicate requests. The review SQL remains outside deployed migrations. Hosted staging, load/retention review, service credential isolation and consent precede rollout.
- [#153](https://github.com/pharmermichelle/Personal-Portfolio/pull/153) at `e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2` reserves Classics shared-header space before paint and through account rendering. Pinned Chromium measured Simon Says cold CLS of 0.064 at 360px and 0 at 390px. The logged earlier baseline was 0.322. Guest and signed-in fixture navigation and no overflow passed at 320px, 390px and 1280px. Other game routes do not supply the new slot.
- [#152](https://github.com/pharmermichelle/Personal-Portfolio/pull/152) at `ac85cb24dd75ad089a58fabbba154d374ea8d5d7` drafts referral URL generation and optional expiring local attribution. Three local tests passed. There was no existing arcade referral issuer or reward path to validate. Server-side new-account eligibility, self-referral, duplicate and abuse controls, ledger writes, privacy and disclosure UI remain pending.

## December 11 exact-head verification

GitHub reports #126 5/5, #146 7/7, #147 7/7, #148 2/2, #152 1/1, and #153 3/3 successful at the heads above. #147's reported base SHA is the current #146 head. The complete three-migration PostgreSQL smoke and the isolated Whack workflow both passed. The hosted #152 run is the general browser regression. The dedicated referral checks ran locally.

Session 2's [current per-title tracker](https://github.com/pharmermichelle/Personal-Portfolio/pull/150) remains the reference for its independent game and artwork QA. Coastline steering and Survive integration overlap should be reconciled deliberately before combining them with #146. No Session 2 branch was altered.

## GH-159 trace attribution

The Classics trace showed the shared header inserting and then changing height by about 66px during initialization. Reserving the final minimum height removed those main-region movements. Guest and signed-in fixtures render the avatar and XP inside the shared region, and the measured trace did not isolate either as a separate source. The remaining 360px sample moved the gameplay region 138.5px, worth 0.064 CLS. Audit the next-game layout and ad/slot dimensions independently before changing them. No web fonts loaded in the preview samples. Simon uses rendered controls, so this sample does not establish artwork-loading stability for other titles.

The frozen Hub did not report a shift at 320px or 390px in the separate throttled preview sample. Desktop 1280px recorded 0.120, with movement attributed to content, account intro, arcade promo and install card regions. Favorites/Recently Opened and Spotlight rendered, but no shift was independently attributed to their elements in these samples. The frozen Hub received no code changes.

## Separate production SQL approval packet

Production Supabase metadata reports PostgreSQL 17.6.1.111 and 28 migration records. The newest recorded migration is `20261129134904`. None of the three candidate proof versions appears in that history. An authorized read-only REST GET confirmed the following production settings:

| Game | Enabled | Verification | Base XP | Cap XP |
| --- | --- | --- | ---: | ---: |
| Inbox Hero | false | pending_verifier | 0 | 0 |
| Lemon Pound Cake | false | pending_verifier | 0 | 0 |
| Whack-a-Bug | false | pending_verifier | 0 | 0 |

The requested approval is for schema only on the Retro Game Hub production project, with existing reward rules unchanged, after the owner confirms a named recoverable production backup or PITR timestamp and the approved operator checks final target prerequisites. No production backup listing was available to verify that gate. The isolated restore is evidence for the rehearsal only. A separate decision is required for any reward activation or frontend publication.

| Order | File | SHA-256 |
| --- | --- | --- |
| 1 | `20261209010000_inbox_proof.sql` | `1b3878613e392220d1fab84f1c0d2b852ff919a2312749c41f41ba27cb757c3a` |
| 2 | `20261209020000_cake_proof.sql` | `cdbd41387cbdf1fe47365ade20c6fdda22a30295e5e851448ff1f2d057d59a95` |
| 3 | `20261210165412_whack_proof.sql` | `a067375c41dee2a4a021f1bc8dd2b29d6fea148273b72e5cbf93e693662b9426` |

[Verification queries and rollback sequence](https://github.com/pharmermichelle/Personal-Portfolio/blob/7892a034e4ccb491e15b627ec7eecc0311196a90/docs/retro-game-hub/inbox-cake-proof-backend-preflight.md)

## Coordination and remaining work

Use Session 2's separate draft for individual-game defects, artwork, sound and tutorials. This sprint only changed shared infrastructure and tests on its own branches. Terminal gameplay remains partial per the [master tracker](./master-game-tracker-2026-12-09.md). Physical acceptance, production restore evidence and authorization, hosted Global Best hardening, and the referral eligibility/ledger policy remain open. Follow up on the remaining shared desktop startup shift and cover asset-heavy game routes in the benchmark before broadening the header fix. Keep achievements, inventory, seasonal rewards, playtime and account recovery on the platform backlog until their controlled-account checks are complete.
