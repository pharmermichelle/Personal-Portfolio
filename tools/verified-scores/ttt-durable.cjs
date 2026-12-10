"use strict";

const { closeSync, constants, fstatSync, openSync, statSync } = require("node:fs");
const { dirname, resolve } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { createAttemptStore, makeState } = require("./ttt-attempt.cjs");

// A private, single-host pilot. The caller supplies a server-side session verifier.
function openDurableAttempts(filename, { authenticate, attemptOptions } = {}) {
  if (typeof authenticate !== "function") throw new TypeError("A server session verifier is required");
  const path = resolve(filename);
  if (statSync(dirname(path)).mode & 0o077) {
    throw new Error("Attempt storage directory must be private");
  }
  const file = openSync(path, constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW, 0o600);
  try {
    const info = fstatSync(file);
    if (!info.isFile() || (info.mode & 0o077)) throw new Error("Attempt database must be private");
  } finally {
    closeSync(file);
  }
  const db = new DatabaseSync(path);
  let load;
  let save;
  try {
    db.exec(`
      PRAGMA busy_timeout = 5000;
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = FULL;
      CREATE TABLE IF NOT EXISTS ttt_state (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
        format INTEGER NOT NULL CHECK (format = 1),
        payload TEXT NOT NULL
      ) STRICT;
    `);
    load = db.prepare("SELECT payload FROM ttt_state WHERE singleton = 1 AND format = 1");
    save = db.prepare(`
      INSERT INTO ttt_state VALUES (1, 1, ?)
      ON CONFLICT (singleton) DO UPDATE SET payload = excluded.payload
    `);
  } catch (error) {
    db.close();
    throw error;
  }

  async function perform(request, operation, args) {
    const session = await authenticate(request);
    if (!session || session.is_anonymous || typeof session.id !== "string" || !session.id || session.id.length > 128) {
      return { ok: false, reason: "authentication" };
    }
    db.exec("BEGIN IMMEDIATE");
    try {
      const row = load.get();
      const state = row ? decode(row.payload) : makeState();
      const receipt = createAttemptStore(attemptOptions, state)[operation](session, ...args);
      save.run(encode(state));
      db.exec("COMMIT");
      return receipt;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  }

  return Object.freeze({
    begin(request, version) { return perform(request, "begin", [version]); },
    move(request, id, sequence, cell) { return perform(request, "move", [id, sequence, cell]); },
    status(request, id) { return perform(request, "status", [id]); },
    close() { db.close(); },
  });
}

function encode({ attempts, starts, usedNonces, latestTime }) {
  return JSON.stringify({ attempts: [...attempts], starts: [...starts], usedNonces: [...usedNonces], latestTime });
}

function decode(payload) {
  const { attempts, starts, usedNonces, latestTime } = JSON.parse(payload);
  if (![attempts, starts, usedNonces].every(Array.isArray) || !Number.isSafeInteger(latestTime)) {
    throw new Error("Invalid stored attempt state");
  }
  return { attempts: new Map(attempts), starts: new Map(starts), usedNonces: new Set(usedNonces), latestTime };
}

module.exports = { openDurableAttempts };
