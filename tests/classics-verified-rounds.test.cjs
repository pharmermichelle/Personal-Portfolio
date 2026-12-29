const { test } = require("node:test");
const assert = require("node:assert/strict");
const { begin, advance } = require("../tools/verified-scores/classics-rounds.cjs");

test("heads and tails accepts ten independent flips and replays only the last matching receipt", () => {
  let state = begin("heads-or-tails").state;
  const draw = n => { assert.equal(n, 2); return 0; };
  assert.equal(advance(state, 2, "heads", draw).reason, "sequence");
  for (let turn = 1; turn <= 10; turn++) {
    const next = advance(state, turn, turn % 2 ? "heads" : "tails", draw);
    assert.equal(next.receipt.score, Math.ceil(turn / 2));
    state = next.state;
  }
  assert.equal(state.last.terminal, true);
  const retry = advance(state, 10, "tails", () => assert.fail("retry re-drew randomness"));
  assert.deepEqual(retry.receipt, state.last);
  retry.receipt.score = 10;
  assert.equal(state.last.score, 5);
  assert.equal(advance(state, 10, "heads", draw).reason, "terminal");
  assert.equal(advance(state, 11, "heads", draw).reason, "terminal");
});

test("higher/lower handles ace high, ties and a finite deck without exposing private state in responses", () => {
  const started = begin("higher-or-lower", () => 12);
  assert.equal(started.view.card, 12);
  assert.equal(started.view.deck, undefined);
  const tie = advance(started.state, 1, "higher", () => 24);
  assert.equal(tie.receipt.outcome, 25);
  assert.equal(tie.receipt.points, 0);
  const lower = advance(tie.state, 2, "lower", () => 0);
  assert.equal(lower.receipt.points, 1);
  assert.equal(lower.state.deck.length, 49);
  assert.equal(lower.receipt.deck, undefined);
  assert.equal(started.state.deck.length, 51);
});

test("rock-paper-scissors ranks wins only, rejects illegal inputs and never advances state on entropy failure", () => {
  const { state } = begin("rock-paper-scissors");
  assert.equal(advance(state, 1, 999).reason, "invalid_move");
  assert.throws(() => advance(state, 1, "paper", () => 3), /Invalid entropy/);
  assert.equal(state.round, 0);
  const win = advance(state, 1, "paper", () => 0);
  assert.equal(win.receipt.score, 1);
  const tie = advance(win.state, 2, "rock", () => 0);
  const loss = advance(tie.state, 3, "scissors", () => 0);
  assert.equal(loss.receipt.score, 1);
});

test("Global Best view stays disabled by default and projects only the selected game's public fields", () => {
  const { buildScoreView } = require("../tools/verified-scores/score-view.cjs");
  const game = "heads-or-tails";
  const rows = [
    { game, score: 7, verifiedAt: "2026-12-11T01:00:00Z", displayName:"Second", privateOwner:"private" },
    { game, score: 7, verifiedAt: "2026-12-11T00:00:00Z", displayName:"First", privateOwner:"private" },
    { game:"tic-tac-toe", score:10, verifiedAt: "2026-12-11T00:00:00Z", displayName:"Other mode" },
  ];
  assert.equal(buildScoreView({game,deviceBest:8,verifiedRows:rows}).verified,null);
  const view=buildScoreView({enabled:true,game,deviceBest:8,verifiedRows:rows});
  assert.equal(view.device.href,"retro-player-profile.html?game=heads-or-tails#device-score-history");
  assert.equal(view.device.score,8);
  assert.deepEqual(view.verified.entries.map(v=>v.displayName),["First","Second"]);
  assert.equal(Object.hasOwn(view.verified.best,"privateOwner"),false);
});
