"use strict";

const { inviteUrl } = require("./local-attribution.cjs");

// Private profile contract. Leave rollout disabled until auth and disclosure review passes.
async function loadPrivateReferralProfile({ enabled = false, client, origin, issuedToken }) {
  if (enabled !== true) return null;
  const { data, error } = await client.rpc("arcade_referral_private_count");
  if (error) throw new Error("Private referral statistics unavailable");
  const total = typeof data === "string" && /^\d+$/.test(data) ? Number(data) : data;
  if (!Number.isSafeInteger(total) || total < 0) throw new Error("Invalid referral total");
  return {
    title: "Your referrals",
    attributionCount: total,
    inviteLink: issuedToken ? inviteUrl(origin, issuedToken) : null,
    disclosure: "Invite attribution requires consent. Current invitation policy does not award XP.",
  };
}


// A private view controller for a session-bound, aggregate-only referral service.
function createReferralPanel({ enabled = false, activeAccount, service, origin, clipboard }) {
  let current = null;
  let generation = 0;

  async function load() {
    const request = ++generation;
    current = null;
    const owner = enabled === true && activeAccount();
    if (!owner) return null;
    const aggregate = await service.read();
    if (request !== generation || activeAccount() !== owner) return null;
    const { qualified, pending, earnedRewards, eligibility } = aggregate;
    if (![qualified, pending, earnedRewards].every(value => Number.isSafeInteger(value) && value >= 0) ||
        typeof eligibility !== "string" || !eligibility.trim()) throw new Error("Invalid referral summary");
    const view = { qualified, pending, earnedRewards, eligibility, inviteLink: null };
    current = { owner, view };
    return { ...view };
  }

  async function generate() {
    const panel = current;
    if (!panel || activeAccount() !== panel.owner) return null;
    const issued = await service.issue();
    if (current !== panel || activeAccount() !== panel.owner) return null;
    panel.view.inviteLink = inviteUrl(origin, issued.token);
    return { ...panel.view };
  }

  async function copy() {
    const panel = current;
    if (!panel || activeAccount() !== panel.owner || !panel.view.inviteLink) return false;
    await clipboard.writeText(panel.view.inviteLink);
    return current === panel && activeAccount() === panel.owner;
  }

  return { load, generate, copy };
}

module.exports = { loadPrivateReferralProfile, createReferralPanel };
