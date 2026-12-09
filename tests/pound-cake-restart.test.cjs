const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../minigame/pound_cake/main.js"), "utf8");
function functionSource(name, next) {
  const start = source.indexOf("function " + name + "(");
  const end = source.indexOf("\nfunction " + next + "(", start);
  assert.ok(start >= 0 && end > start, name + " source exists");
  return source.slice(start, end);
}
const restart = functionSource("restartGame", "tryBuy");
const spawn = functionSource("spawnLoop", "checkWin");

test("restart invalidates stale spawn callbacks and starts exactly one fresh loop", () => {
  const callbacks = [];
  let spawns = 0;
  const ctx = {
    spawnGeneration: 0, cakeStartGeneration: 0, verifiedCakeRun: null, gameStarted: true, gameWon: false,
    points: 30, doubleTakes: 5, uninterestedPassers: 2,
    upgrades: { cake: 2, case: 1, table: 1 },
    purchased: { cake15: true, case15: true },
    statusText: { textContent: "" },
    updateUI() {}, hideWinModal() {},
    startCakeRound() { spawns++; callbacks.push(() => { if (ctx.spawnGeneration === 1) spawns++; }); },
    createPasser() { spawns++; },
    setTimeout(fn) { callbacks.push(fn); },
    Math
  };
  vm.createContext(ctx);
  vm.runInContext(restart + "\n" + spawn, ctx);
  vm.runInContext("spawnLoop()", ctx);
  assert.equal(spawns, 1);
  const stale = callbacks.shift();
  vm.runInContext("restartGame()", ctx);
  assert.equal(spawns, 2);
  stale();
  assert.equal(spawns, 2, "old scheduled callback must not create a passer");
  assert.equal(ctx.spawnGeneration, 1);
  assert.equal(ctx.points, 0);
  callbacks.shift()();
  assert.equal(spawns, 3, "new run continues spawning");
});

test("finished or unstarted games do not schedule new passers", () => {
  const ctx = {
    spawnGeneration: 0, gameStarted: false, gameWon: false,
    createPasser() { throw Error("unexpected passer"); },
    setTimeout() { throw Error("unexpected timer"); },
    Math
  };
  vm.createContext(ctx);
  vm.runInContext(spawn, ctx);
  vm.runInContext("spawnLoop()", ctx);
  ctx.gameStarted = true;
  ctx.gameWon = true;
  vm.runInContext("spawnLoop()", ctx);
});
