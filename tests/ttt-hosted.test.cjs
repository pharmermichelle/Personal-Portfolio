"use strict";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { createHostedAttempts } = require("../tools/verified-scores/ttt-supabase.cjs");
const { encode } = require("../tools/verified-scores/ttt-state-codec.cjs");
const { makeState } = require("../tools/verified-scores/ttt-attempt.cjs");
const { VERSION } = require("../tools/verified-scores/ttt-series.cjs");

const alice = "00000000-0000-0000-0000-000000000001";
const bob = "00000000-0000-0000-0000-000000000002";
const request = token => ({ headers: new Headers({ Authorization: "Bearer " + token }), owner: alice });
const a = request("alice");
const b = request("bob");

function fixture() {
  const users = new Map([["alice", { id: alice }], ["bob", { id: bob }], ["guest", { id: bob, is_anonymous: true }]]);
  let revision = 0;
  let payload = encode(makeState());
  let loseCommit = false;
  let expireOnConflict = false;
  const authClient = { auth: { async getUser(token) { return { data: { user: users.get(token) } }; } } };
  const serviceClient = {
    async rpc(name, args) {
      if (name === "ttt_attempt_read") return { data: { revision: String(revision), payload } };
      if (args.expected_revision !== String(revision)) {
        if (expireOnConflict) users.delete("alice");
        return { data: false };
      }
      payload = args.next_payload;
      revision++;
      if (loseCommit) {
        loseCommit = false;
        throw new Error("Interrupted connection after commit");
      }
      return { data: true };
    },
  };
  const open = () => createHostedAttempts({ authClient, serviceClient, attemptOptions: { now: () => 100, draw: () => 2 } });
  return { open, users, loseNext: () => { loseCommit = true; }, expireOnConflict: () => { expireOnConflict = true; } };
}

test("verified identity overrides caller fields and rejects guest, expired, and cross-account requests", async () => {
  const f = fixture();
  const store = f.open();
  const start = await store.begin(a, VERSION);
  assert.equal(start.ok, true);
  assert.equal((await store.move(b, start.id, 1, 0)).reason, "unavailable");
  assert.equal((await store.status(b, start.id)).reason, "unavailable");
  assert.equal((await store.begin(request("guest"), VERSION)).reason, "authentication");
  assert.equal((await store.begin({ owner: alice }, VERSION)).reason, "authentication");
  f.users.delete("alice");
  assert.equal((await store.status(a, start.id)).reason, "authentication");
});

test("retry after a lost commit response recovers the original terminal result", async () => {
  const f = fixture();
  const store = f.open();
  const start = await store.begin(a, VERSION);
  for (let sequence = 1; sequence < 15; sequence++) {
    assert.equal((await store.move(a, start.id, sequence, (sequence - 1) % 3)).ok, true);
  }
  f.loseNext();
  assert.equal((await store.move(a, start.id, 15, 2)).reason, "storage_unavailable");
  const restarted = f.open();
  const [one, two] = await Promise.all([restarted.move(a, start.id, 15, 2), restarted.move(a, start.id, 15, 2)]);
  assert.equal(one.score, 5);
  assert.equal(one.terminal, true);
  assert.deepEqual(two, one);
  assert.deepEqual((await restarted.status(a, start.id)).lastReceipt, one);
});

test("concurrent conflicting submissions serialize and auth is rechecked on conflict", async () => {
  const f = fixture();
  const store = f.open();
  const start = await store.begin(a, VERSION);
  const outcomes = await Promise.all([store.move(a, start.id, 1, 0), f.open().move(a, start.id, 1, 1)]);
  assert.equal(outcomes.filter(r => r.ok).length, 1);
  assert.equal(outcomes.filter(r => r.reason === "sequence").length, 1);
  f.expireOnConflict();
  const other = await store.begin(b, VERSION);
  const results = await Promise.all([store.move(b, other.id, 1, 0), store.move(a, start.id, 2, 8)]);
  assert.equal(results[0].ok, true);
  assert.equal(results[1].reason, "authentication");
});
