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
