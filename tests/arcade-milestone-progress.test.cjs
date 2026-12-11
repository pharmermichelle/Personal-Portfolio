const assert = require("node:assert/strict");
const { test } = require("node:test");
const { evaluateMilestone } = require("../tools/arcade-rewards/milestone-progress.cjs");

const event = {
  eventId:"winter-pilot", achievementId:"first-active-minute", metric:"active-seconds",
  startsAt: Date.parse("2026-12-11T00:00:00Z"), endsAt: Date.parse("2026-12-12T00:00:00Z"), target:60,
};
const receipt = (id, value, patch) => ({id,value,metric:event.metric,account:"account-a",at:event.startsAt,...patch});

test("uses account-specific trusted receipts and ignores duplicates, idle and future progress", () => {
  const projection = evaluateMilestone(event, "account-a", [
    receipt("one",35), receipt("one",35), receipt("idle",60,{metric:"elapsed-seconds"}),
    receipt("other",60,{account:"account-b"}), receipt("future",60,{at:event.startsAt+2}),
    receipt("two",40,{at:event.startsAt+1}),
  ], event.startsAt+1);
  assert.equal(projection.progress,60);
  assert.equal(projection.complete,true);
  assert.deepEqual(projection.receiptKey,{sourceKey:"arcade_milestone",sourceRef:"winter-pilot:first-active-minute"});
});

test("uses inclusive UTC start, exclusive end, and retains completed history after expiry", () => {
  const rows = [receipt("before",60,{at:event.startsAt-1}),receipt("start",60),receipt("expired",60,{at:event.endsAt})];
  assert.equal(evaluateMilestone(event,"account-a",rows,event.startsAt-1).progress,0);
  assert.equal(evaluateMilestone(event,"account-a",rows,event.startsAt).state,"active");
  const after = evaluateMilestone(event,"account-a",rows,event.endsAt);
  assert.equal(after.state,"expired");
  assert.equal(after.progress,60);
  assert.equal(evaluateMilestone(event,"account-a",rows.slice(2),event.endsAt).complete,false);
  assert.throws(()=>evaluateMilestone({...event,target:0},"account-a",[],event.startsAt),TypeError);
});

test("a distinct-games achievement counts each qualifying title once", () => {
  const definition = {
    eventId: "permanent", achievementId: "three-games", metric: "complete",
    startsAt: 0, endsAt: 100, target: 3, distinctGames: true
  };
  const receipt = (id, game, account = "a") => ({ id, game, account, metric: "complete", at: 5 });
  const receipts = [
    receipt("one", "chess"), receipt("one", "simon"), receipt("two", "chess"),
    receipt("three", "memory"), receipt("four", "simon", "b")
  ];
  assert.equal(evaluateMilestone(definition, "a", receipts, 10).progress, 2);
  receipts.push(receipt("five", "simon"));
  assert.equal(evaluateMilestone(definition, "a", receipts, 10).complete, true);
});
