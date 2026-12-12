"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createRewardPilot } = require("../tools/arcade-rewards/private-pilot.cjs");

test("private pilot grants one achievement and one seasonal item to their owner", async () => {
  const account = "a";
  const actor = { account };
  const receipts = ["simon", "memory", "cornhole"].map((game, index) =>
    ({ id: String(index), metric: "complete", at: 15, account, game }));
  receipts.push(
    { id: "active", account, metric: "active-seconds", at: 15, value: 30 },
    { id: "active", account, metric: "active-seconds", at: 15, value: 30 },
    { id: "idle", account, metric: "elapsed-seconds", at: 15, value: 90 }
  );
  const ownership = new Map(), claims = new Map();
  const ownedBy = id => {
    if (!ownership.has(id)) ownership.set(id, new Set());
    return ownership.get(id);
  };
  let queue = Promise.resolve();
  const repository = {
    async read(id) { return { receipts, owned: ownedBy(id) }; },
    transact(id, operation) {
      const result = queue.then(() => operation({
        receipts,
        findClaim: key => claims.get(id + ":" + key),
        grantOnce(key, item) {
          ownedBy(id).add(item);
          const receipt = { status: "earned", item };
          claims.set(id + ":" + key, receipt);
          return receipt;
        }
      }));
      queue = result.catch(() => {});
      return result;
    }
  };
  const definitions = [
    { eventId: "arcade", achievementId: "three-games", metric: "complete", distinctGames: true,
      target: 3, startsAt: 0, endsAt: 100, item: "badge-three", title: "Arcade sampler" },
    { eventId: "winter", achievementId: "winter-play", metric: "active-seconds",
      target: 30, startsAt: 10, endsAt: 20, item: "winter-pin", title: "Winter play" }
  ];
  let timestamp = 9;
  const options = { repository, definitions, now: () => timestamp };
  assert.equal(await createRewardPilot(options).profile(actor), null);
  const pilot = createRewardPilot({ ...options, enabled: true });
  assert.equal((await pilot.redeem(actor, "winter-play")).status, "ineligible");
  timestamp = 16;
  assert.equal((await pilot.profile(actor))[1].progress, 30);
  assert.equal((await pilot.redeem({ account: "b" }, "three-games")).status, "ineligible");
  const twin = await Promise.all([pilot.redeem(actor, "three-games"), pilot.redeem(actor, "three-games")]);
  assert.deepEqual(twin[0], twin[1]);
  assert.equal(claims.size, 1);
  assert.equal((await pilot.redeem(actor, "winter-play")).status, "earned");
  timestamp = 20;
  const reopened = createRewardPilot({ ...options, enabled: true });
  assert.equal((await reopened.profile(actor))[1].state, "expired");
  assert.deepEqual(await reopened.redeem(actor, "winter-play"), { status: "earned", item: "winter-pin" });
  assert.deepEqual([...ownedBy(account)], ["badge-three", "winter-pin"]);
  assert.equal(ownedBy("b").size, 0);
});

test("private playtime estimate separates idle, pause, hidden and interrupted time", () => {
  const { summarizeObservedPlaytime } = require("../tools/arcade-rewards/playtime-observation.cjs");
  const observations = [
    { at: 0, mode: "active" }, { at: 40, mode: "paused" }, { at: 50, mode: "hidden" },
    { at: 60, mode: "idle" }, { at: 80, mode: "active" }, { at: 150, mode: "interrupted" }
  ];
  const options = { idleAfterMs: 30, maxSampleGapMs: 60 };
  const summary = summarizeObservedPlaytime(observations, options);
  assert.deepEqual(summary.totals, { active: 30, paused: 10, hidden: 10, idle: 30, interrupted: 70 });
  assert.equal(summary.terminal, "interrupted");
  assert.equal(summary.rewardEligible, false);
  const complete = summarizeObservedPlaytime([
    { at: 10, mode: "active" }, { at: 30, mode: "completed" }, { at: 50, mode: "active" }
  ], options);
  assert.equal(complete.totals.active, 20);
  assert.equal(complete.terminal, "completed");
});

test("an isolated durable badge survives reopening and remains account-owned", async t => {
  const { mkdtempSync, rmSync } = require("node:fs");
  const { join } = require("node:path");
  const { tmpdir } = require("node:os");
  const { openProgressStore } = require("../tools/arcade-rewards/private-progress-store.cjs");
  const directory = mkdtempSync(join(tmpdir(), "arcade-badge-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const path = join(directory, "progress.db");
  const definitions = [{ eventId: "arcade", achievementId: "three-games", title: "Arcade sampler",
    metric: "complete", distinctGames: true, startsAt: 0, endsAt: 100, target: 3, item: "badge-three" }];
  const options = { enabled: true, definitions, now: () => 20 };
  const owner = { account: "owner" };
  const store = openProgressStore(path);
  try {
    const pilot = createRewardPilot({ ...options, repository: store });
    for (const game of ["memory", "simon", "cornhole"]) {
      const receipt = { account: owner.account, id: game, game, metric: "complete", at: 15 };
      assert.equal(store.recordTrustedReceipt(receipt), true);
      assert.equal(store.recordTrustedReceipt(receipt), false);
    }
    assert.deepEqual(await pilot.redeem(owner, "three-games"), { status: "earned", item: "badge-three" });
    store.transact(owner.account, state => state.grantOnce("demo-cap", "gear-rush-l01"));
    assert.equal(store.setEquipment("other", "hat", "gear-rush-l01", true), false);
    assert.equal(store.setEquipment(owner.account, "hat", "gear-rush-l01", true), true);
  } finally { store.close(); }
  const restored = openProgressStore(path);
  try {
    const pilot = createRewardPilot({ ...options, repository: restored });
    assert.equal((await pilot.profile(owner))[0].earned, true);
    assert.equal(restored.equippedItem(owner.account, "hat"), "gear-rush-l01");
    assert.equal(restored.equippedItem("other", "hat"), null);
    assert.equal(restored.setEquipment(owner.account, "hat", "gear-rush-l01", false), true);
    assert.equal(restored.equippedItem(owner.account, "hat"), null);
    assert.ok(restored.read(owner.account).owned.has("gear-rush-l01"));
    assert.equal((await pilot.profile({ account: "other" }))[0].earned, false);
    assert.equal((await pilot.redeem({ account: "other" }, "three-games")).status, "ineligible");
    assert.deepEqual(await pilot.redeem(owner, "three-games"), { status: "earned", item: "badge-three" });
  } finally { restored.close(); }
});
