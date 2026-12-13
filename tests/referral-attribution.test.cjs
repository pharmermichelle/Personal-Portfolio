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

test("private referral profile defaults off and exposes only an aggregate and the owner's invite", async () => {
  const { loadPrivateReferralProfile } = require("../tools/referrals/private-profile.cjs");
  let calls = 0;
  const client = { async rpc(name, ...args) {
    assert.equal(name,"arcade_referral_private_count");
    assert.deepEqual(args,[]);
    calls++;
    return { data:"3" };
  } };
  assert.equal(await loadPrivateReferralProfile({ client }),null);
  assert.equal(calls,0);
  const view = await loadPrivateReferralProfile({ enabled:true,client,origin:"https://example.test",issuedToken:token });
  assert.equal(view.attributionCount,3);
  assert.equal(view.inviteLink,inviteUrl("https://example.test",token));
  assert.equal(Object.hasOwn(view,"accounts"),false);
  assert.equal(calls,1);
  await assert.rejects(loadPrivateReferralProfile({ enabled:true,client:{ rpc:async()=>({data:null}) } }), /Invalid referral total/);
});

test("disabled private referral panel can load fake aggregate, generate and copy an owner link", async () => {
  const { createReferralPanel } = require("../tools/referrals/private-profile.cjs");
  let active = "owner";
  let copied = "";
  let finishIssue;
  const options = {
    activeAccount: () => active,
    origin: "https://example.test",
    service: {
      read: async () => ({ qualified: 2, pending: 1, earnedRewards: 0,
        eligibility: "Confirmed new accounts. No XP in this pilot.", accounts: ["unused"] }),
      issue: () => new Promise(resolve => { finishIssue = resolve; })
    },
    clipboard: { writeText: async text => { copied = text; } }
  };
  const disabled = createReferralPanel(options);
  assert.equal(await disabled.load(), null);
  assert.equal(await disabled.generate(), null);
  const panel = createReferralPanel({ ...options, enabled: true });
  assert.deepEqual(await panel.load(), {
    qualified: 2, pending: 1, earnedRewards: 0,
    eligibility: "Confirmed new accounts. No XP in this pilot.", inviteLink: null
  });
  const invite = panel.generate();
  finishIssue({ token });
  assert.equal((await invite).inviteLink, inviteUrl(options.origin, token));
  assert.equal(await panel.copy(), true);
  assert.equal(copied, inviteUrl(options.origin, token));
  const inFlight = panel.generate();
  active = "other";
  finishIssue({ token: other });
  assert.equal(await inFlight, null);
  assert.equal(await panel.copy(), false);
});
