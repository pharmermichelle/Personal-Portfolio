"use strict";

const { closeSync, constants, fstatSync, openSync, statSync } = require("node:fs");
const { dirname, resolve } = require("node:path");
const { DatabaseSync } = require("node:sqlite");
const { encode, decode } = require("./ttt-state-codec.cjs");
const { createAttemptStore, makeState } = require("./ttt-attempt.cjs");
const { makeClassicState, createClassicStore, encodeClassic, decodeClassic } = require("./classics-attempt.cjs");

const tttEngine = { table: "ttt_state", decode, encode, makeState, store: createAttemptStore };
const classicsEngine = {
  table: "classics_state", decode: decodeClassic, encode: encodeClassic,
  makeState: makeClassicState, store: createClassicStore
};

// A private, single-host pilot. The caller supplies a server-side session verifier.
function openStore(filename, { authenticate, attemptOptions } = {}, engine) {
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
      CREATE TABLE IF NOT EXISTS ${engine.table} (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
        format INTEGER NOT NULL CHECK (format = 1),
        payload TEXT NOT NULL
      ) STRICT;
    `);
    load = db.prepare(`SELECT payload FROM ${engine.table} WHERE singleton = 1 AND format = 1`);
    save = db.prepare(`
      INSERT INTO ${engine.table} VALUES (1, 1, ?)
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
      const state = row ? engine.decode(row.payload) : engine.makeState();
      const receipt = engine.store(attemptOptions, state)[operation](session, ...args);
      save.run(engine.encode(state));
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

function openDurableAttempts(filename, options) {
  return openStore(filename, options, tttEngine);
}

function openDurableClassicAttempts(filename, options) {
  return openStore(filename, options, classicsEngine);
}

module.exports = { openDurableAttempts, openDurableClassicAttempts };
