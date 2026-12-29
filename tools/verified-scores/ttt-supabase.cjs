"use strict";

const { createAttemptStore } = require("./ttt-attempt.cjs");
const { encode, decode } = require("./ttt-state-codec.cjs");

const authentication = () => ({ ok: false, reason: "authentication" });
const unavailable = () => ({ ok: false, reason: "storage_unavailable" });
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;

// Server-side only. Use a separate auth client and an RPC client with the server credential.
function createHostedAttempts({ authClient, serviceClient, attemptOptions } = {}) {
  async function userFor(token) {
    const { data, error } = await authClient.auth.getUser(token);
    const user = data?.user;
    if (error || !user || user.is_anonymous || typeof user.id !== "string" || !uuid.test(user.id)) return null;
    return { id: user.id.toLowerCase() };
  }

  async function perform(request, operation, args) {
    const header = request?.headers?.get?.("authorization");
    const token = header && header.length <= 8192 && /^Bearer ([\w.-]+)$/i.exec(header)?.[1];
    if (!token) return authentication();
    try {
      let owner;
      // Recheck identity before retrying a conflicted operation, including token expiry.
      for (let attempt = 0; attempt < 6; attempt++) {
        const user = await userFor(token);
        if (!user || (owner && owner !== user.id)) return authentication();
        owner = user.id;
        const { data: current, error } = await serviceClient.rpc("ttt_attempt_read");
        if (error || typeof current?.revision !== "string" || !/^\d+$/.test(current.revision)) return unavailable();
        const state = decode(current.payload);
        const receipt = createAttemptStore(attemptOptions, state)[operation](user, ...args);
        const { data: committed, error: commitError } = await serviceClient.rpc("ttt_attempt_commit", {
          expected_revision: current.revision,
          next_payload: encode(state),
        });
        if (commitError || typeof committed !== "boolean") return unavailable();
        if (committed) return receipt;
      }
    } catch {
      return unavailable();
    }
    return unavailable();
  }

  return Object.freeze({
    begin(request, version) { return perform(request, "begin", [version]); },
    move(request, id, sequence, cell) { return perform(request, "move", [id, sequence, cell]); },
    status(request, id) { return perform(request, "status", [id]); },
  });
}

module.exports = { createHostedAttempts };
