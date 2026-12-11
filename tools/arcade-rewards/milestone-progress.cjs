"use strict";

const label = /^[a-z0-9][a-z0-9-]{0,63}$/;

// Receipts are trusted server-side records. This projection never grants or writes rewards.
function evaluateMilestone(definition, account, receipts, now) {
  const { eventId, achievementId, metric, startsAt, endsAt, target, distinctGames = false } = definition;
  if (![eventId, achievementId, metric].every(value => typeof value === "string" && label.test(value)) ||
      ![startsAt, endsAt, target, now].every(Number.isSafeInteger) ||
      typeof distinctGames !== "boolean" || startsAt < 0 || endsAt <= startsAt || target < 1 || now < 0 ||
      typeof account !== "string" || !account) throw new TypeError("Invalid milestone or account");

  let progress = 0;
  const seen = new Set();
  const games = new Set();
  for (const receipt of receipts) {
    if (!receipt || receipt.account !== account || receipt.metric !== metric ||
        typeof receipt.id !== "string" || !receipt.id || seen.has(receipt.id) ||
        !Number.isSafeInteger(receipt.at) || receipt.at < startsAt ||
        receipt.at >= endsAt || receipt.at > now ||
        (distinctGames ? typeof receipt.game !== "string" || !label.test(receipt.game) :
          !Number.isSafeInteger(receipt.value) || receipt.value < 1)) continue;
    seen.add(receipt.id);
    if (distinctGames) {
      games.add(receipt.game);
      progress = games.size;
    } else {
      progress += Math.min(target - progress, receipt.value);
    }
    if (progress === target) break;
  }
  const state = now < startsAt ? "upcoming" : now >= endsAt ? "expired" : "active";
  return {
    state, progress, target, complete: progress === target,
    receiptKey: { sourceKey: "arcade_milestone", sourceRef: eventId + ":" + achievementId },
  };
}

module.exports = { evaluateMilestone };
