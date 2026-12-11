"use strict";

const { evaluateMilestone } = require("./milestone-progress.cjs");

// The repository supplies server-owned receipts and an atomic ownership insert.
// Actor identity comes from the caller's verified server session.
function createRewardPilot({ enabled = false, repository, definitions, now = Date.now }) {
  const byId = new Map(definitions.map(definition => [definition.achievementId, definition]));
  if (byId.size !== definitions.length) throw new TypeError("Duplicate reward definition");

  async function profile(actor) {
    if (enabled !== true || !actor?.account) return null;
    const time = now();
    const { receipts, owned } = await repository.read(actor.account);
    return definitions.map(definition => ({
      id: definition.achievementId,
      title: definition.title,
      ...evaluateMilestone(definition, actor.account, receipts, time),
      earned: owned.has(definition.item)
    }));
  }

  async function redeem(actor, id) {
    if (enabled !== true || !actor?.account || !byId.has(id)) return { status: "unavailable" };
    const definition = byId.get(id);
    return repository.transact(actor.account, state => {
      const key = definition.eventId + ":" + id;
      const previous = state.findClaim(key);
      if (previous) return previous;
      const progress = evaluateMilestone(definition, actor.account, state.receipts, now());
      if (progress.state !== "active" || !progress.complete) return { status: "ineligible" };
      return state.grantOnce(key, definition.item);
    });
  }

  return { profile, redeem };
}

module.exports = { createRewardPilot };
