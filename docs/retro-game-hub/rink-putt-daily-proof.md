# Rink Putt daily-improvement readiness

Tracked in GH-100. Rink Putt has a measurable improvement target. The existing account reward verifies a timed level clear, while the game counts and stores strokes in the client. The current reward call passes only the hole number. The daily review therefore separates the score-proof work from the future reward change.

## First implementation checkpoint

Choose one fixed hole and version its geometry, shot rules and goalie behavior. Record only the ordered shot intents and bounded simulation ticks from the normal input path. Reproduce the same successful finish and stroke count from that transcript in a deterministic local runner. Verify mouse and touch generate the same normalized intent. Add parity fixtures for a hole completion, an extra stroke, obstacle contacts, a sequential restart and an incomplete run. Keep the existing time-based first-clear reward available.

## Reward contract after proof

Use a server-issued attempt owned by the signed-in player and the exact course version. Recompute the score from the validated completion. A first valid finish establishes the UTC daily stroke baseline per hole. Consider one XP at a newly reached lower-stroke band, with a small account-wide daily cap and one ledger key per player, day, hole and band. Hold the final thresholds until the replay fixtures establish representative stroke counts. Compare against the previous daily best before updating it. A replay, equal or higher stroke count, unfinished hole or unsupported version cannot earn credit. Verify simultaneous claims, account separation, reset and consistency with the existing level XP.

## Catalog decisions

The current 34-game XP matrix remains the source of per-game rules. Grass Snake leads this batch because it has server-owned elapsed-time records. Rink Putt is the next proof candidate because stroke count is a clear skill metric. Neon Pong already pays repeatable match XP and should undergo balancing before adding another reward. Level-clear-only, local-score-only and server-timing-only games remain behind their corresponding proof gates in the matrix.
