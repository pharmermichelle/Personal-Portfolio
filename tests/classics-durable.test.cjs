"use strict";

const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");
const { openDurableClassicAttempts } = require("../tools/verified-scores/ttt-durable.cjs");

for (const [game, choice] of [
  ["heads-or-tails", "heads"], ["higher-or-lower", "higher"], ["rock-paper-scissors", "paper"]
]) {
  test(game + " stores a private exact receipt across competing connections and reopen", async t => {
    const directory = mkdtempSync(join(tmpdir(), "arcade-classics-"));
    t.after(() => rmSync(directory, { recursive: true, force: true }));
    const database = join(directory, "private.db");
    let time = 100;
    let draws = 0;
    const options = {
      authenticate: async token => token === "expired" ? null : { id: token },
      attemptOptions: { nonce: () => "nonce-1", now: () => time, ttlMs: 500, draw: () => { draws++; return 0; } }
    };
    const first = openDurableClassicAttempts(database, options);
    const second = openDurableClassicAttempts(database, options);
    t.after(() => { first.close(); second.close(); });
    const opening = await first.begin("owner", game);
    assert.equal(opening.ok, true);
    assert.equal("deck" in opening, false);
    assert.equal((await second.status("other", opening.id)).reason, "unavailable");
    assert.equal((await second.move("expired", opening.id, 1, choice)).reason, "authentication");
    assert.equal((await second.move("owner", opening.id, 1, 9000)).reason, "invalid_move");
    const before = draws;
    const pair = await Promise.all([
      first.move("owner", opening.id, 1, choice),
      second.move("owner", opening.id, 1, choice)
    ]);
    assert.ok(pair[0].ok);
    assert.deepEqual(pair[0], pair[1]);
    assert.equal(draws - before, 1);
    let terminal;
    for (let step = 2; step <= 10; step++) terminal = await first.move("owner", opening.id, step, choice);
    assert.equal(terminal.terminal, true);
    const recovered = openDurableClassicAttempts(database, options);
    t.after(() => recovered.close());
    assert.deepEqual(await recovered.move("owner", opening.id, 10, choice), terminal);
    const status = await recovered.status("owner", opening.id);
    assert.equal(status.lastReceipt.score, terminal.score);
    assert.equal("deck" in status.opening, false);
    assert.equal((await recovered.move("owner", opening.id, 11, choice)).reason, "terminal");
    time = 600;
    assert.equal((await recovered.begin("owner", game)).reason, "nonce");
    assert.equal((await recovered.move("owner", opening.id, 10, choice)).reason, "unavailable");
  });
}
