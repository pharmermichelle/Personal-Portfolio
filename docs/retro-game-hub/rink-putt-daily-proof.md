# Rink Putt daily-improvement readiness

Tracked in GH-100. Rink Putt has a measurable improvement target. The existing account reward verifies a timed level clear, while the game counts and stores strokes in the client. The current reward call passes only the hole number. The daily review therefore separates the score-proof work from the future reward change.

## First implementation checkpoint

Choose one fixed hole and version its geometry, shot rules and goalie behavior. Record only the ordered shot intents and bounded simulation ticks from the normal input path. Reproduce the same successful finish and stroke count from that transcript in a deterministic local runner. Verify mouse and touch generate the same normalized intent. Add parity fixtures for a hole completion, an extra stroke, obstacle contacts, a sequential restart and an incomplete run. Keep the existing time-based first-clear reward available.

## Reward contract after proof

Use a server-issued attempt owned by the signed-in player and the exact course version. Recompute the score from the validated completion. A first valid finish establishes the UTC daily stroke baseline per hole. Consider one XP at a newly reached lower-stroke band, with a small account-wide daily cap and one ledger key per player, day, hole and band. Hold the final thresholds until the replay fixtures establish representative stroke counts. Compare against the previous daily best before updating it. A replay, equal or higher stroke count, unfinished hole or unsupported version cannot earn credit. Verify simultaneous claims, account separation, reset and consistency with the existing level XP.

## Catalog decisions

The current 34-game XP matrix remains the source of per-game rules. Grass Snake leads this batch because it has server-owned elapsed-time records. Rink Putt is the next proof candidate because stroke count is a clear skill metric. Neon Pong already pays repeatable match XP and should undergo balancing before adding another reward. Level-clear-only, local-score-only and server-timing-only games remain behind their corresponding proof gates in the matrix.

## Simulation boundary review

The current render loop caps a wall-clock frame delta at 33 ms and advances puck collision, goalie patrol and the accuracy marker with that delta. Goalie direction at reset and its pauses at each extreme use random draws. A reproducible proof runner needs a course-and-rules version, a server-issued goalie seed, fixed simulation ticks and shared rounding before stroke comparison can be authoritative.

For the prototype, freeze one hole and normalize input into aim direction, bounded shot power, shot mode and the tick of accuracy confirmation. Derive the accuracy position, puck velocity, slap and clear allowances, goalie pauses, goal crossing and stroke counter from the simulation. Keep render timing, sound and celebrations outside the proof runner. Use a single input fixture replayed at several presentation frame rates and require identical stroke count and goal tick. Include right-wall mouth contact, a goalie rebound, overlapping or out-of-order input, shot-budget exhaustion and a restarted attempt. Measure replay cost and hard-cap its ticks before considering a reward endpoint.

Use an isolated runner and synthetic attempts for this work. The existing first-clear call and production XP remain unchanged.

## First-hole automated result

The browser harness invokes the shipped collision, shot, goalie and goal functions with a seeded goalie and fixed 120 Hz ticks. It records successful shot intents in one run, then consumes the recorded transcript under a different presentation cadence. Desktop Chromium and Pixel 7 emulation matched the complete state result, including 9 strokes and a goal at tick 485.

The harness drives normalized aim vectors and uses immediate confirmation for skill shots. It still needs real pointer and touch capture, delayed skill confirmation, multiple independent goal and rebound fixtures, and an isolated server replay boundary. The current proof is limited to the first hole and does not authorize additional XP.

## Pointer and delayed-input coverage

The draft now routes mouse and touch through one primary-pointer drag path. Releasing uses the actual release position, and pointer cancellation clears the aim. Desktop mouse input and Chromium touch emulation both produced one shot with the expected launch vector after waiting 15 fixed simulation ticks to confirm the slap shot. The seeded first-hole replay still agrees across both presentation cadences.

This covers one delayed shot plus the recorded first-hole run. A complete goal transcript captured from normal pointer and touch play, physical touch testing, additional hole and rebound fixtures, and an isolated server replay boundary remain open. The draft contains no XP changes.
