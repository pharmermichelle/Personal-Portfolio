"use strict";

const assert = require("node:assert/strict");
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { createServer } = require("node:http");
const { Readable } = require("node:stream");
const { test } = require("node:test");
const { createAttemptHandler } = require("../tools/verified-scores/ttt-http.cjs");
const { createHostedAttempts } = require("../tools/verified-scores/ttt-supabase.cjs");
const { VERSION } = require("../tools/verified-scores/ttt-series.cjs");

const container = process.env.ARCADE_TTT_TEST_CONTAINER;
const run = promisify(execFile);
const alice = "00000000-0000-0000-0000-000000000001";
const bob = "00000000-0000-0000-0000-000000000002";

test("HTTP attempt contract is disabled by default and rejects client score fields", async () => {
  const request = () => new Request("http://fixture.test/ttt/move", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ id: "fixture", sequence: 1, cell: 0, score: 100 }),
  });
  assert.equal((await createAttemptHandler(null)(request())).status, 404);
  assert.equal((await createAttemptHandler(null, { enabled: true })(request())).status, 400);
});

test("isolated live HTTP and PostgreSQL recover receipts across interruption and enforce ownership", { skip: !container }, async t => {
  const psql = async query => (await run("docker", ["exec", container, "psql", "-h", "127.0.0.1", "-U", "postgres", "-XqAt", "-v", "ON_ERROR_STOP=1", "-c", "set role service_role; " + query])).stdout.trim();
  // Test harness only. Hex encodes the fixture payload before passing it to psql.
  const serviceClient = { async rpc(name, args) {
    if (name === "ttt_attempt_read") return { data: JSON.parse(await psql("select public.ttt_attempt_read()")) };
    assert.match(args.expected_revision, /^\d+$/);
    const hex = Buffer.from(args.next_payload).toString("hex");
    const value = await psql(`select public.ttt_attempt_commit('${args.expected_revision}', convert_from(decode('${hex}','hex'),'UTF8'))`);
    if (value === "t" && loseNext) {
      loseNext = false;
      throw new Error("test: transport lost after commit");
    }
    return { data: value === "t" };
  } };
  const tokens = new Map([["a",{id:alice}],["b",{id:bob}],["guest",{id:bob,is_anonymous:true}]]);
  const authClient = { auth: { async getUser(token) { return { data: { user: tokens.get(token) } }; } } };
  let now = Date.now(), loseNext = false;
  const makeHandler = () => createAttemptHandler(createHostedAttempts({ authClient, serviceClient, attemptOptions: { now: () => now, draw: () => 2 } }), { enabled: true });
  let handle = makeHandler();
  const server = createServer(async (incoming, outgoing) => {
    try {
      const request = new Request("http://127.0.0.1" + incoming.url, {
        method: incoming.method, headers: incoming.headers, body: Readable.toWeb(incoming), duplex: "half",
      });
      const response = await handle(request);
      outgoing.writeHead(response.status, Object.fromEntries(response.headers));
      outgoing.end(await response.text());
    } catch {
      outgoing.writeHead(500).end();
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  async function call(token, action, input) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/ttt/${action}`, {
      method: "POST", headers: { authorization: "Bearer " + token, "content-type": "application/json" }, body: JSON.stringify(input),
    });
    return { status: response.status, body: await response.json() };
  }
  const start = await call("a", "begin", { version: VERSION });
  assert.equal(start.status, 200);
  const { id } = start.body;
  assert.equal((await call("b", "status", { id })).status, 409);
  assert.equal((await call("guest", "begin", { version: VERSION })).status, 401);
  assert.equal((await call("a", "move", { id, sequence: 1, cell: 0, score: 5 })).status, 400);
  const competing = await Promise.all([0, 8].map(cell => call("a", "move", { id, sequence: 1, cell })));
  assert.deepEqual(competing.map(r => r.status).sort(), [200, 409]);
  // Continue a deterministic independent series for the terminal receipt.
  const bStart = await call("b", "begin", { version: VERSION });
  for (let sequence = 1; sequence < 15; sequence++) {
    assert.equal((await call("b", "move", { id: bStart.body.id, sequence, cell: (sequence - 1) % 3 })).status, 200);
  }
  const last = { id: bStart.body.id, sequence: 15, cell: 2 };
  loseNext = true;
  assert.equal((await call("b", "move", last)).status, 503);
  handle = makeHandler();
  const [first, second] = await Promise.all([call("b", "move", last), call("b", "move", last)]);
  assert.deepEqual(first, second);
  assert.equal(first.body.score, 5);
  assert.equal(first.body.terminal, true);
  assert.equal((await call("b", "status", { id: last.id })).body.lastReceipt.score, 5);
  tokens.delete("a");
  assert.equal((await call("a", "status", { id })).status, 401);
  now += 16 * 60 * 1000;
  assert.equal((await call("b", "status", { id: last.id })).status, 409);
});
