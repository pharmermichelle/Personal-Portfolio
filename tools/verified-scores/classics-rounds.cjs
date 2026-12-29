"use strict";

const { randomInt } = require("node:crypto");

const VERSION = "classics-rounds-v1";
const ROUNDS = 10;
const games = Object.freeze({
  "heads-or-tails": ["heads", "tails"],
  "higher-or-lower": ["higher", "lower"],
  "rock-paper-scissors": ["rock", "paper", "scissors"],
});

function nextIndex(draw, length) {
  const index = draw(length);
  if (!Number.isInteger(index) || index < 0 || index >= length) throw new Error("Invalid entropy source");
  return index;
}

function deal(deck, draw) {
  return deck.splice(nextIndex(draw, deck.length), 1)[0];
}

const rank = card => card % 13 + 2;
const reject = reason => ({ ok: false, reason });

// Run inside the server-owned, owner-bound attempt transaction.
function begin(game, draw = randomInt) {
  if (!Object.hasOwn(games, game)) return reject("game");
  const state = { game, version: VERSION, round: 0, score: 0, last: null };
  const view = { game, version: VERSION, nextSequence: 1 };
  if (game === "higher-or-lower") {
    state.deck = Array.from({ length: 52 }, (_, index) => index);
    state.card = deal(state.deck, draw);
    view.card = state.card;
  }
  return { ok: true, state, view };
}

function advance(state, sequence, choice, draw = randomInt) {
  if (state.version !== VERSION || !Object.hasOwn(games, state.game)) return reject("game");
  if (!games[state.game].includes(choice) || !Number.isInteger(sequence)) return reject("invalid_move");
  if (state.last?.sequence === sequence && state.last.choice === choice) {
    return { ok: true, state, receipt: structuredClone(state.last) };
  }
  if (state.round === ROUNDS) return reject("terminal");
  if (sequence !== state.round + 1) return reject("sequence");

  const next = structuredClone(state);
  let outcome, points;
  if (state.game === "higher-or-lower") {
    outcome = deal(next.deck, draw);
    const comparison = Math.sign(rank(outcome) - rank(state.card));
    points = Number(comparison === (choice === "higher" ? 1 : -1));
    next.card = outcome;
  } else {
    const options = games[state.game];
    const rival = nextIndex(draw, options.length);
    outcome = options[rival];
    const player = options.indexOf(choice);
    points = Number(state.game === "heads-or-tails" ? player === rival : (player - rival + 3) % 3 === 1);
  }
  next.round++;
  next.score += points;
  next.last = { game: state.game, version: VERSION, sequence, choice, outcome, points, score: next.score, terminal: next.round === ROUNDS };
  return { ok: true, state: next, receipt: structuredClone(next.last) };
}

module.exports = { VERSION, begin, advance };
