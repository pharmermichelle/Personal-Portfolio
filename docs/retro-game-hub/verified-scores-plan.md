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

## Initial eligibility inventory (33 active games)

Classification is a proposed implementation route, not a certification. **No game is approved for public verified score writes.** Existing XP receipts do not by themselves prove the device-history metric.

| Canonical game ID | Candidate verification path | Required work |
| --- | --- | --- |
| heads-or-tails | Existing server-mediated turns | Review private run receipt and independently counted correct guesses; rate limits |
| higher-or-lower | Server-owned deck | Reconcile pending proof candidate; enforce draw/order and terminal receipt |
| rock-paper-scissors | Server-owned opponent turns | Reconcile proof candidate; count wins over ten rounds |
| tic-tac-toe | Server-owned opponent transcript | Offline verifier pilot below; bind each move to authenticated attempt |
| five-dice-challenge | Server-owned dice draws | Validate holds, roll counts, categories, scoring |
| memory-match | Server-owned shuffled layout | Validate reveals, matches, attempts; prevent future layout disclosure |
| four-in-a-row | Server-owned opponent transcript | Validate legal columns and terminal boards, version AI |
| 2048 | Deterministic replay with server-controlled spawns | Verify board transitions, scoring, terminal state and restored run identity |
| minesweeper | Server-owned board | First-click safety, reveal/flag rules; avoid exposing unrevealed mines |
| word-scramble | Server-owned word selection | Version dictionary, enforce attempts and skips |
| hangman | Server-owned word selection | Validate letters, attempts and five-word completion |
| reaction-time | Hold: timing-sensitive | Server-observable timing model; network/device fairness unresolved |
| backyard-cornhole | Hold: physics/timing-sensitive | Versioned simulation and bounded input, validate tournament outcomes |
| simon-says | Server-owned sequence | Inspect verified sequence and terminal receipts, prevent future-sequence disclosure |
| brick-blitz | Hold: physics/timing-sensitive | Versioned deterministic ball and paddle simulation, per-level metric |
| neon-pong | Hold: physics/timing-sensitive | Versioned match replay; verify rally and difficulty |
| grass-snake | Hold: movement/timing-sensitive | Verify movement, collisions and elapsed survival from bounded events |
| claws-vs-paws | Hold: simulation and progression | Version battle simulation, upgrades, boosts, mode and level |
| cut-the-cheese | Hold: physics and tools | Board seed, shots, tool inventory and per-level rules |
| fallen-grid | Deterministic replay candidate | Version piece stream, movement and scoring, checkpoint binding |
| revive-nature | Hold: simulation/progression | Server-owned biome and milestone state; not a comparative score yet |
| rink-putt | Hold: physics/timing-sensitive | Versioned puck simulation, per-hole strokes and resets |
| hockey-gear-rush | Hold: timed level completion | Validate unassisted mode and authoritative timing, room/version |
| survive-2026 | Hold: physics/timing-sensitive | Versioned simulation, score and terminal state |
| acorn-ascent | Deterministic replay candidate | Version puzzle layout, validate placements/undo and hint exclusions |
| bugged-out | Hold: simulation and progression | Version enemy/wave simulation and checkpoint retries |
| coastline-cruiser | Hold: physics/timing-sensitive | Versioned driving simulation and terminal score |
| lemon-pound-cake | Existing XP proof draft, metric mismatch | Server must independently count uninterested passers; XP completion is not that score |
| wizards-mana | Hold: incremental simulation | Server-authoritative mana generation, purchases, tenth golem metric |
| whack-a-bug | Existing XP proof draft, metric mismatch | Server must own bug point values and validated hits; current receipt verifies hits, not weighted points |
| ferret-life | Hold: WIP and progression | Define actual room completion, inventory and comparable metric |
| inbox-hero | Existing XP proof draft, metric mismatch | Ten-item proof is not final three-life game score; define full server-observed run or distinct metric |
| community-garden | Hold: milestone/progression | Verify positive decisions, milestones; avoid inventing competitive ranking |

## Offline Tic-Tac-Toe pilot

`tools/verified-scores/ttt-series.cjs` mirrors the existing Classic rules: X plays first, the opponent chooses one legal empty cell after each nonterminal X move, one point per win, exactly five completed boards. The verifier receives the player's bounded board-move transcript and a **separate trusted server-owned opponent-draw transcript**. It rejects impossible or incomplete boards, illegal moves, trailing events, version mismatch and a claimed score differing from recomputation. It does not access Supabase or publish scores.

The opponent transcript must **never** be accepted as user input. A production implementation needs server-owned per-turn random choices, authenticated run ownership and unpredictable nonce, expiry, version binding, atomic sequence enforcement, payload/attempt limits, idempotent terminal persistence and opt-in display. The offline verifier is only a pure scoring component; it is not evidence that a human played, an authenticated run is valid, or a leaderboard is safe to expose. CI runs synthetic fixtures only.

Do not deploy a migration or expose this pilot as an endpoint without separate review and authorization.


## December 9 evening: offline attempt reference model

`tools/verified-scores/ttt-attempt.cjs` is a second offline component, not an API or database. It accepts identity only from a **trusted server session adapter** (not request data), issues an opaque nonce using Node crypto by default, generates each opponent draw after an accepted player move, keeps all transcripts private, recomputes the terminal score through the replay verifier, and returns detached receipts. It rejects invalid/cross-owner/expired/out-of-order moves; exact latest-step retries are idempotent. One active attempt per account, a configurable per-account rolling start budget, expiry and bounded in-memory capacity are reference safeguards.

Dedicated test workflow [48406261225](https://github.com/pharmermichelle/Personal-Portfolio/actions/runs/48406261225) passed on code/test head `c83a0cad2df700d8e029ac8a02480a71e2c539eb`. This documentation edit is a new head; recheck CI. These synthetic tests do not prove production auth or human play.

Production blockers: no durable storage, no persistence across restarts or replicas, no atomic cross-process transaction or durable nonce tombstone, no authenticated endpoint/session verification, no server-side abuse monitoring or payload middleware, no public score consent/read view, no schema/security advisor/backup verification, and no deployment approval. Dependency injection of clock, nonce and draw is for trusted tests only and must not be controllable by a client. Keep the offline model isolated; a production design must enforce durable attempt identity, rate limits and idempotent terminal persistence in server-owned transactions. Never expose unplayed random events or use XP/device history as public verified scores.

## Durable attempt and recovery contract

- Verify the caller's current server-side session on every operation. Reject anonymous sessions and derive the owner from the verified subject. Generate a cryptographically random opaque nonce on the server and persist only its digest. Retain a unique digest tombstone after transcript expiry and prune private game state on the retention schedule.
- Create attempts under an account-and-game lock. Enforce the rolling start limit and one unexpired active attempt in the same transaction as the insert. Persist the version and server expiry at creation and leave future opponent moves undecided.
- Resolve a move under a lock on the owner-bound attempt row. After checking expiry and exact sequence, validate the cell, generate the opponent draw, and persist the move, draw, board transition and receipt together. An exact retry returns the recorded receipt. A different move at the same sequence fails. A disconnected player can recover the current board and last receipt through an authenticated read.
- Recompute the terminal result from the private transcript and insert at most one immutable result per attempt in the same transaction as the last move. Keep scoreboard consent and public projection separate. Give clients no writes to attempts, events or results.
- Exercise simultaneous starts, conflicting moves, duplicate terminal writes, lost responses, restart recovery, account switching, session expiry, and non-owner reads against an isolated database before proposing a backend. The reference model now exercises owner-only recovery and detached receipts within its process lifetime.

## Single-host durable pilot

`tools/verified-scores/ttt-durable.cjs` persists the shared Tic-Tac-Toe state machine in a private local SQLite database using Node's SQLite API. The caller supplies a server-side session verifier for every operation. The database directory and file must have owner-only permissions. The pilot exposes begin, move and status operations and stores nonce digests, accepted moves, server draws and receipts. A write transaction serializes competing moves and commits the terminal receipt with the game state. A retry of the last accepted move returns its stored receipt. Reopening the database preserves attempts, rate limits and nonce tombstones. No HTTP route or public score projection is present.

The same private attempt interface can be adapted to other games once their server-verifiable events, score direction, bounds and version are defined. The 33-game classification above remains the eligibility baseline. Before a hosted rollout, replace the single-host storage design with a reviewed service-owned database and tested access grants, wire the adapter to verified sessions, and establish secure backup, retention and public consent. The pilot's bounded, serialized state is appropriate for isolated tests.

## Supabase adapter for isolated review

The server adapter verifies each Bearer token with Supabase Auth using `auth.getUser(token)` and ignores caller-supplied owner IDs. The game API accepts only version, attempt token, turn number and a legal move. It derives the result from the shared state machine. Two explicitly scoped server-only RPCs read a revisioned private Postgres state record and conditionally commit it. Browser roles cannot invoke those RPCs or access the private schema. The server credential remains in a separate client. Optimistic retries recheck authentication, and a lost response after a commit is recoverable through status or exact retries.

The review SQL under `tools/verified-scores` is staged for disposable use. Server integration requires a dedicated credential, request limits, verified session expiry and revocation behavior, secure retention and backup testing, a controlled Supabase environment for network tests, and review of the single-record locking/capacity model under load. For additional games, implement a server-controlled event reducer and verifier with its own schema/version and bounds. Register its metric, direction and tie policy before adding public projection. Keep public rankings and consent work separate from private receipt storage.

## HTTP staging proof

The request handler is disabled by default and accepts only three POST payloads with a 1 KiB size limit. Callers cannot submit final scores or account IDs. A loopback HTTP harness exercised the same hosted adapter against real disposable PostgreSQL transactions with synthetic authentication. It exercised competing moves, cross-account ownership, guests, an invalid score field, response loss after a real commit, handler restart, duplicate terminal receipts, expired authentication and attempt expiry. Supabase Auth and a remotely hosted staging project remain separate integration gates.

For subsequent pilots, evaluate Heads or Tails and Higher or Lower first because turns are bounded and server randomness can be private. Evaluate Rock Paper Scissors next using authoritative opponent selections and bounded series. Each needs a versioned verifier, stable tie policy, independent replay cases and schema/RLS review. Public navigation remains governed by staging, consent and publication approval.

## Next three verifier adapters

The Classics source awards one point per correct independent coin flip, one per correct rank direction from a 52-card deck with ace high, and one per RPS win. Each uses ten turns. Ties consume a turn without a point. The new server-side round adapters preserve that scoring, deal privately without replacement for cards, and return an unchanged last receipt on an exact retry. They accept no client scores or entropy. This is a reducer contract for a future owner-bound database transaction, with no public endpoint or scoreboard wiring. Apply the current TTT auth, expiry, revision and concurrency contracts before integrating these modes.

The isolated score view contract defaults Global Best off. It prepares a Device Best profile link and a future consent-reviewed verified projection with at most ten entries and explicit score/time ordering. The existing XP leaderboard has no Global Best mode. Add the verified leaderboard destination only after the independent public read service and disclosure gates are satisfied.
