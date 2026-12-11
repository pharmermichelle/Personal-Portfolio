"use strict";

const { randomUUID, randomInt, createHash } = require("node:crypto");
const rounds = require("./classics-rounds.cjs");

const fail = reason => ({ ok: false, reason });
const keyFor = id => createHash("sha256").update(id).digest("hex");

const makeClassicState = () => ({ attempts: new Map(), usedNonces: new Set(), latestTime: -1 });

function createClassicStore({ now = Date.now, nonce = randomUUID, draw = randomInt,
  ttlMs = 900_000, capacity = 1000, nonceCapacity = 10000 } = {}, state = makeClassicState()) {
  if (![ttlMs, capacity, nonceCapacity].every(value => Number.isSafeInteger(value) && value > 0)) {
    throw new TypeError("Invalid Classics attempt limits");
  }

  function currentTime() {
    const time = now();
    if (!Number.isSafeInteger(time) || time < 0 || time < state.latestTime ||
        time > Number.MAX_SAFE_INTEGER - ttlMs) return null;
    state.latestTime = time;
    return time;
  }

  function lookup(session, id) {
    const time = currentTime();
    if (time === null) return null;
    const attempt = typeof id === "string" && id.length <= 128 && state.attempts.get(keyFor(id));
    return attempt && attempt.owner === session.id && attempt.expiresAt > time ? attempt : null;
  }

  function begin(session, game) {
    const time = currentTime();
    if (time === null) return fail("clock");
    for (const [key, attempt] of state.attempts) {
      if (attempt.expiresAt <= time) state.attempts.delete(key);
    }
    if ([...state.attempts.values()].some(attempt =>
      attempt.owner === session.id && !attempt.rounds.last?.terminal)) return fail("active_attempt");
    if (state.attempts.size >= capacity || state.usedNonces.size >= nonceCapacity) return fail("capacity");
    const id = nonce();
    if (typeof id !== "string" || !id || id.length > 128 || state.usedNonces.has(keyFor(id))) return fail("nonce");
    const result = rounds.begin(game, draw);
    if (!result.ok) return result;
    const expiresAt = time + ttlMs;
    const key = keyFor(id);
    state.usedNonces.add(key);
    state.attempts.set(key, { owner: session.id, expiresAt, rounds: result.state, opening: result.view });
    return { ok: true, id, expiresAt, ...result.view };
  }

  function move(session, id, sequence, choice) {
    const attempt = lookup(session, id);
    if (!attempt) return fail("unavailable");
    const result = rounds.advance(attempt.rounds, sequence, choice, draw);
    if (!result.ok) return result;
    attempt.rounds = result.state;
    return { ok: true, ...result.receipt };
  }

  function status(session, id) {
    const attempt = lookup(session, id);
    if (!attempt) return fail("unavailable");
    return {
      ok: true, expiresAt: attempt.expiresAt, opening: structuredClone(attempt.opening),
      lastReceipt: structuredClone(attempt.rounds.last)
    };
  }

  return { begin, move, status };
}

const encodeClassic = state => JSON.stringify({ attempts: [...state.attempts], usedNonces: [...state.usedNonces], latestTime: state.latestTime });
function decodeClassic(payload) {
  const state = JSON.parse(payload);
  return { attempts: new Map(state.attempts), usedNonces: new Set(state.usedNonces), latestTime: state.latestTime };
}

module.exports = { makeClassicState, createClassicStore, encodeClassic, decodeClassic };
