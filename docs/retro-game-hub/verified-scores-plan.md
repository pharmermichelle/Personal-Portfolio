# Verified competitive scores: release contract (proposal)

Status: **design only; not implemented or deployed**. Linked Jira [GH-155](https://michellew-team.atlassian.net/browse/GH-155). Date: 2026-12-09.

## Current evidence and non-goals

- The existing [Arcade Leaderboards](../../retro-leaderboards.html) explicitly distinguishes server-recorded XP from replay-verified gameplay. An XP ledger is not proof of a competitive high score.
- Device Best history in draft PR #122 and Account Best history in draft PR #123 are presentation/history features, **not** evidence of verified Global Best.
- No production SQL, backend score submission, new paid service, or migration is authorized by this proposal. Until validation exists, show an honest unavailable state rather than a fabricated global #1.

## Score submission acceptance contract

1. Establish per-game canonical IDs, supported scoring metric (higher/lower is better), version, maximum/minimum, tie policy and deterministic replay capability. A game without a trustworthy server-verifiable outcome is ineligible for a **verified** global ranking.
2. Authenticated submissions must derive the player ID from the server session, not a client-supplied ID. Bind each attempt to an unpredictable server-issued nonce and game/version. Reject replayed, expired, out-of-order or reused nonces.
3. A verification service must independently recompute the outcome from server-controlled events or a deterministic replay with server-bound seed and bounded inputs. A client score alone is insufficient; a browser timestamp is not authoritative.
4. Apply per-user/game attempt rate limits and payload size limits. Reject invalid, negative, impossible, non-finite and out-of-range values. Maintain an auditable rejection reason without exposing private replay data publicly.
5. Store score, game/version, verified_at server timestamp, verification method/version, and private immutable attempt ID. Keep public display name opt-in, sanitised and separate from private auth identifiers.
6. Ranking order: score according to game direction; for equal scores, earlier server verified_at wins; for identical timestamps, stable opaque attempt ID. Document per-game ties if changed.
7. Publish only opted-in, independently verified scores. When none exist, show “No verified global scores yet.” Never infer a winner from localStorage or the XP leaderboard.
8. Device Best remains local to the browser, not a public score. Account Best can display account-only history with clear “not independently verified” labeling where applicable.

## Test and release gates

- Deterministic fixtures for success, tampered score, changed game version, nonce reuse, expiration, unauthenticated attempts, invalid payloads, replay truncation, impossible outcomes and ties.
- RLS: player can read own private attempts; cannot submit for another player, alter a verified score or enumerate private replay data; public views expose only consented fields.
- Browser tests: signed-out, private profile, no results, delayed results, timezone, long names, 320 px and 390 px, keyboard and screen reader announcements.
- Independent hosted test environment and owner approval for any migration or RLS changes. Confirm backup/rollback and no unexpected Supabase billing before touching production.
- Require exact-head CI, controlled QA accounts, production read-only verification and explicit publication approval. No fabricated test results or silent XP-to-score substitution.

## Implementation order

1. Inventory all 33 catalog games; classify each as deterministic/verifiable, server-observable but not replay-verifiable, or client-only.
2. Pilot one deterministic Retro Classics mode using synthetic tests and an isolated, non-production verifier.
3. Obtain separate migration/RLS approval; introduce read-only verified leaderboard endpoint and no-results state.
4. Expand per game only after abuse, privacy and mobile acceptance tests pass.
