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

module.exports = { loadPrivateReferralProfile };
