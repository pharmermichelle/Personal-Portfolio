const assert = require("node:assert/strict");
const { test } = require("node:test");
const { tokenFromUrl, inviteUrl, createAttribution, MAX_AGE_MS } = require("../tools/referrals/local-attribution.cjs");

const token = "server_issued_opaque_token_01";
const other = "server_issued_opaque_token_02";

test("links carry only one validated token using the fixed HTTPS arcade route", () => {
  const url = inviteUrl("https://example.test/profile?account=private", token);
  assert.equal(url, "https://example.test/retro-game-hub.html?ref=" + token);
  assert.equal(tokenFromUrl(url), token);
  assert.equal(tokenFromUrl(url + "&ref=" + other), null);
  assert.throws(() => inviteUrl("http://example.test", token));
  assert.throws(() => inviteUrl("https://example.test", "player@example.test"));
});

test("only acceptance persists attribution and duplicate accepts cannot extend expiry", () => {
  let time = 100;
  let value = null;
  const storage = { getItem: () => value, setItem: (_, next) => { value = next; }, removeItem: () => { value = null; } };
  const tracker = createAttribution(storage, () => time);
  assert.equal(tokenFromUrl(inviteUrl("https://example.test", token)), token);
  assert.equal(value, null);
  assert.equal(tracker.accept(token), true);
  assert.deepEqual(JSON.parse(value), { token, savedAt: 100 });
  time++;
  assert.equal(tracker.accept(token), true);
  assert.equal(tracker.accept(other), false);
  assert.equal(createAttribution(storage, () => time).read(), token);
  time = 100 + MAX_AGE_MS;
  assert.equal(tracker.read(), null);
  assert.equal(value, null);
  assert.equal(tracker.accept(other), true);
  tracker.clear();
  assert.equal(tracker.read(), null);
});

test("storage failures and invalid persisted timestamps fail safely", () => {
  const blocked = () => { throw new Error("blocked"); };
  const tracker = createAttribution({getItem: blocked, setItem: blocked, removeItem: blocked});
  assert.equal(tracker.read(), null);
  assert.equal(tracker.accept(token), false);
  assert.doesNotThrow(tracker.clear);
  const corrupt = createAttribution({getItem: () => JSON.stringify({ token, savedAt: 200 }), removeItem() {}}, () => 100);
  assert.equal(corrupt.read(), null);
});
