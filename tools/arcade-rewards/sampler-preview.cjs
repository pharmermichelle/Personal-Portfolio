"use strict";

const { createServer } = require("node:http");
const { randomUUID } = require("node:crypto");
const { createRewardPilot } = require("./private-pilot.cjs");
const { openProgressStore } = require("./private-progress-store.cjs");

const dbPath = process.argv[2];
if (!dbPath) throw new Error("Supply an isolated preview database path");
const store = openProgressStore(dbPath);
const games = new Map([
  ["memory-match", "Memory Match"], ["simon-says", "Simon Says"], ["2048", "2048"],
  ["word-scramble", "Word Scramble"], ["hangman", "Hangman"], ["minesweeper", "Minesweeper"],
  ["tic-tac-toe", "Tic-Tac-Toe"], ["reaction-time", "Reaction Time"],
  ["four-in-a-row", "Four in a Row"], ["rock-paper-scissors", "Rock Paper Scissors"],
]);
const definitions = [
  { achievementId: "first-game", title: "First Game", crest: "▶", target: 1, description: "Finish a qualifying game." },
  { achievementId: "three-games", title: "Arcade Sampler", crest: "✦★✦", target: 3, description: "Finish three different qualifying games." },
  { achievementId: "ten-games", title: "Arcade Explorer", crest: "✦", target: 10, description: "Finish ten different qualifying games." }
].map(definition => ({ ...definition, item: "badge-" + definition.achievementId, eventId: "arcade",
  metric: "complete", startsAt: 0, endsAt: Number.MAX_SAFE_INTEGER, distinctGames: true }));

// Sample entitlement for the isolated wardrobe. The live cap still uses its existing Rush unlock.
const demoWearable = { id: "gear-rush-l01", slot: "hat" };
definitions.push({ ...definitions[1], achievementId: "wardrobe-demo", item: demoWearable.id });

const pilot = createRewardPilot({ enabled: true, repository: store, definitions });
const send = (res, status, body, cookie) => {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store",
    ...(cookie ? { "Set-Cookie": cookie } : {}) });
  res.end(JSON.stringify(body));
};

createServer(async (req, res) => {
  if (req.url !== "/sampler-qa/api" || !["GET", "POST"].includes(req.method)) return send(res, 404, {});
  if (req.headers["sec-fetch-site"] === "cross-site") return send(res, 403, {});
  const existing = /(?:^|;\s*)arcade_demo=([a-f0-9-]{36})(?:;|$)/.exec(req.headers.cookie || "")?.[1];
  const actor = { account: existing || randomUUID() };
  const cookie = existing ? null :
    `arcade_demo=${actor.account}; Path=/sampler-qa/; HttpOnly; SameSite=Strict; Max-Age=604800`;
  try {
    let message;
    if (req.method === "POST") {
      if (!existing || req.headers["content-type"] !== "application/json") return send(res, 400, {});
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 256) return send(res, 413, {});
      }
      const { game, wear } = JSON.parse(body);
      if (typeof wear === "boolean" && game === undefined) {
        if (!store.setEquipment(actor.account, demoWearable.slot, demoWearable.id, wear)) return send(res, 409, {});
        message = wear ? "Demo cap equipped." : "Demo cap removed.";
      } else {
        if (!games.has(game)) return send(res, 400, {});
        const changed = store.recordTrustedReceipt({
          account: actor.account, id: game, game, metric: "complete", at: Date.now()
        });
        for (const definition of definitions) await pilot.redeem(actor, definition.achievementId);
        message = changed ? games.get(game) + " counted toward your badges." :
          games.get(game) + " already counted. Try a different game.";
      }
    }
    const completed = new Set(store.read(actor.account).receipts.map(receipt => receipt.game));
    const achievements = (await pilot.profile(actor)).slice(0, 3).map((view, i) => ({
      ...view, crest: definitions[i].crest, description: definitions[i].description
    }));
    const wearable = { id: demoWearable.id, owned: store.read(actor.account).owned.has(demoWearable.id),
      equipped: store.equippedItem(actor.account, demoWearable.slot) === demoWearable.id };
    return send(res, 200, { achievements, message, wearable,
      games: [...games].map(([id, name]) => ({ id, name, complete: completed.has(id) })) }, cookie);
  } catch {
    return send(res, 400, {});
  }
}).listen(3099, "127.0.0.1");
