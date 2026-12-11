"use strict";

const modes = new Set(["active", "paused", "hidden", "idle", "interrupted", "completed"]);

// Client observations support private estimates. They never qualify a reward receipt.
function summarizeObservedPlaytime(observations, { idleAfterMs = 30_000, maxSampleGapMs = 60_000 } = {}) {
  if (![idleAfterMs, maxSampleGapMs].every(value => Number.isSafeInteger(value) && value > 0)) {
    throw new TypeError("Invalid playtime thresholds");
  }
  const totals = { active: 0, paused: 0, hidden: 0, idle: 0, interrupted: 0 };
  let previous = null;
  for (const sample of observations) {
    if (!sample || !modes.has(sample.mode) || !Number.isSafeInteger(sample.at) || sample.at < 0 ||
        (previous && sample.at < previous.at)) throw new TypeError("Invalid playtime observation");
    if (previous?.mode === "completed" || previous?.mode === "interrupted") break;
    if (previous) {
      const span = sample.at - previous.at;
      if (span > maxSampleGapMs || sample.mode === "interrupted") {
        totals.interrupted += span;
      } else if (previous.mode === "active") {
        const active = Math.min(span, idleAfterMs);
        totals.active += active;
        totals.idle += span - active;
      } else {
        totals[previous.mode] += span;
      }
    }
    previous = sample;
  }
  return {
    totals, terminal: ["completed", "interrupted"].includes(previous?.mode) ? previous.mode : null,
    source: "client_observation", rewardEligible: false
  };
}

module.exports = { summarizeObservedPlaytime };
