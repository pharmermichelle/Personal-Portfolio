# Core infrastructure and integration sprint — December 10

## Arcade v1.1.0 owner acceptance

Candidate `6d5c83d1ce12a5f0375ded7cdff310196d1d0264` in [#126](https://github.com/pharmermichelle/Personal-Portfolio/pull/126) remains frozen. All five exact-head workflows passed. The private [phone preview](https://a54892509af88191a5dc8515f3032d78--3000--preview.chatgpt.site/retro-game-hub.html) is available while the Codex Cloud session runs. Open it using the account that owns the session. Its hub HTML matches the exact commit byte for byte. External production services are blocked on this preview. Automated Chromium at 320px verified the preview itself can show a favorite and open the Spotlight game.

| Physical test | Expected result |
| --- | --- |
| Tap the Brick Blitz star, open Favorites, then reload. Remove Brick Blitz. | It remains in Favorites after reload. Removal changes the toggle and the empty state appears without opening the game. |
| Launch Brick Blitz, then Heads or Tails, returning to the Hub each time. | Recently Opened shows Heads or Tails first and Brick Blitz second. Clear the list and reload. It remains empty. |
| With VoiceOver or TalkBack, swipe through the view buttons and a game card. Activate a favorite and then clear recent history. | Each view and game control has a spoken name. The favorite state changes. After clear, focus returns to Recently Opened and the empty state is announced. |
| Tap the Daily Spotlight game and return from the new tab. | The opened title matches the Spotlight title and appears first in Recently Opened. |
| Use portrait and landscape, and try larger system text. | Controls stay readable and tappable. No horizontal page scrolling or overlap hides the game actions. |
| Follow a game back to the Hub. | The Hub returns to its original browser and the browser-local library is available. |

The guest Simon test failed locally at a transient status assertion. Its fake clock advanced before the assertion observed “Watch carefully”, and the browser had already rendered the first color. The isolated pinned-browser rerun passed on desktop and mobile, and the full hosted run passed. The frozen candidate and game code were preserved.

### Release notes

Arcade v1.1.0 adds browser-local Favorites, Recently Opened with a clear control, and a Daily Spotlight that rotates at midnight UTC. Spotlight launches appear in recent history. These preferences are stored in the current browser.

### Rollback instructions

Before an approved release, record the current main and last successful Pages deployment, and record the exact approved head and planned release version. After deployment, verify the served version, then smoke-test favorite, launch, clear and keyboard focus. If acceptance fails, prepare a targeted revert of the actual release commit on a recovery branch. Use the merge strategy recorded at release to identify what to revert, preserve unrelated commits and rerun Pages checks. Obtain approval for that rollback before publishing, then verify the restored version and launch routes. Browser library data can remain stored for a later corrected release.

## History and save integration

PR #146 `1a2223079e1f2b3f1cbe1a940ecfe5955130f42c` adds a PostgreSQL CI check against the repository's account schema and hardening migration. Account A saw only its verified scores, account B saw only its own score and save, anonymous access was denied and a missing subject returned no scores. Account A could neither overwrite B's save nor insert a verified score under its own identity.

A browser fixture exercised a guest device record, two signed-in mock identities with populated scores, descending order, an interrupted account A response delivered during account B's session, reload and sign-out. Both Chromium projects passed. The device record remained visible after sign-out. The carried-forward catalog smoke opened 33 routes. Terminal, replay, and checkpoint evidence varies by title and is recorded in the master tracker. Actual hosted Supabase policy, OAuth/email delivery, two-account cloud restore and full terminal gameplay on a physical phone remain outstanding.

The pinned-browser 0.322 cold CLS is shared by the candidate and main. The Classics bootstrap loads the shared header dynamically, and the header script prepends its host into the body. The first change to evaluate is a normal-flow header slot in initial markup, then replacing that placeholder in place when the shared header mounts. Reserve ad-slot space only where before/after measurements confirm it is also shifting gameplay. The shift trace included shared gameplay and ad regions, main, and the reset control. A scratch 360px preview test reserved 275px and replaced the slot in place. It reported 0.061 shift without the slot and no observed shift with the slot. This is a separate preview trace from the repository benchmark. Repeat using the repository benchmark, empty and populated ad fixtures and 320px/390px before adopting a responsive implementation. [GH-159](https://michellew-team.atlassian.net/browse/GH-159)

## Proof and XP

PR #147 `b0d3ff1574676ed212ad769f987f39714c4a19cf` includes the current #146 ancestry and keeps exactly matched terminal receipts stable across UTC rollover for all three proof games. Prior-day runs remain closed to new actions. The fixtures verified unchanged ledger totals and capped awards. Thirty-four JS checks passed. Disposable PostgreSQL restored both Inbox/Cake and Whack schema suites and matched ledger, reward-rule and RPC-grant fingerprints. The [SQL approval packet](https://github.com/pharmermichelle/Personal-Portfolio/blob/b0d3ff1574676ed212ad769f987f39714c4a19cf/docs/retro-game-hub/inbox-cake-proof-backend-preflight.md) contains the checksums, deployment order, rollback and read-only queries. Supabase management metadata confirmed production is healthy on PostgreSQL 17.6.1.111. Production reward-rule rows and backup identity still need confirmation. Promotion of the Whack review artifact and separate approval of the exact production package precede any hosted change.

**Separate approval request, pending preflight:** Approve the exact reviewed migration package for the designated production project after its restore point, prerequisite schema, rule rows and named files/checksums are verified. Scope approval to installing the proof schema with rewards disabled. Reward activation and frontend publication each require their own decision.

## Verified Global Best

PR #148 `f3151f49a6a6f59efffd56db2f42641552f7b476` adds a private single-host SQLite pilot based on the shared Tic-Tac-Toe state machine. It verifies a server-derived identity through an injected session adapter on every operation. Nonce digests, attempt state and terminal receipts survive database reopen. Two independent connections serialize conflicting moves and replay the same terminal receipt for identical submissions. Twenty-one verifier tests passed. Hosted sessions, the production database path, consent and public ranking remain gated.

## Remaining phone checks after isolated staging is available

- On #146 with two controlled accounts, finish and replay a title with a documented terminal metric. The first completed score should remain after a reload, the replay should begin cleanly, and the correct ranked record should show in the profile. Sign out, swap accounts and reload. Only the active account's verified rows should appear, and device rows should remain available.
- With a disposable save, go offline mid-session, reconnect, then open that account on a second device. Pending progress should survive. If the two copies conflict, the UI should offer a choice before it changes either save.
- On #147 after separate SQL approval and staging setup, finish an eligible Whack/Inbox/Cake run, retry its last request and compare the displayed receipt to the ledger. Expect one eligible award for an account, no extra XP on retry, and device-only play for guests. This acceptance does not apply to the #126 phone preview.

## Hosted verification

- #126 passed all five workflows at its frozen head.
- #146 passed all seven workflows, including the [PostgreSQL isolation job](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48539920724).
- #147 ran seven workflows on the updated rollover head. The [Inbox/Cake proof](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48593280864), [Whack proof](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48593280823), account, analytics, and Cake restart workflows passed. The [browser suite](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48593280966) and [performance](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48593281231) were running at the evidence snapshot.
- #148 passed both workflows, including the [durable verifier suite](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48540212557).

## Shared backlog audit

| Area | Evidence and remaining checks |
| --- | --- |
| Account creation and auth | App and schema include signup/profile creation, login, logout and recovery paths. Isolated account switching and RLS passed. Email delivery, OAuth, password recovery and cross-tab behavior still need controlled hosted QA. |
| Profiles and avatars | The profile and avatar catalogs use account-owned profile and inventory data. Verify avatar persistence across supported devices and profile privacy after session expiry. |
| XP and UTC | Ledger, daily rule and proof code are checked in. Isolated proof receipts and rollover cover the changed paths. Verify production rules and any eligible event rollover separately. |
| Cloud saves and offline | Eight save/auth regressions pass. Device/account conflicts preserve both versions until a confirmed choice or read. Verify physical offline, reconnect and second-device restore with controlled saves. |
| Leaderboards and history | Private history and deep links have isolated coverage. Public verified scoring remains gated. There is no independently verified public Global Best on this candidate. |
| Playtime, achievements and wearables | Profile reads current playtime, earned badges and equipment. Confirm visibility time, eligible milestones and equip persistence with controlled accounts. See GH-119 for inventory and events. |
| Events and referrals | Seasonal reward code exists. End-to-end eligibility, UTC boundary and repeat claims need evidence. No arcade referral implementation was found in the scoped source audit. Privacy and attribution requirements are tracked in [GH-160](https://michellew-team.atlassian.net/browse/GH-160). |
| Sound, navigation and accessibility | Shared audio tests and browser navigation pass. Physical screen-reader, mobile focus and sound behavior remain open. Session 2 retains title-specific scope. |
| Analytics, ads and performance | Analytics and ad boundary regressions pass with mocks. Consent and live delivery need owner verification. GH-159 tracks shared layout shift without changing budgets. |

Jira GH-157 and GH-158 remain In Review. GH-154, GH-155 and GH-156 remain In Progress. Session 2 work remains on its separate branches. Release, production SQL and public scoring were kept behind their approval gates.

## Afternoon exact-head refresh

See [afternoon reconciliation](./codex-evening-reconciliation-2026-12-10.md). Latest #146 732df397fcb8feda39e17e85cbb01aff9c62885f (7/7), #147 7892a034e4ccb491e15b627ec7eecc0311196a90 (7/7, base matches #146), #148 446261fa139728d4c3e66d4ff8e9b514670ac867 (2/2). #153 e1bb3aeeb2dd39cf052505a4641f6aea7beb16f2 (3/3), pinned Simon CLS 0.064 vs 0.322; broaden tests. #152 ac85cb24dd75ad089a58fabbba154d374ea8d5d7 (1/1), local referral prototype only, no live UI or reward. All earlier production, owner and SQL gates remain. #126 frozen 5/5; physical acceptance not evidenced. No automatic publication.
