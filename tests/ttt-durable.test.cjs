"use strict";

const assert = require("node:assert/strict");
const { mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const { test } = require("node:test");
const { Worker, isMainThread, parentPort, workerData } = require("node:worker_threads");
const { DatabaseSync } = require("node:sqlite");
const { openDurableAttempts } = require("../tools/verified-scores/ttt-durable.cjs");
const { VERSION } = require("../tools/verified-scores/ttt-series.cjs");

function authenticate(token) {
  if (token === "fixture-a") return { id: "alice" };
  if (token === "fixture-b") return { id: "bob" };
  if (token === "fixture-guest") return { id: "guest", is_anonymous: true };
  return null;
}

function open(path, overrides) {
  return openDurableAttempts(path, {
    authenticate,
    attemptOptions: { now: () => 100, draw: () => 2, ...overrides },
  });
}

function database(t) {
  const directory = mkdtempSync(join(tmpdir(), "ttt-durable-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return join(directory, "private.sqlite");
}

function race(path, id, sequence, cells) {
  const start = new Int32Array(new SharedArrayBuffer(4));
  return Promise.all(cells.map(cell => new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: { path, id, sequence, cell, start } });
    let receipt;
    worker.on("message", message => {
      if (message.ready) {
        if (Atomics.add(start, 0, 1) === cells.length - 1) Atomics.notify(start, 0);
      } else {
        receipt = message;
      }
    });
    worker.once("error", error => {
      Atomics.store(start, 0, cells.length);
      Atomics.notify(start, 0);
      reject(error);
    });
    worker.once("exit", code => code === 0 && receipt ? resolve(receipt) : reject(new Error("Move worker failed")));
  })));
}

if (!isMainThread) {
  const { path, id, sequence, cell, start } = workerData;
  const store = open(path);
  parentPort.postMessage({ ready: true });
  // Waiting in a loop covers notification before this worker enters the barrier.
  while (Atomics.load(start, 0) < 2) Atomics.wait(start, 0, Atomics.load(start, 0), 100);
  store.move("fixture-a", id, sequence, cell).then(receipt => {
    store.close();
    parentPort.postMessage(receipt);
  });
} else {
  test("recover a lost response after restart without exposing private attempt state", async t => {
    const path = database(t);
    let store = open(path, { nonce: () => "private-opaque-token" });
    const start = await store.begin("fixture-a", VERSION);
    assert.equal(start.ok, true);
    const receipt = await store.move("fixture-a", start.id, 1, 0);
    store.close();
    store = open(path);
    try {
      assert.deepEqual((await store.status("fixture-a", start.id)).lastReceipt, receipt);
      assert.deepEqual(await store.move("fixture-a", start.id, 1, 0), receipt);
      assert.equal((await store.status("fixture-b", start.id)).reason, "unavailable");
      assert.equal((await store.move("fixture-b", start.id, 2, 1)).reason, "unavailable");
      assert.equal((await store.begin("fixture-guest", VERSION)).reason, "authentication");
      assert.equal((await store.status({ id: "alice" }, start.id)).reason, "authentication");
    } finally {
      store.close();
    }
    const inspect = new DatabaseSync(path, { readOnly: true });
    try {
      assert.equal(inspect.prepare("SELECT payload FROM ttt_state").get().payload.includes(start.id), false);
    } finally {
      inspect.close();
    }
  });

  test("concurrent conflicting moves serialize and terminal retry keeps one receipt", async t => {
    const path = database(t);
    const store = open(path);
    try {
      const start = await store.begin("fixture-a", VERSION);
      const outcomes = await race(path, start.id, 1, [0, 1]);
      assert.equal(outcomes.filter(candidate => candidate.ok).length, 1);
      assert.equal(outcomes.filter(candidate => candidate.reason === "sequence").length, 1);

      // Use a clean second series for a deterministic terminal outcome.
      const secondPath = database(t);
      const secondStore = open(secondPath);
      try {
        const second = await secondStore.begin("fixture-a", VERSION);
        for (let sequence = 1; sequence < 15; sequence++) {
          assert.equal((await secondStore.move("fixture-a", second.id, sequence, (sequence - 1) % 3)).ok, true);
        }
        const [first, duplicate] = await race(secondPath, second.id, 15, [2, 2]);
        assert.equal(first.terminal, true);
        assert.equal(first.score, 5);
        assert.deepEqual(duplicate, first);
        assert.deepEqual((await secondStore.status("fixture-a", second.id)).lastReceipt, first);
        assert.equal((await secondStore.move("fixture-a", second.id, 16, 0)).reason, "terminal");
      } finally {
        secondStore.close();
      }
    } finally {
      store.close();
    }
  });

  test("expired attempts cannot resume or reuse the nonce after a restart", async t => {
    const path = database(t);
    const options = { nonce: () => "expired-token", ttlMs: 10 };
    let store = open(path, options);
    const attempt = await store.begin("fixture-a", VERSION);
    store.close();
    store = open(path, { ...options, now: () => 111 });
    try {
      assert.equal((await store.status("fixture-a", attempt.id)).reason, "unavailable");
      assert.equal((await store.begin("fixture-a", VERSION)).reason, "nonce");
    } finally {
      store.close();
    }
  });
}
