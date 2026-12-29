"use strict";

const validGame = /^[a-z0-9-]{1,64}$/;

// Consume only a projection from the reviewed score service. Disabled until rollout.
function buildScoreView({ enabled = false, game, deviceBest, verifiedRows = [] } = {}) {
  if (typeof game !== "string" || !validGame.test(game)) throw new TypeError("Invalid game ID");
  const device = {
    score: Number.isSafeInteger(deviceBest) && deviceBest >= 0 ? deviceBest : null,
    href: "retro-player-profile.html?game=" + encodeURIComponent(game) + "#device-score-history",
  };
  if (enabled !== true) return { device, verified: null };
  // Transport identity, raw proof and private score history are not view fields.
  const entries = verifiedRows.filter(row => row && row.game === game &&
    Number.isSafeInteger(row.score) && row.score >= 0 && typeof row.verifiedAt === "string" &&
    Number.isFinite(Date.parse(row.verifiedAt)) && typeof row.displayName === "string" &&
    row.displayName.length > 0 && row.displayName.length <= 64)
    .sort((a,b) => b.score - a.score || Date.parse(a.verifiedAt) - Date.parse(b.verifiedAt))
    .slice(0,10)
    .map(({score, verifiedAt, displayName}) => ({score, verifiedAt, displayName}));
  return { device, verified: { best: entries[0] || null, entries } };
}

module.exports = { buildScoreView };
